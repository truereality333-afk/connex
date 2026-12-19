require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

// The VeChain plugin is only loaded when you target a VeChain network,
// so local unit tests run on the plain Hardhat network.
const usingVeChain = process.argv.some((a) => a.startsWith("vechain"));
if (usingVeChain) require("@vechain/sdk-hardhat-plugin");

const { VET_DERIVATION_PATH } = require("@vechain/sdk-core");

const MNEMONIC = process.env.MNEMONIC || "";

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: { enabled: true, runs: 200 },
      // VeChainThor targets the Paris EVM; avoid newer opcodes (PUSH0, MCOPY).
      evmVersion: "paris",
    },
  },
  networks: {
    vechain_testnet: {
      url: process.env.VECHAIN_TESTNET_URL || "https://testnet.vechain.org",
      accounts: MNEMONIC
        ? { mnemonic: MNEMONIC, path: VET_DERIVATION_PATH, count: 1, initialIndex: 0 }
        : [],
      gas: "auto",
      gasPrice: "auto",
      gasPayer: undefined,
      timeout: 30000,
    },
  },
};
