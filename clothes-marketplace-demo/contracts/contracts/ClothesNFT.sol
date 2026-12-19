// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";

/// @title ClothesNFT
/// @notice Simple ERC-721 for clothing items. Anyone can mint an item with its metadata URI.
/// @dev Demo contract based on the EasyA VeChain clothes marketplace lesson. Unaudited.
contract ClothesNFT is ERC721URIStorage {
    uint256 private _nextTokenId = 1;

    event ItemMinted(address indexed to, uint256 indexed tokenId, string tokenURI);

    constructor() ERC721("VeChain Clothes", "VCLO") {}

    /// @notice Mint a new clothing NFT to `to` with metadata at `uri`.
    function mint(address to, string calldata uri) external returns (uint256 tokenId) {
        tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);
        emit ItemMinted(to, tokenId, uri);
    }

    function totalMinted() external view returns (uint256) {
        return _nextTokenId - 1;
    }
}
