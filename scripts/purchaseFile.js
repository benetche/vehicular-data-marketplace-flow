const { ethers } = require("hardhat");

async function main() {
    // Verificar argumentos
    const fileId = process.argv[2];
    const buyerIndex = parseInt(process.argv[3] || "1"); // Por padrão usa a segunda conta (índice 1)

    if (!fileId) {
        console.error("Por favor, forneça o File ID: npx hardhat run scripts/purchaseFile.js -- <file-id> [buyer-index]");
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

    // Obter informações do arquivo
    const [ipfsHash, uploader, price, exists] = await fileMarketplace.getFile(fileId);

    if (!exists) {
        console.error(`Arquivo com ID ${fileId} não existe`);
        process.exit(1);
    }

    console.log(`\nInformações do arquivo:`);
    console.log(`File ID: ${fileId}`);
    console.log(`IPFS Hash: ${ipfsHash}`);
    console.log(`Uploader: ${uploader}`);
    console.log(`Preço: ${ethers.formatEther(price)} ETH`);

    // Verificar se já foi comprado
    const alreadyPurchased = await fileMarketplace.checkPurchase(fileId, buyer.address);
    if (alreadyPurchased) {
        console.error("Este arquivo já foi comprado por você!");
        process.exit(1);
    }

    // Verificar saldo
    const balance = await ethers.provider.getBalance(buyer.address);
    if (balance < price) {
        console.error(`Saldo insuficiente! Necessário: ${ethers.formatEther(price)} ETH, Disponível: ${ethers.formatEther(balance)} ETH`);
        process.exit(1);
    }

    // Realizar compra
    console.log(`\nRealizando compra...`);
    try {
        const tx = await fileMarketplace.connect(buyer).purchaseFile(fileId, { value: price });
        console.log(`Transação enviada: ${tx.hash}`);
        
        const receipt = await tx.wait();
        console.log(`✅ Compra realizada com sucesso!`);
        console.log(`Gas usado: ${receipt.gasUsed.toString()}`);

        // Obter informações do evento
        const event = receipt.logs.find(log => {
            try {
                const parsed = fileMarketplace.interface.parseLog(log);
                return parsed && parsed.name === "FilePurchased";
            } catch (e) {
                return false;
            }
        });

        if (event) {
            const parsed = fileMarketplace.interface.parseLog(event);
            console.log(`\nDetalhes da compra:`);
            console.log(`File ID: ${parsed.args.fileId.toString()}`);
            console.log(`Buyer: ${parsed.args.buyer}`);
            console.log(`Uploader: ${parsed.args.uploader}`);
            console.log(`Preço pago: ${ethers.formatEther(parsed.args.price)} ETH`);
        }

        console.log(`\nO arquivo agora está disponível para download!`);
        console.log(`IPFS Hash: ${ipfsHash}`);

    } catch (error) {
        console.error("Erro ao realizar compra:", error.message);
        process.exit(1);
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });

