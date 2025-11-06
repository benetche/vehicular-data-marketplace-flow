// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title IPaymentHandler
 * @notice Interface para gerenciamento de pagamentos
 */
interface IPaymentHandler {
    function transferPayment(address payable _recipient, uint256 _amount) external payable returns (bool);
}

