// A tiny Connex-style clause builder on top of @vechain/sdk-core, so the code reads like the
// EasyA lesson:  account(MARKETPLACE).method(ABI.buy).value(price).asClause(nft, tokenId, price)
// The returned object is the TransactionMessage shape VeWorld / DAppKit expect: { to, value, data, comment, abi }.
import { ABIFunction } from '@vechain/sdk-core';

export function account(address) {
  return {
    method(abiFragment) {
      const fn = new ABIFunction(abiFragment);
      let value = 0n;
      let comment;
      const api = {
        value(v) { value = BigInt(v); return api; },
        comment(c) { comment = c; return api; },
        asClause(...args) {
          return {
            to: address,
            value: '0x' + value.toString(16),
            data: fn.encodeData(args).toString(),
            comment,
            abi: abiFragment,
          };
        },
      };
      return api;
    },
  };
}
