// Minimal ABI fragments used by the UI.
export const ABI = {
  approve: { type: 'function', name: 'approve', stateMutability: 'nonpayable', outputs: [],
    inputs: [{ name: 'to', type: 'address' }, { name: 'tokenId', type: 'uint256' }] },
  mint: { type: 'function', name: 'mint', stateMutability: 'nonpayable', outputs: [{ name: 'tokenId', type: 'uint256' }],
    inputs: [{ name: 'to', type: 'address' }, { name: 'uri', type: 'string' }] },
  list: { type: 'function', name: 'list', stateMutability: 'nonpayable', outputs: [],
    inputs: [{ name: 'nftContract', type: 'address' }, { name: 'tokenId', type: 'uint256' }, { name: 'price', type: 'uint256' }] },
  buy: { type: 'function', name: 'buy', stateMutability: 'payable', outputs: [],
    inputs: [{ name: 'nftContract', type: 'address' }, { name: 'tokenId', type: 'uint256' }, { name: 'price', type: 'uint256' }] },
  cancel: { type: 'function', name: 'cancel', stateMutability: 'nonpayable', outputs: [],
    inputs: [{ name: 'nftContract', type: 'address' }, { name: 'tokenId', type: 'uint256' }] },
  getListing: { type: 'function', name: 'getListing', stateMutability: 'view',
    inputs: [{ name: 'nftContract', type: 'address' }, { name: 'tokenId', type: 'uint256' }],
    outputs: [{ name: '', type: 'tuple', components: [{ name: 'seller', type: 'address' }, { name: 'price', type: 'uint256' }] }] },
};
