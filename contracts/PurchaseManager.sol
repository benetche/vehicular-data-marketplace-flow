// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./interfaces/IPurchaseManager.sol";

/**
 * @title PurchaseManager
 * @notice Contrato responsável por gerenciar compras de arquivos pelos buyers
 */
contract PurchaseManager is IPurchaseManager {
    // Mapping de buyer address para array de fileIds comprados
    mapping(address => uint256[]) private _purchasedFiles;
    
    // Mapping de fileId para mapping de buyer address para bool (verifica se comprou)
    mapping(uint256 => mapping(address => bool)) private _hasPurchased;

    /**
     * @notice Registra uma compra de arquivo
     * @param _fileId ID do arquivo comprado
     * @param _buyer Endereço do comprador
     */
    function recordPurchase(
        uint256 _fileId,
        address _buyer
    ) external override {
        require(_buyer != address(0), "PurchaseManager: Invalid buyer address");
        require(!_hasPurchased[_fileId][_buyer], "PurchaseManager: File already purchased");

        _hasPurchased[_fileId][_buyer] = true;
        _purchasedFiles[_buyer].push(_fileId);
    }

    /**
     * @notice Verifica se um buyer comprou um arquivo específico
     * @param _fileId ID do arquivo
     * @param _buyer Endereço do comprador
     * @return true se o buyer comprou o arquivo
     */
    function hasPurchased(uint256 _fileId, address _buyer) external view override returns (bool) {
        return _hasPurchased[_fileId][_buyer];
    }

    /**
     * @notice Retorna todos os IDs de arquivos comprados por um buyer
     * @param _buyer Endereço do comprador
     * @return Array de fileIds comprados
     */
    function getPurchasedFiles(address _buyer) external view override returns (uint256[] memory) {
        return _purchasedFiles[_buyer];
    }
}

