require("@nomicfoundation/hardhat-toolbox");

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.28",
  networks: {
    hardhat: {
      accounts: {
        // Configurar 10 contas com saldo inicial para testes
        // Conta 0 será o Uploader, Conta 1 será o Buyer
        count: 10,
        accountsBalance: "10000000000000000000000", // 10000 ETH cada
      },
    },
    localhost: {
      url: "http://127.0.0.1:8545",
    },
  },
};
