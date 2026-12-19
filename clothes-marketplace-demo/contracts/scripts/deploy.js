// Deploys ClothesNFT + ClothesMarketplace.
// Usage: npx hardhat run scripts/deploy.js --network vechain_testnet
// Reads MNEMONIC from .env (never commit .env).
const hre = require("hardhat");

async function main() {
  if (hre.network.name !== "hardhat" && !process.env.MNEMONIC) {
    throw new Error("MNEMONIC missing: copy .env.example to .env and fill it in.");
  }
  const [deployer] = await hre.ethers.getSigners();
  console.log(`Network: ${hre.network.name}`);
  console.log(`Deployer: ${deployer.address}`);

  const nft = await hre.ethers.deployContract("ClothesNFT");
  await nft.waitForDeployment();
  console.log(`ClothesNFT:         ${await nft.getAddress()}`);

  const market = await hre.ethers.deployContract("ClothesMarketplace");
  await market.waitForDeployment();
  console.log(`ClothesMarketplace: ${await market.getAddress()}`);

  console.log("\nPaste these into web/src/config.js");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
