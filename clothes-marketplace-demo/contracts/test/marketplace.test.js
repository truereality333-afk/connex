const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

const PRICE = ethers.parseEther("10"); // 10 VET

describe("Clothes NFT marketplace", function () {
  async function deploy() {
    const [seller, buyer, other] = await ethers.getSigners();
    const nft = await ethers.deployContract("ClothesNFT");
    const market = await ethers.deployContract("ClothesMarketplace");
    await nft.mint(seller.address, "ipfs://jacket.json");
    return { nft, market, seller, buyer, other };
  }

  async function listed() {
    const f = await deploy();
    await f.nft.connect(f.seller).approve(await f.market.getAddress(), 1);
    await f.market.connect(f.seller).list(await f.nft.getAddress(), 1, PRICE);
    return f;
  }

  describe("ClothesNFT", function () {
    it("mints with a tokenURI and increments ids", async function () {
      const { nft, seller, buyer } = await loadFixture(deploy);
      expect(await nft.ownerOf(1)).to.equal(seller.address);
      expect(await nft.tokenURI(1)).to.equal("ipfs://jacket.json");
      await expect(nft.mint(buyer.address, "ipfs://hat.json"))
        .to.emit(nft, "ItemMinted").withArgs(buyer.address, 2, "ipfs://hat.json");
      expect(await nft.totalMinted()).to.equal(2);
    });
  });

  describe("list", function () {
    it("lists an approved item and emits ItemListed", async function () {
      const { nft, market, seller } = await loadFixture(deploy);
      const nftAddr = await nft.getAddress();
      await nft.setApprovalForAll(await market.getAddress(), true);
      await expect(market.list(nftAddr, 1, PRICE))
        .to.emit(market, "ItemListed").withArgs(nftAddr, 1, seller.address, PRICE);
      const l = await market.getListing(nftAddr, 1);
      expect(l.seller).to.equal(seller.address);
      expect(l.price).to.equal(PRICE);
    });

    it("rejects zero price, non-owner, missing approval, and double listing", async function () {
      const { nft, market, buyer } = await loadFixture(deploy);
      const nftAddr = await nft.getAddress();
      await expect(market.list(nftAddr, 1, 0)).to.be.revertedWithCustomError(market, "PriceMustBeAboveZero");
      await expect(market.connect(buyer).list(nftAddr, 1, PRICE)).to.be.revertedWithCustomError(market, "NotOwner");
      await expect(market.list(nftAddr, 1, PRICE)).to.be.revertedWithCustomError(market, "NotApproved");
      await nft.approve(await market.getAddress(), 1);
      await market.list(nftAddr, 1, PRICE);
      await expect(market.list(nftAddr, 1, PRICE)).to.be.revertedWithCustomError(market, "AlreadyListed");
    });
  });

  describe("buy", function () {
    it("transfers the NFT to the buyer and VET to the seller", async function () {
      const { nft, market, seller, buyer } = await loadFixture(listed);
      const nftAddr = await nft.getAddress();
      const tx = market.connect(buyer).buy(nftAddr, 1, PRICE, { value: PRICE });
      await expect(tx).to.changeEtherBalances([seller, buyer], [PRICE, -PRICE]);
      await expect(tx).to.emit(market, "ItemBought").withArgs(nftAddr, 1, seller.address, buyer.address, PRICE);
      expect(await nft.ownerOf(1)).to.equal(buyer.address);
      expect((await market.getListing(nftAddr, 1)).price).to.equal(0);
    });

    it("rejects wrong price, wrong value, unlisted items and self-purchase", async function () {
      const { nft, market, seller, buyer } = await loadFixture(listed);
      const nftAddr = await nft.getAddress();
      await expect(market.connect(buyer).buy(nftAddr, 1, PRICE, { value: PRICE - 1n }))
        .to.be.revertedWithCustomError(market, "PriceMismatch");
      await expect(market.connect(buyer).buy(nftAddr, 1, PRICE - 1n, { value: PRICE - 1n }))
        .to.be.revertedWithCustomError(market, "PriceMismatch");
      await expect(market.connect(buyer).buy(nftAddr, 99, PRICE, { value: PRICE }))
        .to.be.revertedWithCustomError(market, "NotListed");
      await expect(market.connect(seller).buy(nftAddr, 1, PRICE, { value: PRICE }))
        .to.be.revertedWithCustomError(market, "CannotBuyOwnItem");
    });

    it("reverts if the seller moved the NFT after listing (stale listing)", async function () {
      const { nft, market, seller, buyer, other } = await loadFixture(listed);
      await nft.connect(seller).transferFrom(seller.address, other.address, 1);
      await expect(market.connect(buyer).buy(await nft.getAddress(), 1, PRICE, { value: PRICE })).to.be.reverted;
      expect(await nft.ownerOf(1)).to.equal(other.address);
    });

    it("blocks re-entrancy from a malicious seller", async function () {
      const { nft, market, buyer } = await loadFixture(deploy);
      const nftAddr = await nft.getAddress();
      const attacker = await ethers.deployContract("ReentrantSeller", [await market.getAddress()]);
      const attackerAddr = await attacker.getAddress();
      await nft.mint(attackerAddr, "ipfs://a.json"); // id 2
      await nft.mint(attackerAddr, "ipfs://b.json"); // id 3
      await attacker.listItem(nftAddr, 2, PRICE);
      await attacker.listItem(nftAddr, 3, PRICE);
      await attacker.setTarget(3);
      // The re-entrant buy() in receive() hits nonReentrant, so the whole purchase reverts.
      await expect(market.connect(buyer).buy(nftAddr, 2, PRICE, { value: PRICE })).to.be.revertedWithCustomError(
        market, "TransferFailed"
      );
      expect(await nft.ownerOf(2)).to.equal(attackerAddr);
      expect(await nft.ownerOf(3)).to.equal(attackerAddr);
    });
  });

  describe("cancel", function () {
    it("lets only the seller cancel and emits ItemCanceled", async function () {
      const { nft, market, seller, buyer } = await loadFixture(listed);
      const nftAddr = await nft.getAddress();
      await expect(market.connect(buyer).cancel(nftAddr, 1)).to.be.revertedWithCustomError(market, "NotOwner");
      await expect(market.connect(seller).cancel(nftAddr, 1))
        .to.emit(market, "ItemCanceled").withArgs(nftAddr, 1, seller.address);
      await expect(market.connect(seller).cancel(nftAddr, 1)).to.be.revertedWithCustomError(market, "NotListed");
      await expect(market.connect(buyer).buy(nftAddr, 1, PRICE, { value: PRICE }))
        .to.be.revertedWithCustomError(market, "NotListed");
    });
  });
});
