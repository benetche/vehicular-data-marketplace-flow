const { ethers } = require("hardhat");

/**
 * Busca endereços de contratos via variável de ambiente (fallback)
 * A busca principal é feita na blockchain via eventos
 */
function findContractAddressFromEnv() {
    if (process.env.CONTRACT_ADDRESS) {
        return [process.env.CONTRACT_ADDRESS];
    }
    return [];
}

/**
 * Busca contratos na blockchain através de eventos
 */
async function findContractsFromBlockchain() {
    const FileMarketplace = await ethers.getContractFactory("FileMarketplace");
    const provider = ethers.provider;

    try {
        const currentBlock = await provider.getBlockNumber();
        const fileUploadedEvent = FileMarketplace.interface.getEvent("FileUploaded");
        const fileUploadedTopic = fileUploadedEvent.topicHash;

        const logs = await provider.getLogs({
            fromBlock: 0,
            toBlock: currentBlock,
            topics: [fileUploadedTopic],
        });

        const contracts = new Set();
        for (const log of logs) {
            contracts.add(log.address);
        }

        return Array.from(contracts);
    } catch (error) {
        console.warn("⚠️  Erro ao buscar contratos na blockchain:", error.message);
        return [];
    }
}

async function main() {
    // Buscar contratos diretamente da blockchain
    console.log("🔍 Buscando contratos na blockchain...\n");
    let contractAddresses = await findContractsFromBlockchain();

    // Se não encontrou na blockchain, tentar variável de ambiente (fallback)
    if (contractAddresses.length === 0) {
        console.log("📝 Tentando usar CONTRACT_ADDRESS da variável de ambiente (fallback)...\n");
        contractAddresses = findContractAddressFromEnv();
    }
    
    // Se ainda não encontrou, erro
    if (contractAddresses.length === 0) {
        console.error("❌ Erro: Não foi possível encontrar contratos.");
        console.error("\nOpções:");
        console.error("  1. Defina CONTRACT_ADDRESS como variável de ambiente");
        console.error("  2. Faça upload de um arquivo primeiro (busca automática na blockchain)");
        console.error("  3. Use: npx hardhat run scripts/listFilesFromBlockchain.js");
        console.error("\n💡 Dica: Contratos são encontrados automaticamente através de eventos na blockchain");
        console.error("   Não é mais necessário manter arquivos JSON locais!\n");
        console.error("Exemplo:");
        console.error('  Windows PowerShell: $env:CONTRACT_ADDRESS="0x..."');
        console.error('  Linux/Mac: export CONTRACT_ADDRESS="0x..."');
        process.exit(1);
    }

    console.log(`✅ Encontrados ${contractAddresses.length} contrato(s) na blockchain\n`);

    const FileMarketplace = await ethers.getContractFactory("FileMarketplace");
    let totalFilesAll = 0;
    let allFiles = [];

    // Listar arquivos de todos os contratos encontrados
    for (const contractAddress of contractAddresses) {
        console.log(`📦 Contrato: ${contractAddress}`);
        const fileMarketplace = FileMarketplace.attach(contractAddress);

        try {
            const totalFiles = await fileMarketplace.getTotalFiles();
            console.log(`   Total de arquivos: ${totalFiles.toString()}\n`);

            if (totalFiles > 0n) {
                for (let i = 1; i <= totalFiles; i++) {
                    const [ipfsHash, uploader, price, exists] = await fileMarketplace.getFile(i);
                    
                    if (exists) {
                        allFiles.push({
                            contractAddress,
                            fileId: i,
                            ipfsHash,
                            uploader,
                            price,
                        });
                        totalFilesAll++;
                    }
                }
            }
        } catch (error) {
            console.error(`   ⚠️  Erro ao acessar contrato: ${error.message}\n`);
        }
    }

    if (totalFilesAll === 0) {
        console.log("Nenhum arquivo encontrado no marketplace.");
        return;
    }

    // Listar todos os arquivos encontrados
    console.log("\n" + "=".repeat(80));
    console.log(`📋 TOTAL DE ARQUIVOS ENCONTRADOS: ${totalFilesAll}`);
    console.log("=".repeat(80) + "\n");

    for (const file of allFiles) {
        console.log(`File ID: ${file.fileId} (Contrato: ${file.contractAddress.slice(0, 10)}...)`);
        console.log(`  IPFS Hash: ${file.ipfsHash}`);
        console.log(`  Uploader: ${file.uploader}`);
        console.log(`  Preço: ${ethers.formatEther(file.price)} ETH\n`);
    }

    // Obter contas para verificar compras
    const accounts = await ethers.getSigners();
    const buyerIndex = parseInt(process.argv[2] || "1");
    
    if (buyerIndex < accounts.length) {
        const buyer = accounts[buyerIndex];
        console.log("=".repeat(80));
        console.log(`🛒 Verificando compras do Buyer: ${buyer.address}`);
        console.log("=".repeat(80) + "\n");

        let purchasedCount = 0;
        for (const contractAddress of contractAddresses) {
            try {
                const fileMarketplace = FileMarketplace.attach(contractAddress);
                const purchasedFiles = await fileMarketplace.getPurchasedFiles(buyer.address);
                
                if (purchasedFiles.length > 0) {
                    purchasedCount += purchasedFiles.length;
                    console.log(`📦 Contrato: ${contractAddress}`);
                    for (const fileId of purchasedFiles) {
                        const [ipfsHash, uploader, price] = await fileMarketplace.getFile(fileId);
                        console.log(`  ✅ File ID: ${fileId.toString()}`);
                        console.log(`     IPFS: ${ipfsHash}`);
                        console.log(`     Preço pago: ${ethers.formatEther(price)} ETH\n`);
                    }
                }
            } catch (error) {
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
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });

