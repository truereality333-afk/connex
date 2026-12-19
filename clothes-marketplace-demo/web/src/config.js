// Fill these in after deploying (see ../contracts/scripts/deploy.js).
// Placeholders are intentionally invalid so the UI warns you until you replace them.
export const CONFIG = {
  network: 'test', // 'test' | 'main'
  nodeUrl: 'https://testnet.vechain.org',
  explorerTx: 'https://explore-testnet.vechain.org/transactions/',
  NFT_CONTRACT: '0xYOUR_CLOTHES_NFT_ADDRESS',
  MARKETPLACE: '0xYOUR_MARKETPLACE_ADDRESS',
  // Optional: WalletConnect project id (https://cloud.reown.com) for mobile VeWorld via QR.
  walletConnectProjectId: '',
};

export const isConfigured = () =>
  /^0x[0-9a-fA-F]{40}$/.test(CONFIG.NFT_CONTRACT) && /^0x[0-9a-fA-F]{40}$/.test(CONFIG.MARKETPLACE);
