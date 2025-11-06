const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

// Importar IPFS dinamicamente
let create = null;
let ipfsHttpClient = null;

async function main() {
  console.log("🚀 === TESTE DE UPLOAD DE ARQUIVO ===\n");

  // Importar IPFS usando import dinâmico (ESM)
  if (!ipfsHttpClient) {
    try {
      ipfsHttpClient = await import("ipfs-http-client");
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

  // Conectar ao IPFS local
  console.log("🌐 Conectando ao IPFS local...");
  let ipfs;
  try {
    ipfs = create({
      host: "localhost",
      port: 5001,
      protocol: "http",
    });
    const version = await ipfs.version();
    console.log(`✅ IPFS conectado! Versão: ${version.version}\n`);
  } catch (error) {
    console.error("❌ Erro ao conectar ao IPFS:", error.message);
    console.error(
      "⚠️  Certifique-se de que o IPFS Desktop está rodando localmente!\n"
    );
    process.exit(1);
  }

  // Obter contas
  const [uploader] = await ethers.getSigners();
  console.log(`👤 Uploader: ${uploader.address}\n`);

  // Usar arquivo de exemplo
  const filePath = path.join(__dirname, "..", "example-file.txt");
  if (!fs.existsSync(filePath)) {
    console.error(`❌ Arquivo não encontrado: ${filePath}`);
    process.exit(1);
  }

  // Ler arquivo
  const fileBuffer = fs.readFileSync(filePath);
  const fileName = path.basename(filePath);
  const fileSize = fileBuffer.length;

  console.log(`📄 Arquivo: ${fileName}`);
  console.log(`📊 Tamanho: ${fileSize} bytes\n`);

  // Fazer upload para IPFS
  console.log("📤 Fazendo upload para IPFS...");
  try {
    const result = await ipfs.add({
      path: fileName,
      content: fileBuffer,
    });

    const ipfsHash = result.cid.toString();
    console.log(`✅ Upload concluído!`);
    console.log(`   Hash IPFS: ${ipfsHash}\n`);

    // Implantar ou obter contrato
    const contractAddress = process.env.CONTRACT_ADDRESS;
    let fileMarketplace;

    if (contractAddress) {
      // Usar contrato existente
      const FileMarketplace = await ethers.getContractFactory(
        "FileMarketplace"
      );
      fileMarketplace = FileMarketplace.attach(contractAddress);
      console.log(`📦 Usando contrato existente: ${contractAddress}\n`);
    } else {
      // Implantar novo contrato
      console.log("📦 Implantando novo contrato...");
      const FileMarketplace = await ethers.getContractFactory(
        "FileMarketplace"
      );
      fileMarketplace = await FileMarketplace.deploy();
      await fileMarketplace.waitForDeployment();
      const deployedAddress = await fileMarketplace.getAddress();
      console.log(`✅ Contrato implantado: ${deployedAddress}\n`);
      console.log(
        `💡 IMPORTANTE: Defina CONTRACT_ADDRESS=${deployedAddress} para próximas operações\n`
      );
    }

    // Registrar na blockchain
    const price = ethers.parseEther("0.05"); // 0.05 ETH
    console.log(`💰 Preço: ${ethers.formatEther(price)} ETH`);
    console.log(`📝 Registrando na blockchain...\n`);

    const tx = await fileMarketplace.connect(uploader).uploadFile(ipfsHash, price);
    const receipt = await tx.wait();

    // Obter File ID do evento
    const event = receipt.logs.find((log) => {
      try {
        const parsed = fileMarketplace.interface.parseLog(log);
        return parsed && parsed.name === "FileUploaded";
      } catch (e) {
        return false;
      }
    });

    if (event) {
      const parsed = fileMarketplace.interface.parseLog(event);
      const fileId = parsed.args.fileId;

      console.log("✅ Arquivo registrado com sucesso na blockchain!\n");
      console.log("📋 Resumo:");
      console.log(`   File ID: ${fileId}`);
      console.log(`   IPFS Hash: ${ipfsHash}`);
      console.log(`   Preço: ${ethers.formatEther(price)} ETH`);
      console.log(`   Uploader: ${uploader.address}`);
      console.log(`   Contrato: ${await fileMarketplace.getAddress()}\n`);

      // Verificar na blockchain
      const [hash, uploaderAddr, filePrice, exists] =
        await fileMarketplace.getFile(fileId);
      console.log("🔍 Verificação na blockchain:");
      console.log(`   Hash IPFS: ${hash}`);
      console.log(`   Uploader: ${uploaderAddr}`);
      console.log(`   Preço: ${ethers.formatEther(filePrice)} ETH`);
      console.log(`   Existe: ${exists}\n`);

      // Nota: Informações são armazenadas na blockchain
      // Use listFiles.js ou listFilesFromBlockchain.js para consultar
      console.log(`💡 Dica: Use 'npx hardhat run scripts/listFiles.js --network localhost' para listar arquivos\n`);

      console.log("🎉 === TESTE DE UPLOAD CONCLUÍDO COM SUCESSO! ===\n");
    } else {
      console.error("❌ Erro: Não foi possível obter File ID do evento");
      process.exit(1);
    }
  } catch (error) {
    console.error("❌ Erro ao fazer upload:", error.message);
    if (error.message.includes("ECONNREFUSED")) {
      console.error(
        "\n⚠️  Erro: Não foi possível conectar ao IPFS."
      );
      console.error(
        "   Certifique-se de que o IPFS Desktop está rodando localmente."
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

