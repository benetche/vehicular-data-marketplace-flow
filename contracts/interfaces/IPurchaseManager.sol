// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title IPurchaseManager
 * @notice Interface para gerenciamento de compras de arquivos
 */
interface IPurchaseManager {
    event FilePurchased(
        uint256 indexed fileId,
        address indexed buyer,
        address indexed uploader,
        uint256 price
    );

    function recordPurchase(
        uint256 _fileId,
        address _buyer
    ) external;

    function hasPurchased(uint256 _fileId, address _buyer) external view returns (bool);

    function getPurchasedFiles(address _buyer) external view returns (uint256[] memory);
}

