# VeChain Clothes NFT Marketplace (demo)

A small, end-to-end VeChain dApp: an ERC-721 for clothing items plus a non-custodial marketplace where
sellers list items for a price in VET and buyers pay in VET. The front end connects VeWorld through
VeChain DAppKit and sends **multi-clause** transactions (approve + list in a single transaction).

It is a portfolio demo inspired by the EasyA VeChain lesson's clothes NFT marketplace, rebuilt with
current tooling, tests, and safety checks.

> **Status:** demo for VeChain **testnet** only. The contracts are **unaudited**. Do not use with real funds.
> No contracts from this repo are deployed by default; you deploy your own copy (steps below).

## What's inside

```
contracts/   Hardhat project (Solidity 0.8.20, OpenZeppelin 5)
  contracts/ClothesNFT.sol          ERC-721 with mint(to, tokenURI)
  contracts/ClothesMarketplace.sol  list / buy / cancel, events, owner + approval + reentrancy checks
  contracts/test/ReentrantSeller.sol  test-only attacker used by the reentrancy test
  test/marketplace.test.js          unit tests (run on the local Hardhat network)
  scripts/deploy.js                 deploys both contracts; reads MNEMONIC from .env
web/         Vite + vanilla JS front end
  src/config.js   contract addresses (placeholders until you deploy)
  src/clause.js   Connex-style clause builder: account(addr).method(abi).value(v).asClause(...)
  src/main.js     VeWorld connect, mint, list (approve + list in one tx), look up, buy, cancel
```

### Contract behaviour

| Function | Who | Checks |
|---|---|---|
| `ClothesNFT.mint(to, uri)` | anyone (demo) | sequential ids from 1, stores tokenURI, emits `ItemMinted` |
| `list(nftContract, tokenId, price)` | token owner | price > 0, caller owns the token, marketplace approved, not already listed; emits `ItemListed` |
| `buy(nftContract, tokenId, price)` payable | anyone but the seller | listed, `price` and `msg.value` equal the listed price (protects buyers from price changes), `nonReentrant`, state cleared before transfers, NFT goes seller → buyer, VET goes to seller; emits `ItemBought` |
| `cancel(nftContract, tokenId)` | seller | listed and caller is the seller; emits `ItemCanceled` |

The marketplace never holds NFTs (non-custodial). If a seller moves or un-approves the token after listing, `buy` reverts.

## Setup

Requirements: Node.js 18+ (tested on 22), npm.

```bash
# contracts
cd contracts
npm install
npm test          # compiles and runs the unit tests on the local Hardhat network

# front end
cd ../web
npm install
npm run dev       # http://localhost:5173
npm run build     # static build in web/dist
```

Test output (local Hardhat network):

```
Clothes NFT marketplace
  ClothesNFT
    ✔ mints with a tokenURI and increments ids
  list
    ✔ lists an approved item and emits ItemListed
    ✔ rejects zero price, non-owner, missing approval, and double listing
  buy
    ✔ transfers the NFT to the buyer and VET to the seller
    ✔ rejects wrong price, wrong value, unlisted items and self-purchase
    ✔ reverts if the seller moved the NFT after listing (stale listing)
    ✔ blocks re-entrancy from a malicious seller
  cancel
    ✔ lets only the seller cancel and emits ItemCanceled
8 passing
```

## Deploy to VeChain testnet (your own copy)

1. Install the **VeWorld** wallet (browser extension or mobile) and create a **testnet-only** account.
   Switch VeWorld to *Testnet*.
2. Get free testnet VET and VTHO (gas) from the faucet: https://faucet.vecha.in
3. Put that account's mnemonic in `contracts/.env` (never commit it):
   ```bash
   cd contracts
   cp .env.example .env
   # edit .env -> MNEMONIC="your twelve words ..."
   ```
4. Deploy:
   ```bash
   npm run deploy:testnet   # = hardhat run scripts/deploy.js --network vechain_testnet
   ```
   The script prints the `ClothesNFT` and `ClothesMarketplace` addresses.
5. Paste both addresses into `web/src/config.js`, then `npm run dev` in `web/`.
6. In the app: connect VeWorld → mint an item → list it (VeWorld shows one transaction with two clauses:
   approve + list) → from a second account, look up the token id and buy it.

The Hardhat config uses `@vechain/sdk-hardhat-plugin` (official VeChain SDK plugin) with the VeChain
derivation path, and targets the `paris` EVM version for VeChainThor compatibility.

## Tech stack

- Solidity 0.8.20, OpenZeppelin Contracts 5 (ERC721URIStorage, ReentrancyGuard)
- Hardhat 2 + `@nomicfoundation/hardhat-toolbox`, Mocha/Chai tests
- `@vechain/sdk-hardhat-plugin` + `@vechain/sdk-core` for VeChain testnet deployment
- `@vechain/dapp-kit-ui` (VeChain DAppKit) for VeWorld / Sync2 / WalletConnect, `@vechain/sdk-core` ABI encoding
- Vite + vanilla JavaScript

## Limitations

- Demo only, unaudited, testnet. No marketplace fee, royalties, or off-chain indexing of listings
  (look up listings by token id).
- `mint` is open to anyone so the demo is easy to try; a production collection would restrict it.
- Metadata URIs are whatever you pass in; no IPFS upload is included.

---

**Built by Phillip Mitchell, available on Upwork for VeChain builds** (dApp features, NFT marketplace
clauses, wallet connect).

## License

MIT, see [LICENSE](LICENSE).
