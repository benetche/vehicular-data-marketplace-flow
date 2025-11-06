// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title IFileRegistry
 * @notice Interface para registro e gerenciamento de arquivos
 */
interface IFileRegistry {
    struct File {
        string ipfsHash;
        address uploader;
        uint256 price;
        bool exists;
    }

    event FileRegistered(
        uint256 indexed fileId,
        address indexed uploader,
        string ipfsHash,
        uint256 price
    );

    function registerFile(
        string memory _ipfsHash,
        address _uploader,
        uint256 _price
    ) external returns (uint256);

    function getFile(uint256 _fileId) external view returns (
        string memory ipfsHash,
        address uploader,
        uint256 price,
        bool exists
    );

    function fileExists(uint256 _fileId) external view returns (bool);

    function getTotalFiles() external view returns (uint256);

    function getNextFileId() external view returns (uint256);
}

