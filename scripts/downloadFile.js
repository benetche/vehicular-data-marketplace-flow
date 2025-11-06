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
                throw new Error("Função create não encontrada no módulo ipfs-http-client");
            }
        } catch (e) {
            console.error("Erro ao importar ipfs-http-client:", e.message);
            process.exit(1);
        }
    }
    // Conectar ao IPFS local
    const ipfs = create({
        host: "localhost",
        port: 5001,
        protocol: "http",
    });

    // Verificar argumentos
    const fileId = process.argv[2];
    const buyerIndex = parseInt(process.argv[3] || "1");

    if (!fileId) {
        console.error("Por favor, forneça o File ID: npx hardhat run scripts/downloadFile.js -- <file-id> [buyer-index]");
        process.exit(1);
    }

    // Obter contas
    const accounts = await ethers.getSigners();
    if (buyerIndex >= accounts.length) {
        console.error(`Índice de conta inválido. Máximo: ${accounts.length - 1}`);
        process.exit(1);
    }

    const buyer = accounts[buyerIndex];
    console.log(`Buyer address: ${buyer.address}`);

    // Obter o contrato
    const contractAddress = process.env.CONTRACT_ADDRESS;
    if (!contractAddress) {
        console.error("Por favor, defina CONTRACT_ADDRESS como variável de ambiente");
        process.exit(1);
    }

    const FileMarketplace = await ethers.getContractFactory("FileMarketplace");
    const fileMarketplace = FileMarketplace.attach(contractAddress);

    // Verificar se o arquivo existe
    const [ipfsHash, uploader, price, exists] = await fileMarketplace.getFile(fileId);

    if (!exists) {
        console.error(`Arquivo com ID ${fileId} não existe`);
        process.exit(1);
    }

    // Verificar se foi comprado
    const hasPurchased = await fileMarketplace.checkPurchase(fileId, buyer.address);
    if (!hasPurchased) {
        console.error(`Você não comprou este arquivo! File ID: ${fileId}`);
        console.error(`Para comprar, execute: npx hardhat run scripts/purchaseFile.js -- ${fileId} ${buyerIndex}`);
        process.exit(1);
    }

    console.log(`\n✅ Você possui este arquivo!`);
    console.log(`File ID: ${fileId}`);
    console.log(`IPFS Hash: ${ipfsHash}`);
    console.log(`\nBaixando arquivo do IPFS...`);

    try {
        // Baixar arquivo do IPFS
        const chunks = [];
        for await (const chunk of ipfs.cat(ipfsHash)) {
            chunks.push(chunk);
        }

        const fileBuffer = Buffer.concat(chunks);

        // Criar diretório de downloads se não existir
        const downloadsDir = path.join(__dirname, "..", "downloads");
        if (!fs.existsSync(downloadsDir)) {
            fs.mkdirSync(downloadsDir, { recursive: true });
        }

        // Salvar arquivo
        const fileName = `file-${fileId}-${Date.now()}`;
        const filePath = path.join(downloadsDir, fileName);
        fs.writeFileSync(filePath, fileBuffer);

        console.log(`✅ Arquivo baixado com sucesso!`);
        console.log(`Caminho: ${filePath}`);
        console.log(`Tamanho: ${fileBuffer.length} bytes`);

    } catch (error) {
        console.error("Erro ao baixar arquivo:", error.message);
        if (error.message.includes("ECONNREFUSED")) {
            console.error("\n⚠️  Erro: Não foi possível conectar ao IPFS.");
            console.error("   Certifique-se de que o IPFS Desktop está rodando localmente.");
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

