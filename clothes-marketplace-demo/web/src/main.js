import { DAppKitUI } from '@vechain/dapp-kit-ui';
import { ABIFunction } from '@vechain/sdk-core';
import { CONFIG, isConfigured } from './config.js';
import { ABI } from './abi.js';
import { account } from './clause.js';
import './style.css';

const $ = (id) => document.getElementById(id);
const log = (msg, kind = 'info') => {
  const li = document.createElement('li');
  li.className = kind;
  li.innerHTML = msg;
  $('log').prepend(li);
};

// 1) Wallet connect (VeWorld extension / mobile, Sync2, or WalletConnect)
const walletConnectOptions = CONFIG.walletConnectProjectId
  ? { projectId: CONFIG.walletConnectProjectId,
      metadata: { name: 'Clothes Marketplace', description: 'VeChain clothes NFT marketplace demo',
                  url: window.location.origin, icons: [] } }
  : undefined;

const dappKit = DAppKitUI.configure({
  node: CONFIG.nodeUrl,
  usePersistence: true,
  walletConnectOptions,
  themeMode: 'LIGHT',
});
const { wallet, thor } = dappKit;

wallet.subscribeToKey('address', (addr) => {
  $('who').textContent = addr ? `Connected: ${addr}` : 'Not connected';
});

if (!isConfigured()) {
  log('Contract addresses are placeholders. Deploy the contracts and fill in <code>src/config.js</code>.', 'warn');
}

const toWei = (vet) => {
  const [i, f = ''] = String(vet).trim().split('.');
  if (!/^\d+$/.test(i || '0') || !/^\d*$/.test(f) || f.length > 18) throw new Error('Invalid VET amount');
  return BigInt(i || '0') * 10n ** 18n + BigInt(f.padEnd(18, '0'));
};

async function send(clauses, comment) {
  if (!wallet.state.address) throw new Error('Connect your wallet first');
  if (!isConfigured()) throw new Error('Set contract addresses in src/config.js');
  // VeWorld shows every clause and asks the user to sign; one tx, many clauses.
  const { txid } = await wallet.signTx(clauses, { comment });
  log(`Sent: <a href="${CONFIG.explorerTx}${txid}" target="_blank" rel="noopener">${txid.slice(0, 18)}…</a>`, 'ok');
  return txid;
}

const run = (fn) => async (e) => {
  e.preventDefault();
  try { await fn(); } catch (err) { log(err?.message || String(err), 'err'); }
};

// 2) Mint (demo helper so you have something to list)
$('mint-form').addEventListener('submit', run(async () => {
  const uri = $('mint-uri').value.trim() || 'ipfs://example-jacket.json';
  await send([account(CONFIG.NFT_CONTRACT).method(ABI.mint).asClause(wallet.state.address, uri)], 'Mint clothing NFT');
}));

// 3) List: approve + list in ONE multi-clause transaction (a VeChain feature)
$('list-form').addEventListener('submit', run(async () => {
  const tokenId = BigInt($('list-id').value);
  const price = toWei($('list-price').value);
  const clauses = [
    account(CONFIG.NFT_CONTRACT).method(ABI.approve).comment('Approve marketplace').asClause(CONFIG.MARKETPLACE, tokenId),
    account(CONFIG.MARKETPLACE).method(ABI.list).comment(`List #${tokenId}`).asClause(CONFIG.NFT_CONTRACT, tokenId, price),
  ];
  await send(clauses, `List clothing #${tokenId} for ${$('list-price').value} VET`);
}));

// 4) Look up a listing (read-only call) and buy it
let current = null;
$('lookup-form').addEventListener('submit', run(async () => {
  if (!isConfigured()) throw new Error('Set contract addresses in src/config.js');
  const tokenId = BigInt($('buy-id').value);
  const res = await thor.contracts.executeCall(CONFIG.MARKETPLACE, new ABIFunction(ABI.getListing), [CONFIG.NFT_CONTRACT, tokenId]);
  if (!res.success) throw new Error(res.result.errorMessage || 'Call failed');
  const out = res.result.array[0];
  const seller = out.seller ?? out[0];
  const price = out.price ?? out[1];
  if (!price || BigInt(price) === 0n) { current = null; $('listing').textContent = `#${tokenId} is not listed.`; $('buy-btn').disabled = true; return; }
  current = { tokenId, price: BigInt(price) };
  $('listing').textContent = `#${tokenId} by ${seller} for ${Number(current.price) / 1e18} VET`;
  $('buy-btn').disabled = false;
}));

$('buy-btn').addEventListener('click', run(async () => {
  if (!current) return;
  const { tokenId, price } = current;
  const clause = account(CONFIG.MARKETPLACE).method(ABI.buy).value(price).comment(`Buy #${tokenId}`)
    .asClause(CONFIG.NFT_CONTRACT, tokenId, price);
  await send([clause], `Buy clothing #${tokenId}`);
}));

$('cancel-btn').addEventListener('click', run(async () => {
  const tokenId = BigInt($('buy-id').value);
  await send([account(CONFIG.MARKETPLACE).method(ABI.cancel).asClause(CONFIG.NFT_CONTRACT, tokenId)], `Cancel listing #${tokenId}`);
}));
