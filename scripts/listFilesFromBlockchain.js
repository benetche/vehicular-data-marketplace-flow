const { ethers } = require("hardhat");

/**
 * Busca todos os arquivos diretamente da blockchain
 * sem depender de arquivos JSON locais
 */
async function main() {
  console.log("🔍 === BUSCANDO ARQUIVOS NA BLOCKCHAIN ===\n");

  const FileMarketplace = await ethers.getContractFactory("FileMarketplace");
  const provider = ethers.provider;

  // Buscar todos os eventos FileUploaded na blockchain
  // Isso busca desde o bloco 0 até o bloco atual
  console.log("📡 Buscando eventos FileUploaded na blockchain...");

  try {
    // Obter o bloco atual
    const currentBlock = await provider.getBlockNumber();
    console.log(`   Bloco atual: ${currentBlock}\n`);

    // Buscar todos os eventos FileUploaded emitidos por contratos FileMarketplace
    // Usamos o evento FileUploaded que tem fileId, uploader, ipfsHash e price
    const fileUploadedEvent =
      FileMarketplace.interface.getEvent("FileUploaded");
    const fileUploadedTopic = fileUploadedEvent.topicHash;

    // Buscar todos os logs que correspondem ao evento FileUploaded
    // Isso pode retornar logs de múltiplos contratos FileMarketplace
    const logs = await provider.getLogs({
      fromBlock: 0,
      toBlock: currentBlock,
      topics: [fileUploadedTopic], // Evento FileUploaded
    });

    if (logs.length === 0) {
      console.log("❌ Nenhum arquivo encontrado na blockchain.\n");
      console.log("💡 Dica: Faça upload de um arquivo primeiro usando:");
      console.log("   npx hardhat run scripts/uploadFile.js -- <arquivo>\n");
      return;
    }

    console.log(`✅ Encontrados ${logs.length} evento(s) de upload\n`);

    // Agrupar logs por endereço do contrato
    const contractsMap = new Map();

    for (const log of logs) {
      const contractAddress = log.address;

      if (!contractsMap.has(contractAddress)) {
        contractsMap.set(contractAddress, []);
      }

      try {
        // Tentar fazer parse do log
        const parsed = FileMarketplace.interface.parseLog({
          topics: log.topics,
          data: log.data,
        });

        if (parsed && parsed.name === "FileUploaded") {
          contractsMap.get(contractAddress).push({
            fileId: parsed.args.fileId.toString(),
            uploader: parsed.args.uploader,
            ipfsHash: parsed.args.ipfsHash,
            price: parsed.args.price,
            blockNumber: log.blockNumber,
            transactionHash: log.transactionHash,
          });
        }
      } catch (e) {
        // Se não conseguir fazer parse, pode ser de outro contrato
        // Tentar fazer attach e parse novamente
        try {
          const contract = FileMarketplace.attach(contractAddress);
          const parsed = contract.interface.parseLog({
            topics: log.topics,
            data: log.data,
          });

          if (parsed && parsed.name === "FileUploaded") {
            contractsMap.get(contractAddress).push({
              fileId: parsed.args.fileId.toString(),
              uploader: parsed.args.uploader,
              ipfsHash: parsed.args.ipfsHash,
              price: parsed.args.price,
              blockNumber: log.blockNumber,
              transactionHash: log.transactionHash,
            });
          }
        } catch (e2) {
          // Ignorar logs que não conseguimos fazer parse
          continue;
        }
      }
    }

    // Listar todos os arquivos encontrados
    let totalFiles = 0;

    console.log("=".repeat(80));
    console.log(`📋 ARQUIVOS ENCONTRADOS NA BLOCKCHAIN`);
    console.log("=".repeat(80) + "\n");

    for (const [contractAddress, files] of contractsMap.entries()) {
      console.log(`📦 Contrato: ${contractAddress}`);
      console.log(`   Total de arquivos: ${files.length}\n`);

      // Verificar se o contrato ainda existe e obter informações atualizadas
      try {
        const contract = FileMarketplace.attach(contractAddress);
        const totalFilesInContract = await contract.getTotalFiles();

        console.log(
          `   ✅ Contrato ativo (${totalFilesInContract.toString()} arquivos no total)\n`
        );

        for (const fileInfo of files) {
          totalFiles++;
          console.log(`   File ID: ${fileInfo.fileId}`);
          console.log(`     IPFS Hash: ${fileInfo.ipfsHash}`);
          console.log(`     Uploader: ${fileInfo.uploader}`);
          console.log(`     Preço: ${ethers.formatEther(fileInfo.price)} ETH`);
          console.log(`     Bloco: ${fileInfo.blockNumber}`);
          console.log(`     TX: ${fileInfo.transactionHash}\n`);

          // Verificar se o arquivo ainda existe no contrato
          try {
            const [hash, uploader, price, exists] = await contract.getFile(
              fileInfo.fileId
            );
            if (!exists) {
              console.log(`     ⚠️  Arquivo foi removido ou não existe mais\n`);
            }
          } catch (e) {
            console.log(`     ⚠️  Erro ao verificar arquivo: ${e.message}\n`);
          }
        }
      } catch (e) {
        console.log(`   ⚠️  Erro ao acessar contrato: ${e.message}\n`);
        // Mesmo assim, mostrar os arquivos encontrados nos eventos
        for (const fileInfo of files) {
          totalFiles++;
          console.log(`   File ID: ${fileInfo.fileId}`);
          console.log(`     IPFS Hash: ${fileInfo.ipfsHash}`);
          console.log(`     Uploader: ${fileInfo.uploader}`);
          console.log(`     Preço: ${ethers.formatEther(fileInfo.price)} ETH`);
          console.log(`     Bloco: ${fileInfo.blockNumber}\n`);
        }
      }

      console.log("-".repeat(80) + "\n");
    }

    console.log("=".repeat(80));
    console.log(`📊 TOTAL: ${totalFiles} arquivo(s) encontrado(s)`);
    console.log("=".repeat(80) + "\n");

    // Verificar compras de um buyer (se especificado)
    const buyerIndex = parseInt(process.argv[2] || "1");
    const accounts = await ethers.getSigners();

    if (buyerIndex < accounts.length) {
      const buyer = accounts[buyerIndex];
      console.log("=".repeat(80));
      console.log(`🛒 Verificando compras do Buyer: ${buyer.address}`);
      console.log("=".repeat(80) + "\n");

      let purchasedCount = 0;

      for (const contractAddress of contractsMap.keys()) {
        try {
          const contract = FileMarketplace.attach(contractAddress);
          const purchasedFiles = await contract.getPurchasedFiles(
            buyer.address
          );

          if (purchasedFiles.length > 0) {
            purchasedCount += purchasedFiles.length;
            console.log(`📦 Contrato: ${contractAddress}`);
            for (const fileId of purchasedFiles) {
              try {
                const [ipfsHash, uploader, price] = await contract.getFile(
                  fileId
                );
                console.log(`  ✅ File ID: ${fileId.toString()}`);
                console.log(`     IPFS: ${ipfsHash}`);
                console.log(
                  `     Preço pago: ${ethers.formatEther(price)} ETH\n`
                );
              } catch (e) {
                console.log(
                  `  ✅ File ID: ${fileId.toString()} (erro ao obter detalhes)\n`
                );
              }
            }
          }
        } catch (e) {
          // Continuar com outros contratos
          continue;
        }
      }

      if (purchasedCount === 0) {
        console.log("Nenhum arquivo comprado por este buyer.\n");
      } else {
        console.log(`Total de arquivos comprados: ${purchasedCount}\n`);
      }
    }
  } catch (error) {
    console.error("❌ Erro ao buscar na blockchain:", error.message);
    if (error.message.includes("network")) {
      console.error(
        "\n💡 Certifique-se de que está conectado à rede correta (--network localhost)"
      );
    }
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
