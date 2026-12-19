// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title ClothesMarketplace
/// @notice Non-custodial marketplace: sellers list ERC-721 items for a price in VET,
///         buyers pay the exact price in VET and the NFT moves straight from seller to buyer.
/// @dev Demo contract based on the EasyA VeChain clothes marketplace lesson. Unaudited.
contract ClothesMarketplace is ReentrancyGuard {
    struct Listing {
        address seller;
        uint256 price; // in wei (1 VET = 1e18 wei)
    }

    /// nftContract => tokenId => listing
    mapping(address => mapping(uint256 => Listing)) public listings;

    event ItemListed(address indexed nftContract, uint256 indexed tokenId, address indexed seller, uint256 price);
    event ItemCanceled(address indexed nftContract, uint256 indexed tokenId, address indexed seller);
    event ItemBought(address indexed nftContract, uint256 indexed tokenId, address seller, address indexed buyer, uint256 price);

    error PriceMustBeAboveZero();
    error NotOwner();
    error NotApproved();
    error AlreadyListed();
    error NotListed();
    error PriceMismatch(uint256 expected, uint256 sent);
    error CannotBuyOwnItem();
    error TransferFailed();

    /// @notice List `tokenId` of `nftContract` for `price` wei of VET.
    /// @dev Caller must own the token and have approved this marketplace (approve or setApprovalForAll).
    function list(address nftContract, uint256 tokenId, uint256 price) external {
        if (price == 0) revert PriceMustBeAboveZero();
        IERC721 nft = IERC721(nftContract);
        if (nft.ownerOf(tokenId) != msg.sender) revert NotOwner();
        if (nft.getApproved(tokenId) != address(this) && !nft.isApprovedForAll(msg.sender, address(this))) {
            revert NotApproved();
        }
        if (listings[nftContract][tokenId].price != 0) revert AlreadyListed();

        listings[nftContract][tokenId] = Listing(msg.sender, price);
        emit ItemListed(nftContract, tokenId, msg.sender, price);
    }

    /// @notice Buy a listed item. `price` must equal the listing price and msg.value.
    /// @dev Passing `price` explicitly protects the buyer against the seller changing the price
    ///      between the moment the clause was built and the moment it is executed.
    function buy(address nftContract, uint256 tokenId, uint256 price) external payable nonReentrant {
        Listing memory item = listings[nftContract][tokenId];
        if (item.price == 0) revert NotListed();
        if (price != item.price || msg.value != item.price) revert PriceMismatch(item.price, msg.value);
        if (msg.sender == item.seller) revert CannotBuyOwnItem();

        // Effects before interactions.
        delete listings[nftContract][tokenId];

        // Reverts if the seller no longer owns the token or revoked approval.
        IERC721(nftContract).safeTransferFrom(item.seller, msg.sender, tokenId);

        (bool ok, ) = payable(item.seller).call{value: msg.value}("");
        if (!ok) revert TransferFailed();

        emit ItemBought(nftContract, tokenId, item.seller, msg.sender, item.price);
    }

    /// @notice Cancel your own listing.
    function cancel(address nftContract, uint256 tokenId) external {
        Listing memory item = listings[nftContract][tokenId];
        if (item.price == 0) revert NotListed();
        if (item.seller != msg.sender) revert NotOwner();
        delete listings[nftContract][tokenId];
        emit ItemCanceled(nftContract, tokenId, msg.sender);
    }

    function getListing(address nftContract, uint256 tokenId) external view returns (Listing memory) {
        return listings[nftContract][tokenId];
    }
}
