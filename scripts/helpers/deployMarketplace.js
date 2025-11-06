const { ethers } = require("hardhat");

/**
 * Helper para fazer deploy do FileMarketplace modular
 * Pode ser usado em scripts e testes
 * @returns {Object} Objeto com todos os contratos deployados
 */
async function deployMarketplace() {
  // Deploy dos componentes
  const FileRegistry = await ethers.getContractFactory("FileRegistry");
  const PurchaseManager = await ethers.getContractFactory("PurchaseManager");
  const PaymentHandler = await ethers.getContractFactory("PaymentHandler");

  const fileRegistry = await FileRegistry.deploy();
  await fileRegistry.waitForDeployment();

  const purchaseManager = await PurchaseManager.deploy();
  await purchaseManager.waitForDeployment();

  const paymentHandler = await PaymentHandler.deploy();
  await paymentHandler.waitForDeployment();

  // Deploy do contrato principal
  const FileMarketplace = await ethers.getContractFactory("FileMarketplace");
  const fileMarketplace = await FileMarketplace.deploy(
    await fileRegistry.getAddress(),
    await purchaseManager.getAddress(),
    await paymentHandler.getAddress()
  );
  await fileMarketplace.waitForDeployment();

  return {
    fileMarketplace,
    fileRegistry,
    purchaseManager,
    paymentHandler,
    addresses: {
      fileMarketplace: await fileMarketplace.getAddress(),
      fileRegistry: await fileRegistry.getAddress(),
      purchaseManager: await purchaseManager.getAddress(),
      paymentHandler: await paymentHandler.getAddress(),
    },
  };
}

module.exports = { deployMarketplace };

