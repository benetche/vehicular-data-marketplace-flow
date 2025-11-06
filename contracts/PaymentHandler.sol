// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./interfaces/IPaymentHandler.sol";

/**
 * @title PaymentHandler
 * @notice Contrato responsável por gerenciar transferências de pagamento
 */
contract PaymentHandler is IPaymentHandler {
    /**
     * @notice Transfere pagamento para um destinatário
     * @dev Esta função deve ser chamada apenas pelo FileMarketplace
     * @param _recipient Endereço que receberá o pagamento
     * @param _amount Quantidade em wei a ser transferida
     * @return success true se a transferência foi bem-sucedida
     */
    function transferPayment(
        address payable _recipient,
        uint256 _amount
    ) external payable override returns (bool) {
        require(_recipient != address(0), "PaymentHandler: Invalid recipient address");
        require(_amount > 0, "PaymentHandler: Amount must be greater than zero");
        require(msg.value >= _amount, "PaymentHandler: Insufficient payment");

        (bool success, ) = _recipient.call{value: _amount}("");
        require(success, "PaymentHandler: Payment transfer failed");

        // Se houver troco, reverter para o remetente
        if (msg.value > _amount) {
            (bool refundSuccess, ) = msg.sender.call{value: msg.value - _amount}("");
            // Não falha se o reembolso falhar, apenas loga
            require(refundSuccess, "PaymentHandler: Refund failed");
        }

        return success;
    }
}

