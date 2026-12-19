// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC721Receiver} from "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";

interface IMarket {
    function list(address nftContract, uint256 tokenId, uint256 price) external;
    function buy(address nftContract, uint256 tokenId, uint256 price) external payable;
}

/// @dev Test-only seller that tries to re-enter buy() when it receives VET.
contract ReentrantSeller is IERC721Receiver {
    IMarket public market;
    address public nft;
    uint256 public targetId;
    bool public attacked;

    constructor(address _market) { market = IMarket(_market); }

    function listItem(address _nft, uint256 tokenId, uint256 price) external {
        nft = _nft;
        IERC721(_nft).setApprovalForAll(address(market), true);
        market.list(_nft, tokenId, price);
    }

    function setTarget(uint256 id) external { targetId = id; }

    receive() external payable {
        if (!attacked) {
            attacked = true;
            market.buy{value: msg.value}(nft, targetId, msg.value); // must revert
        }
    }

    function onERC721Received(address, address, uint256, bytes calldata) external pure returns (bytes4) {
        return IERC721Receiver.onERC721Received.selector;
    }
}
