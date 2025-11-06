const { ethers } = require("hardhat");

/**
 * Script auxiliar para executar testes rápidos
 * Uso: npx hardhat run scripts/runTest.js --network localhost
 */

async function main() {
  console.log("🧪 === TESTE RÁPIDO DO MARKETPLACE ===\n");

  // Obter contas
  const [uploader, buyer] = await ethers.getSigners();
  console.log(`Uploader: ${uploader.address}`);
  console.log(`Buyer: ${buyer.address}\n`);

  // Implantar contrato
  console.log("Implantando contrato...");
  const FileMarketplace = await ethers.getContractFactory("FileMarketplace");
  const fileMarketplace = await FileMarketplace.deploy();
  await fileMarketplace.waitForDeployment();
  const contractAddress = await fileMarketplace.getAddress();
  console.log(`✅ Contrato: ${contractAddress}\n`);

  // Upload de arquivo
  console.log("Fazendo upload de arquivo...");
  const ipfsHash = "QmTest123";
  const price = ethers.parseEther("0.1");
  const uploadTx = await fileMarketplace.connect(uploader).uploadFile(ipfsHash, price);
  await uploadTx.wait();
  console.log("✅ Arquivo enviado!\n");

  // Comprar arquivo
  console.log("Comprando arquivo...");
  const purchaseTx = await fileMarketplace.connect(buyer).purchaseFile(1, { value: price });
  await purchaseTx.wait();
  console.log("✅ Arquivo comprado!\n");

  // Verificar compra
  const hasPurchased = await fileMarketplace.checkPurchase(1, buyer.address);
  console.log(`Compra verificada: ${hasPurchased}`);

  console.log("\n✅ Teste concluído!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

