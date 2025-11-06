const { ethers } = require("hardhat");

/**
 * Script para fazer deploy do FileMarketplace modular
 * Deploy usando a Factory para criar todos os contratos necessários
 */
async function main() {
  console.log("🚀 === DEPLOY DO MARKETPLACE MODULAR ===\n");

  const [deployer] = await ethers.getSigners();
  console.log("📋 Deployer:", deployer.address);
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("💰 Saldo:", ethers.formatEther(balance), "ETH\n");

  // Opção 1: Deploy usando Factory (recomendado)
  console.log("📦 Opção 1: Deploy usando Factory...\n");
  
  const FileMarketplaceFactory = await ethers.getContractFactory("FileMarketplaceFactory");
  const factory = await FileMarketplaceFactory.deploy();
  await factory.waitForDeployment();
  const factoryAddress = await factory.getAddress();
  console.log("✅ Factory implantada em:", factoryAddress);

  // Criar marketplace através da factory
  console.log("\n🔨 Criando marketplace através da factory...");
  const tx = await factory.createMarketplace();
  const receipt = await tx.wait();

  // Buscar evento MarketplaceCreated
  const marketplaceCreatedEvent = receipt.logs.find((log) => {
    try {
      const parsed = factory.interface.parseLog(log);
      return parsed && parsed.name === "MarketplaceCreated";
    } catch (e) {
      return false;
    }
  });

  if (marketplaceCreatedEvent) {
    const parsed = factory.interface.parseLog(marketplaceCreatedEvent);
    const marketplaceAddress = parsed.args.marketplace;
    const fileRegistryAddress = parsed.args.fileRegistry;
    const purchaseManagerAddress = parsed.args.purchaseManager;
    const paymentHandlerAddress = parsed.args.paymentHandler;

    console.log("\n✅ Marketplace criado com sucesso!");
    console.log("📦 Marketplace:", marketplaceAddress);
    console.log("📁 FileRegistry:", fileRegistryAddress);
    console.log("🛒 PurchaseManager:", purchaseManagerAddress);
    console.log("💰 PaymentHandler:", paymentHandlerAddress);

    // Salvar endereços
    const fs = require("fs");
    const path = require("path");
    const deploymentInfo = {
      timestamp: new Date().toISOString(),
      factory: factoryAddress,
      marketplace: marketplaceAddress,
      fileRegistry: fileRegistryAddress,
      purchaseManager: purchaseManagerAddress,
      paymentHandler: paymentHandlerAddress,
      network: "localhost",
    };

    const deploymentsDir = path.join(__dirname, "..", "deployments");
    if (!fs.existsSync(deploymentsDir)) {
      fs.mkdirSync(deploymentsDir, { recursive: true });
    }

    const deploymentFile = path.join(deploymentsDir, `deployment-${Date.now()}.json`);
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
    console.log(`\n💾 Informações de deploy salvas em: ${deploymentFile}`);

    // Definir variável de ambiente para uso em outros scripts
    console.log(`\n💡 Para usar em outros scripts, defina:`);
    console.log(`   Windows PowerShell: $env:CONTRACT_ADDRESS="${marketplaceAddress}"`);
    console.log(`   Linux/Mac: export CONTRACT_ADDRESS="${marketplaceAddress}"`);
  } else {
    console.error("❌ Erro: Não foi possível encontrar o evento MarketplaceCreated");
  }

  console.log("\n🎉 === DEPLOY CONCLUÍDO ===\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Erro no deploy:", error);
    process.exit(1);
  });

