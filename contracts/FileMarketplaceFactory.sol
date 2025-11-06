// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./FileMarketplace.sol";
import "./FileRegistry.sol";
import "./PurchaseManager.sol";
import "./PaymentHandler.sol";

/**
 * @title FileMarketplaceFactory
 * @notice Factory para criar instâncias do FileMarketplace com seus componentes
 * @dev Facilita o deploy de todos os contratos necessários em uma única transação
 */
contract FileMarketplaceFactory {
    event MarketplaceCreated(
        address indexed marketplace,
        address indexed fileRegistry,
        address indexed purchaseManager,
        address paymentHandler
    );

    /**
     * @notice Cria uma nova instância do FileMarketplace com todos os componentes
     * @return marketplace Endereço do contrato FileMarketplace criado
     * @return fileRegistry Endereço do contrato FileRegistry criado
     * @return purchaseManager Endereço do contrato PurchaseManager criado
     * @return paymentHandler Endereço do contrato PaymentHandler criado
     */
    function createMarketplace() external returns (
        address marketplace,
        address fileRegistry,
        address purchaseManager,
        address paymentHandler
    ) {
        // Deploy dos componentes
        FileRegistry fileRegistryContract = new FileRegistry();
        PurchaseManager purchaseManagerContract = new PurchaseManager();
        PaymentHandler paymentHandlerContract = new PaymentHandler();

        // Deploy do contrato principal
        FileMarketplace marketplaceContract = new FileMarketplace(
            address(fileRegistryContract),
            address(purchaseManagerContract),
            address(paymentHandlerContract)
        );

        marketplace = address(marketplaceContract);
        fileRegistry = address(fileRegistryContract);
        purchaseManager = address(purchaseManagerContract);
        paymentHandler = address(paymentHandlerContract);

        emit MarketplaceCreated(
            marketplace,
            fileRegistry,
            purchaseManager,
            paymentHandler
        );
    }
}

