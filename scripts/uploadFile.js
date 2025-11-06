const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

// Importar IPFS dinamicamente
let create = null;
let ipfsHttpClient = null;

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
  // Conectar ao IPFS local (IPFS Desktop normalmente roda na porta 5001)
  const ipfs = create({
    host: "localhost",
    port: 5001,
    protocol: "http",
  });

  console.log("Conectando ao IPFS...");

  // Obter as contas do Hardhat
  const [uploader] = await ethers.getSigners();
  console.log("Uploader address:", uploader.address);

  // Verificar se o arquivo foi fornecido como argumento
  const filePath = process.argv[2];
  if (!filePath) {
    console.error(
      "Por favor, forneça o caminho do arquivo: npx hardhat run scripts/uploadFile.js -- <caminho-do-arquivo>"
    );
    process.exit(1);
  }

  // Verificar se o arquivo existe
  if (!fs.existsSync(filePath)) {
    console.error(`Arquivo não encontrado: ${filePath}`);
    process.exit(1);
  }

  // Ler o arquivo
  const fileBuffer = fs.readFileSync(filePath);
  const fileName = path.basename(filePath);

  console.log(`Fazendo upload do arquivo: ${fileName}...`);

  try {
    // Fazer upload para o IPFS
    const result = await ipfs.add({
      path: fileName,
      content: fileBuffer,
    });

    const ipfsHash = result.cid.toString();
    console.log(`Arquivo enviado para IPFS! Hash: ${ipfsHash}`);

    // Obter o preço do arquivo (fornecido como segundo argumento ou padrão)
    const price = process.argv[3]
      ? ethers.parseEther(process.argv[3])
      : ethers.parseEther("0.01");

    // Implantar ou obter o contrato
    const contractAddress = process.env.CONTRACT_ADDRESS;
    let fileMarketplace;

    if (contractAddress) {
      // Usar contrato existente
      const FileMarketplace = await ethers.getContractFactory(
        "FileMarketplace"
      );
      fileMarketplace = FileMarketplace.attach(contractAddress);
      console.log(`Usando contrato existente em: ${contractAddress}`);
    } else {
      // Implantar novo contrato
      console.log("Implantando novo contrato...");
      const FileMarketplace = await ethers.getContractFactory(
        "FileMarketplace"
      );
      fileMarketplace = await FileMarketplace.deploy();
      await fileMarketplace.waitForDeployment();
      const deployedAddress = await fileMarketplace.getAddress();
      console.log(`Contrato implantado em: ${deployedAddress}`);
      console.log(
        `\nIMPORTANTE: Defina CONTRACT_ADDRESS=${deployedAddress} para usar este contrato nas próximas operações`
      );
    }

    // Registrar o arquivo na blockchain
    console.log("Registrando arquivo na blockchain...");
    const tx = await fileMarketplace.uploadFile(ipfsHash, price);
    const receipt = await tx.wait();

    // Obter o fileId do evento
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
      console.log(`\n✅ Arquivo registrado com sucesso!`);
      console.log(`File ID: ${fileId}`);
      console.log(`IPFS Hash: ${ipfsHash}`);
      console.log(`Preço: ${ethers.formatEther(price)} ETH`);
      console.log(`Uploader: ${uploader.address}`);
    }

    // Nota: Informações são armazenadas na blockchain
    // Use listFiles.js ou listFilesFromBlockchain.js para consultar
    console.log(
      `\n💡 Dica: Use 'npx hardhat run scripts/listFiles.js --network localhost' para listar arquivos`
    );
  } catch (error) {
    console.error("Erro ao fazer upload:", error.message);
    if (error.message.includes("ECONNREFUSED")) {
      console.error("\n⚠️  Erro: Não foi possível conectar ao IPFS.");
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
