const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

// Importar IPFS dinamicamente
let create = null;
let ipfsHttpClient = null;

// Estrutura para armazenar informações de gas
const gasReport = {
  transactions: [],
  totalGasUsed: 0n,
  totalCostETH: 0n,
};

async function main() {
  // Importar IPFS usando import dinâmico (ESM)
  if (!ipfsHttpClient) {
    try {
      ipfsHttpClient = await import("ipfs-http-client");
      // A versão 59+ exporta create diretamente
      create = ipfsHttpClient.create;
      if (!create) {
        throw new Error(
          "Função create não encontrada no módulo ipfs-http-client"
        );
      }
    } catch (e) {
      console.error("Erro ao importar ipfs-http-client:", e.message);
      process.exit(1);
    }
  }
  console.log("🚀 === TESTE COMPLETO DO FLUXO DE MARKETPLACE ===\n");

  // ============================================
  // 1. CONFIGURAÇÃO INICIAL
  // ============================================
  console.log("📋 1. Configurando carteiras...");
  const accounts = await ethers.getSigners();
  const uploader = accounts[0];
  const buyer = accounts[1];

  console.log(`   Uploader: ${uploader.address}`);
  console.log(`   Buyer: ${buyer.address}`);

  const uploaderBalance = await ethers.provider.getBalance(uploader.address);
  const buyerBalance = await ethers.provider.getBalance(buyer.address);
  console.log(`   Saldo Uploader: ${ethers.formatEther(uploaderBalance)} ETH`);
  console.log(`   Saldo Buyer: ${ethers.formatEther(buyerBalance)} ETH\n`);

  // Obter preço atual do gas (usar feeData)
  const feeData = await ethers.provider.getFeeData();
  const gasPrice = feeData.gasPrice || 0n;
  console.log(
    `   💰 Gas Price: ${ethers.formatUnits(gasPrice, "gwei")} Gwei\n`
  );

  // ============================================
  // 2. IMPLANTAR CONTRATOS MODULARES
  // ============================================
  console.log("📦 2. Implantando contratos modulares...");
  const deployStartBalance = await ethers.provider.getBalance(uploader.address);

  // Usar helper para deploy modular
  const { deployMarketplace } = require("./helpers/deployMarketplace");
  const contracts = await deployMarketplace();
  fileMarketplace = contracts.fileMarketplace;
  const contractAddress = contracts.addresses.fileMarketplace;

  // Obter receipt do deploy do FileMarketplace (último contrato deployado)
  const deployTx = fileMarketplace.deploymentTransaction();
  const deployReceipt = await ethers.provider.getTransactionReceipt(
    deployTx.hash
  );
  const deployEndBalance = await ethers.provider.getBalance(uploader.address);
  const deployCost = deployStartBalance - deployEndBalance;

  console.log(`   ✅ Marketplace implantado em: ${contractAddress}`);
  console.log(`   📁 FileRegistry: ${contracts.addresses.fileRegistry}`);
  console.log(`   🛒 PurchaseManager: ${contracts.addresses.purchaseManager}`);
  console.log(`   💰 PaymentHandler: ${contracts.addresses.paymentHandler}`);

  // Registrar informações de gas do deploy
  const deployGasPrice =
    deployReceipt.gasPrice || deployReceipt.effectiveGasPrice || gasPrice;
  gasReport.transactions.push({
    type: "Deploy Contract",
    txHash: deployTx.hash,
    gasUsed: deployReceipt.gasUsed,
    gasPrice: deployGasPrice,
    costETH: deployCost,
    blockNumber: deployReceipt.blockNumber,
  });
  gasReport.totalGasUsed += deployReceipt.gasUsed;
  gasReport.totalCostETH += deployCost;

  console.log(`   Gas usado: ${deployReceipt.gasUsed.toString()}`);
  console.log(`   Custo: ${ethers.formatEther(deployCost)} ETH\n`);

  // ============================================
  // 3. CONECTAR AO IPFS
  // ============================================
  console.log("🌐 3. Conectando ao IPFS local...");
  let ipfs;
  try {
    ipfs = create({
      host: "localhost",
      port: 5001,
      protocol: "http",
    });
    const version = await ipfs.version();
    console.log(`   ✅ IPFS conectado! Versão: ${version.version}\n`);
  } catch (error) {
    console.error("   ❌ Erro ao conectar ao IPFS:", error.message);
    console.error("   ⚠️  Certifique-se de que o IPFS Desktop está rodando!\n");
    process.exit(1);
  }

  // ============================================
  // 4. CRIAR E FAZER UPLOAD DE ARQUIVO DE TESTE
  // ============================================
  console.log("📤 4. Criando e fazendo upload de arquivo de teste...");

  // Criar arquivo de teste
  const testContent =
    `Este é um arquivo de teste gerado em ${new Date().toISOString()}\n` +
    `Uploader: ${uploader.address}\n` +
    `Contrato: ${contractAddress}\n` +
    `Conteúdo de teste para verificar o sistema de marketplace de arquivos.`;

  const testDir = path.join(__dirname, "..", "test-files");
  if (!fs.existsSync(testDir)) {
    fs.mkdirSync(testDir, { recursive: true });
  }

  const testFileName = `test-file-${Date.now()}.txt`;
  const testFilePath = path.join(testDir, testFileName);
  fs.writeFileSync(testFilePath, testContent);
  console.log(`   Arquivo criado: ${testFilePath}`);

  // Upload para IPFS
  const fileBuffer = fs.readFileSync(testFilePath);
  const ipfsResult = await ipfs.add({
    path: testFileName,
    content: fileBuffer,
  });
  const ipfsHash = ipfsResult.cid.toString();
  console.log(`   ✅ Arquivo enviado para IPFS! Hash: ${ipfsHash}`);

  // Registrar na blockchain
  const price = ethers.parseEther("0.05"); // 0.05 ETH
  console.log(`   Preço definido: ${ethers.formatEther(price)} ETH`);

  const uploadStartBalance = await ethers.provider.getBalance(uploader.address);
  const uploadTx = await fileMarketplace
    .connect(uploader)
    .uploadFile(ipfsHash, price);
  const uploadReceipt = await uploadTx.wait();
  const uploadEndBalance = await ethers.provider.getBalance(uploader.address);
  const uploadCost = uploadStartBalance - uploadEndBalance;

  const uploadEvent = uploadReceipt.logs.find((log) => {
    try {
      const parsed = fileMarketplace.interface.parseLog(log);
      return parsed && parsed.name === "FileUploaded";
    } catch (e) {
      return false;
    }
  });

  let fileId;
  if (uploadEvent) {
    const parsed = fileMarketplace.interface.parseLog(uploadEvent);
    fileId = parsed.args.fileId;
    console.log(`   ✅ Arquivo registrado na blockchain! File ID: ${fileId}`);

    // Registrar informações de gas do upload
    const uploadGasPrice =
      uploadReceipt.gasPrice || uploadReceipt.effectiveGasPrice || gasPrice;
    gasReport.transactions.push({
      type: "Upload File",
      txHash: uploadTx.hash,
      gasUsed: uploadReceipt.gasUsed,
      gasPrice: uploadGasPrice,
      costETH: uploadCost,
      blockNumber: uploadReceipt.blockNumber,
    });
    gasReport.totalGasUsed += uploadReceipt.gasUsed;
    gasReport.totalCostETH += uploadCost;

    console.log(`   Gas usado: ${uploadReceipt.gasUsed.toString()}`);
    console.log(`   Custo: ${ethers.formatEther(uploadCost)} ETH\n`);
  } else {
    console.error("   ❌ Erro ao obter File ID do evento");
    process.exit(1);
  }

  // ============================================
  // 5. VERIFICAR ARQUIVO DISPONÍVEL
  // ============================================
  console.log("🔍 5. Verificando arquivo disponível...");
  const [hash, uploaderAddr, filePrice, exists] = await fileMarketplace.getFile(
    fileId
  );
  console.log(`   File ID: ${fileId}`);
  console.log(`   IPFS Hash: ${hash}`);
  console.log(`   Uploader: ${uploaderAddr}`);
  console.log(`   Preço: ${ethers.formatEther(filePrice)} ETH`);
  console.log(`   Existe: ${exists}\n`);

  // ============================================
  // 6. VERIFICAR SALDOS ANTES DA COMPRA
  // ============================================
  console.log("💰 6. Verificando saldos antes da compra...");
  const uploaderBalanceBefore = await ethers.provider.getBalance(
    uploader.address
  );
  const buyerBalanceBefore = await ethers.provider.getBalance(buyer.address);
  console.log(`   Uploader: ${ethers.formatEther(uploaderBalanceBefore)} ETH`);
  console.log(`   Buyer: ${ethers.formatEther(buyerBalanceBefore)} ETH\n`);

  // ============================================
  // 7. BUYER COMPRA O ARQUIVO
  // ============================================
  console.log("🛒 7. Buyer comprando arquivo...");
  const purchaseStartBalance = await ethers.provider.getBalance(buyer.address);
  const purchaseTx = await fileMarketplace
    .connect(buyer)
    .purchaseFile(fileId, { value: price });
  console.log(`   Transação enviada: ${purchaseTx.hash}`);

  const purchaseReceipt = await purchaseTx.wait();
  const purchaseEndBalance = await ethers.provider.getBalance(buyer.address);
  // Custo = valor pago + gas
  const purchaseGasCost = purchaseStartBalance - purchaseEndBalance - price;

  console.log(
    `   ✅ Compra realizada! Gas usado: ${purchaseReceipt.gasUsed.toString()}`
  );

  const purchaseEvent = purchaseReceipt.logs.find((log) => {
    try {
      const parsed = fileMarketplace.interface.parseLog(log);
      return parsed && parsed.name === "FilePurchased";
    } catch (e) {
      return false;
    }
  });

  if (purchaseEvent) {
    const parsed = fileMarketplace.interface.parseLog(purchaseEvent);
    console.log(`   File ID: ${parsed.args.fileId.toString()}`);
    console.log(`   Buyer: ${parsed.args.buyer}`);
    console.log(`   Uploader: ${parsed.args.uploader}`);
    console.log(`   Preço pago: ${ethers.formatEther(parsed.args.price)} ETH`);

    // Registrar informações de gas da compra
    const purchaseGasPrice =
      purchaseReceipt.gasPrice || purchaseReceipt.effectiveGasPrice || gasPrice;
    gasReport.transactions.push({
      type: "Purchase File",
      txHash: purchaseTx.hash,
      gasUsed: purchaseReceipt.gasUsed,
      gasPrice: purchaseGasPrice,
      costETH: purchaseGasCost,
      blockNumber: purchaseReceipt.blockNumber,
    });
    gasReport.totalGasUsed += purchaseReceipt.gasUsed;
    gasReport.totalCostETH += purchaseGasCost;

    console.log(
      `   Custo de gas: ${ethers.formatEther(purchaseGasCost)} ETH\n`
    );
  }

  // ============================================
  // 8. VERIFICAR SALDOS APÓS A COMPRA
  // ============================================
  console.log("💰 8. Verificando saldos após a compra...");
  const uploaderBalanceAfter = await ethers.provider.getBalance(
    uploader.address
  );
  const buyerBalanceAfter = await ethers.provider.getBalance(buyer.address);
  console.log(`   Uploader: ${ethers.formatEther(uploaderBalanceAfter)} ETH`);
  console.log(`   Buyer: ${ethers.formatEther(buyerBalanceAfter)} ETH`);
  console.log(
    `   Uploader recebeu: ${ethers.formatEther(
      uploaderBalanceAfter - uploaderBalanceBefore
    )} ETH\n`
  );

  // ============================================
  // 9. VERIFICAR COMPRA REGISTRADA
  // ============================================
  console.log("✅ 9. Verificando compra registrada...");
  const hasPurchased = await fileMarketplace.checkPurchase(
    fileId,
    buyer.address
  );
  console.log(`   Buyer comprou o arquivo: ${hasPurchased}`);

  const purchasedFiles = await fileMarketplace.getPurchasedFiles(buyer.address);
  console.log(
    `   Total de arquivos comprados pelo buyer: ${purchasedFiles.length}`
  );
  console.log(
    `   File IDs comprados: ${purchasedFiles
      .map((id) => id.toString())
      .join(", ")}\n`
  );

  // ============================================
  // 10. DOWNLOAD DO ARQUIVO
  // ============================================
  console.log("⬇️  10. Fazendo download do arquivo do IPFS...");
  try {
    const chunks = [];
    for await (const chunk of ipfs.cat(ipfsHash)) {
      chunks.push(chunk);
    }
    const downloadedBuffer = Buffer.concat(chunks);
    const downloadedContent = downloadedBuffer.toString();

    const downloadsDir = path.join(__dirname, "..", "downloads");
    if (!fs.existsSync(downloadsDir)) {
      fs.mkdirSync(downloadsDir, { recursive: true });
    }

    const downloadedFileName = `downloaded-${fileId}-${Date.now()}.txt`;
    const downloadedFilePath = path.join(downloadsDir, downloadedFileName);
    fs.writeFileSync(downloadedFilePath, downloadedBuffer);

    console.log(`   ✅ Arquivo baixado com sucesso!`);
    console.log(`   Caminho: ${downloadedFilePath}`);
    console.log(`   Tamanho: ${downloadedBuffer.length} bytes`);
    console.log(`   Conteúdo original: ${testContent.substring(0, 50)}...`);
    console.log(
      `   Conteúdo baixado: ${downloadedContent.substring(0, 50)}...`
    );

    // Verificar se o conteúdo é igual
    if (testContent === downloadedContent) {
      console.log(`   ✅ Conteúdo verificado: Arquivo idêntico ao original!\n`);
    } else {
      console.log(`   ⚠️  Conteúdo diferente do original!\n`);
    }
  } catch (error) {
    console.error(`   ❌ Erro ao baixar arquivo: ${error.message}\n`);
  }

  // ============================================
  // 11. RESUMO FINAL
  // ============================================
  console.log("📊 === RESUMO FINAL ===\n");
  console.log(`✅ Contrato: ${contractAddress}`);
  console.log(`✅ File ID: ${fileId}`);
  console.log(`✅ IPFS Hash: ${ipfsHash}`);
  console.log(`✅ Uploader: ${uploader.address}`);
  console.log(`✅ Buyer: ${buyer.address}`);
  console.log(`✅ Preço: ${ethers.formatEther(price)} ETH`);
  console.log(`✅ Compra realizada: ${hasPurchased}`);
  console.log(
    `✅ Total de arquivos no marketplace: ${await fileMarketplace.getTotalFiles()}\n`
  );

  // ============================================
  // 12. RELATÓRIO DE GAS
  // ============================================
  generateGasReport();

  console.log("🎉 === TESTE COMPLETO FINALIZADO COM SUCESSO! ===\n");

  // Limpar arquivo de teste
  if (fs.existsSync(testFilePath)) {
    fs.unlinkSync(testFilePath);
  }
}

/**
 * Gera relatório detalhado de custos de gas
 */
function generateGasReport() {
  console.log("=".repeat(80));
  console.log("💰 === RELATÓRIO DE CUSTOS DE GAS ===\n");
  console.log("=".repeat(80) + "\n");

  // Tabela de transações
  console.log("📋 TRANSAÇÕES REALIZADAS:\n");
  console.log("-".repeat(100));
  console.log(
    "Tipo".padEnd(22) +
      "│ " +
      "Gas Usado".padStart(15) +
      " │ " +
      "Gas Price (Gwei)".padStart(18) +
      " │ " +
      "Custo (ETH)".padStart(20) +
      " │ " +
      "TX Hash".padStart(18)
  );
  console.log("-".repeat(100));

  for (const tx of gasReport.transactions) {
    const gasPriceGwei = parseFloat(
      ethers.formatUnits(tx.gasPrice, "gwei")
    ).toFixed(4);
    const costETH = parseFloat(ethers.formatEther(tx.costETH)).toFixed(8);
    const txHashShort = `${tx.txHash.substring(0, 10)}...${tx.txHash.substring(
      tx.txHash.length - 8
    )}`;

    console.log(
      tx.type.padEnd(20) +
        " │ " +
        tx.gasUsed.toString().padStart(15) +
        " │ " +
        gasPriceGwei.padStart(18) +
        " │ " +
        costETH.padStart(20) +
        " │ " +
        txHashShort.padStart(18)
    );
  }

  console.log("-".repeat(100) + "\n");

  // Totais
  console.log("📊 TOTAIS:\n");
  console.log(`   Total de Gas Usado: ${gasReport.totalGasUsed.toString()}`);
  console.log(
    `   Custo Total (ETH): ${ethers.formatEther(gasReport.totalCostETH)}`
  );

  // Análise por tipo
  console.log("\n📈 ANÁLISE POR TIPO DE TRANSAÇÃO:\n");
  const byType = {};
  for (const tx of gasReport.transactions) {
    if (!byType[tx.type]) {
      byType[tx.type] = { count: 0, totalGas: 0n, totalCost: 0n };
    }
    byType[tx.type].count++;
    byType[tx.type].totalGas += tx.gasUsed;
    byType[tx.type].totalCost += tx.costETH;
  }

  for (const [type, data] of Object.entries(byType)) {
    const avgGas = data.totalGas / BigInt(data.count);
    const avgCost = data.totalCost / BigInt(data.count);
    console.log(`   ${type}:`);
    console.log(`      Quantidade: ${data.count}`);
    console.log(`      Total Gas: ${data.totalGas.toString()}`);
    console.log(`      Média Gas: ${avgGas.toString()}`);
    console.log(`      Custo Médio: ${ethers.formatEther(avgCost)} ETH`);
    console.log(
      `      Custo Total: ${ethers.formatEther(data.totalCost)} ETH\n`
    );
  }

  // Estimativa em USD (usando preço estimado de $2000/ETH)
  // Nota: Em produção, você pode buscar o preço real via API
  const ethPriceUSD = 2000;
  const totalCostUSD =
    parseFloat(ethers.formatEther(gasReport.totalCostETH)) * ethPriceUSD;

  console.log("💵 ESTIMATIVA EM USD (ETH ≈ $2,000):\n");
  console.log(`   Custo Total: $${totalCostUSD.toFixed(2)}`);
  console.log(
    "\n   💡 Nota: Preço do ETH é estimado. Em produção, consulte APIs"
  );
  console.log("      como CoinGecko, CoinMarketCap ou similar.\n");

  console.log("=".repeat(80) + "\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Erro no teste:", error);
    process.exit(1);
  });
