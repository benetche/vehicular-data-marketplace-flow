const { ethers } = require("hardhat");

async function main() {
    console.log("=== Configuração de Carteiras ===\n");

    // Obter contas do Hardhat
    const accounts = await ethers.getSigners();

    console.log("Carteiras disponíveis:\n");
    console.log("─".repeat(80));

    for (let i = 0; i < Math.min(accounts.length, 10); i++) {
        const account = accounts[i];
        const balance = await ethers.provider.getBalance(account.address);
        
        const role = i === 0 ? "👤 Uploader (Padrão)" : i === 1 ? "👤 Buyer (Padrão)" : "👤 Conta Adicional";
        
        console.log(`${role}`);
        console.log(`  Endereço: ${account.address}`);
        console.log(`  Saldo: ${ethers.formatEther(balance)} ETH`);
        console.log();
    }

    console.log("\n💡 Dicas:");
    console.log("  - Conta 0 (índice 0) é usada como Uploader por padrão");
    console.log("  - Conta 1 (índice 1) é usada como Buyer por padrão");
    console.log("  - Você pode especificar um índice diferente nos scripts");
    console.log("\n📝 Exemplos:");
    console.log("  - Upload: npx hardhat run scripts/uploadFile.js -- <arquivo>");
    console.log("  - Compra: npx hardhat run scripts/purchaseFile.js -- <file-id> [buyer-index]");
    console.log("  - Download: npx hardhat run scripts/downloadFile.js -- <file-id> [buyer-index]");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });

