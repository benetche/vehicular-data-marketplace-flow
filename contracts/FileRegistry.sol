// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./interfaces/IFileRegistry.sol";

/**
 * @title FileRegistry
 * @notice Contrato responsável por armazenar e gerenciar informações de arquivos
 */
contract FileRegistry is IFileRegistry {
    // Mapping de fileId para File
    mapping(uint256 => File) private _files;
    
    // Contador para gerar IDs únicos
    uint256 private _fileCounter;

    /**
     * @notice Registra um novo arquivo no sistema
     * @param _ipfsHash Hash IPFS do arquivo
     * @param _uploader Endereço do uploader
     * @param _price Preço do arquivo em wei
     * @return fileId ID único do arquivo registrado
     */
    function registerFile(
        string memory _ipfsHash,
        address _uploader,
        uint256 _price
    ) external override returns (uint256) {
        require(bytes(_ipfsHash).length > 0, "FileRegistry: IPFS hash cannot be empty");
        require(_uploader != address(0), "FileRegistry: Invalid uploader address");
        require(_price > 0, "FileRegistry: Price must be greater than zero");

        _fileCounter++;
        _files[_fileCounter] = File({
            ipfsHash: _ipfsHash,
            uploader: _uploader,
            price: _price,
            exists: true
        });

        emit FileRegistered(_fileCounter, _uploader, _ipfsHash, _price);
        return _fileCounter;
    }

    /**
     * @notice Retorna informações completas de um arquivo
     * @param _fileId ID do arquivo
     * @return ipfsHash Hash IPFS do arquivo
     * @return uploader Endereço do uploader
     * @return price Preço do arquivo
     * @return exists Se o arquivo existe
     */
    function getFile(uint256 _fileId) external view override returns (
        string memory ipfsHash,
        address uploader,
        uint256 price,
        bool exists
    ) {
        File memory file = _files[_fileId];
        return (file.ipfsHash, file.uploader, file.price, file.exists);
    }

    /**
     * @notice Verifica se um arquivo existe
     * @param _fileId ID do arquivo
     * @return true se o arquivo existe
     */
    function fileExists(uint256 _fileId) external view override returns (bool) {
        return _files[_fileId].exists;
    }

    /**
     * @notice Retorna o total de arquivos registrados
     * @return Total de arquivos
     */
    function getTotalFiles() external view override returns (uint256) {
        return _fileCounter;
    }

    /**
     * @notice Retorna o próximo ID que será usado
     * @return Próximo fileId
     */
    function getNextFileId() external view override returns (uint256) {
        return _fileCounter + 1;
    }
}

