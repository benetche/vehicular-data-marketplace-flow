// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./interfaces/IFileRegistry.sol";
import "./interfaces/IPurchaseManager.sol";
import "./interfaces/IPaymentHandler.sol";
import "./FileRegistry.sol";
import "./PurchaseManager.sol";
import "./PaymentHandler.sol";

/**
 * @title FileMarketplace
 * @notice Contrato principal que orquestra o marketplace de arquivos
 * @dev Utiliza composição para separar responsabilidades em contratos especializados
 */
contract FileMarketplace {
    IFileRegistry private fileRegistry;
    IPurchaseManager private purchaseManager;
    IPaymentHandler private paymentHandler;

    event FileUploaded(
        uint256 indexed fileId,
        address indexed uploader,
        string ipfsHash,
        uint256 price
    );

    event FilePurchased(
        uint256 indexed fileId,
        address indexed buyer,
        address indexed uploader,
        uint256 price
    );

    /**
     * @notice Construtor que inicializa os contratos de componentes
     * @param _fileRegistry Endereço do contrato FileRegistry
     * @param _purchaseManager Endereço do contrato PurchaseManager
     * @param _paymentHandler Endereço do contrato PaymentHandler
     */
    constructor(
        address _fileRegistry,
        address _purchaseManager,
        address _paymentHandler
    ) {
        require(_fileRegistry != address(0), "FileMarketplace: Invalid fileRegistry address");
        require(_purchaseManager != address(0), "FileMarketplace: Invalid purchaseManager address");
        require(_paymentHandler != address(0), "FileMarketplace: Invalid paymentHandler address");

        fileRegistry = IFileRegistry(_fileRegistry);
        purchaseManager = IPurchaseManager(_purchaseManager);
        paymentHandler = IPaymentHandler(_paymentHandler);
    }

    /**
     * @notice Uploader faz upload de um arquivo
     * @param _ipfsHash Hash IPFS do arquivo
     * @param _price Preço do arquivo em wei
     * @return fileId ID único do arquivo registrado
     */
    function uploadFile(string memory _ipfsHash, uint256 _price) public returns (uint256) {
        uint256 fileId = fileRegistry.registerFile(_ipfsHash, msg.sender, _price);
        
        emit FileUploaded(fileId, msg.sender, _ipfsHash, _price);
        return fileId;
    }

    /**
     * @notice Buyer compra um arquivo
     * @param _fileId ID do arquivo a ser comprado
     */
    function purchaseFile(uint256 _fileId) public payable {
        require(fileRegistry.fileExists(_fileId), "FileMarketplace: File does not exist");
        
        (, address uploader, uint256 price, bool exists) = 
            fileRegistry.getFile(_fileId);
        
        require(exists, "FileMarketplace: File does not exist");
        require(msg.value == price, "FileMarketplace: Incorrect payment amount");
        require(!purchaseManager.hasPurchased(_fileId, msg.sender), "FileMarketplace: File already purchased by this buyer");
        require(uploader != msg.sender, "FileMarketplace: Cannot purchase your own file");

        // Registra a compra
        purchaseManager.recordPurchase(_fileId, msg.sender);

        // Transfere o pagamento para o uploader via PaymentHandler
        paymentHandler.transferPayment{value: msg.value}(payable(uploader), msg.value);

        emit FilePurchased(_fileId, msg.sender, uploader, msg.value);
    }

    /**
     * @notice Retorna informações de um arquivo
     * @param _fileId ID do arquivo
     * @return ipfsHash Hash IPFS do arquivo
     * @return uploader Endereço do uploader
     * @return price Preço do arquivo
     * @return exists Se o arquivo existe
     */
    function getFile(uint256 _fileId) public view returns (
        string memory ipfsHash,
        address uploader,
        uint256 price,
        bool exists
    ) {
        return fileRegistry.getFile(_fileId);
    }

    /**
     * @notice Retorna todos os IDs de arquivos comprados por um buyer
     * @param _buyer Endereço do comprador
     * @return Array de fileIds comprados
     */
    function getPurchasedFiles(address _buyer) public view returns (uint256[] memory) {
        return purchaseManager.getPurchasedFiles(_buyer);
    }

    /**
     * @notice Verifica se um buyer comprou um arquivo específico
     * @param _fileId ID do arquivo
     * @param _buyer Endereço do comprador
     * @return true se o buyer comprou o arquivo
     */
    function checkPurchase(uint256 _fileId, address _buyer) public view returns (bool) {
        return purchaseManager.hasPurchased(_fileId, _buyer);
    }

    /**
     * @notice Retorna o próximo ID de arquivo que será usado
     * @return Próximo fileId
     */
    function getNextFileId() public view returns (uint256) {
        return fileRegistry.getNextFileId();
    }

    /**
     * @notice Retorna o total de arquivos no marketplace
     * @return Total de arquivos
     */
    function getTotalFiles() public view returns (uint256) {
        return fileRegistry.getTotalFiles();
    }

    /**
     * @notice Permite que o contrato receba ETH (para pagamentos)
     */
    receive() external payable {}
}
