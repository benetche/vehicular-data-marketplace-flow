const { expect } = require("chai");
const { ethers } = require("hardhat");
const { deployMarketplace } = require("./helpers/deployMarketplace");
let ipfsClient = null;
let create = null;

const fs = require("fs");
const path = require("path");

describe("FileMarketplace", function () {
  let fileMarketplace;
  let fileRegistry;
  let purchaseManager;
  let paymentHandler;
  let uploader;
  let buyer;
  let buyer2;
  let ipfs;

  beforeEach(async function () {
    // Obter contas
    [uploader, buyer, buyer2] = await ethers.getSigners();

    // Implantar contratos modulares
    const contracts = await deployMarketplace();
    fileMarketplace = contracts.fileMarketplace;
    fileRegistry = contracts.fileRegistry;
    purchaseManager = contracts.purchaseManager;
    paymentHandler = contracts.paymentHandler;

    // Tentar importar IPFS dinamicamente usando import dinâmico (ESM)
    if (!create) {
      try {
        ipfsClient = await import("ipfs-http-client");
        // A versão 59+ exporta create diretamente
        create = ipfsClient.create;
      } catch (e) {
        // IPFS não disponível
        create = null;
      }
    }

    // Conectar ao IPFS (se disponível)
    if (create) {
      try {
        ipfs = create({
          host: "localhost",
          port: 5001,
          protocol: "http",
        });
        // Testar conexão
        await ipfs.version();
      } catch (error) {
        console.warn(
          "IPFS não disponível para testes. Testes de IPFS serão pulados."
        );
        ipfs = null;
      }
    } else {
      ipfs = null;
    }
  });

  describe("Upload de arquivos", function () {
    it("Deve permitir upload de arquivo com hash IPFS e preço", async function () {
      const ipfsHash = "QmTest123";
      const price = ethers.parseEther("0.1");

      const tx = await fileMarketplace
        .connect(uploader)
        .uploadFile(ipfsHash, price);
      const receipt = await tx.wait();

      // Verificar evento
      const event = receipt.logs.find((log) => {
        try {
          const parsed = fileMarketplace.interface.parseLog(log);
          return parsed && parsed.name === "FileUploaded";
        } catch (e) {
          return false;
        }
      });

      expect(event).to.not.be.undefined;
      const parsed = fileMarketplace.interface.parseLog(event);
      expect(parsed.args.uploader).to.equal(uploader.address);
      expect(parsed.args.ipfsHash).to.equal(ipfsHash);
      expect(parsed.args.price).to.equal(price);

      // Verificar informações do arquivo
      const [hash, uploaderAddr, filePrice, exists] =
        await fileMarketplace.getFile(1);
      expect(hash).to.equal(ipfsHash);
      expect(uploaderAddr).to.equal(uploader.address);
      expect(filePrice).to.equal(price);
      expect(exists).to.be.true;
    });

    it("Não deve permitir upload com hash vazio", async function () {
      const price = ethers.parseEther("0.1");

      await expect(
        fileMarketplace.connect(uploader).uploadFile("", price)
      ).to.be.revertedWith("FileRegistry: IPFS hash cannot be empty");
    });

    it("Não deve permitir upload com preço zero", async function () {
      const ipfsHash = "QmTest123";

      await expect(
        fileMarketplace.connect(uploader).uploadFile(ipfsHash, 0)
      ).to.be.revertedWith("FileRegistry: Price must be greater than zero");
    });

    it("Deve gerar IDs únicos para cada arquivo", async function () {
      const ipfsHash1 = "QmTest1";
      const ipfsHash2 = "QmTest2";
      const price = ethers.parseEther("0.1");

      await fileMarketplace.connect(uploader).uploadFile(ipfsHash1, price);
      await fileMarketplace.connect(uploader).uploadFile(ipfsHash2, price);

      const totalFiles = await fileMarketplace.getTotalFiles();
      expect(totalFiles).to.equal(2n);
    });
  });

  describe("Compra de arquivos", function () {
    beforeEach(async function () {
      // Upload de um arquivo antes de cada teste de compra
      const ipfsHash = "QmTest123";
      const price = ethers.parseEther("0.1");
      await fileMarketplace.connect(uploader).uploadFile(ipfsHash, price);
    });

    it("Deve permitir compra de arquivo com pagamento correto", async function () {
      const fileId = 1;
      const price = ethers.parseEther("0.1");
      const uploaderBalanceBefore = await ethers.provider.getBalance(
        uploader.address
      );

      const tx = await fileMarketplace
        .connect(buyer)
        .purchaseFile(fileId, { value: price });
      const receipt = await tx.wait();

      // Verificar evento
      const event = receipt.logs.find((log) => {
        try {
          const parsed = fileMarketplace.interface.parseLog(log);
          return parsed && parsed.name === "FilePurchased";
        } catch (e) {
          return false;
        }
      });

      expect(event).to.not.be.undefined;
      const parsed = fileMarketplace.interface.parseLog(event);
      expect(parsed.args.buyer).to.equal(buyer.address);
      expect(parsed.args.price).to.equal(price);

      // Verificar que o uploader recebeu o pagamento
      const uploaderBalanceAfter = await ethers.provider.getBalance(
        uploader.address
      );
      expect(uploaderBalanceAfter).to.be.gt(uploaderBalanceBefore);

      // Verificar que o arquivo foi marcado como comprado
      const hasPurchased = await fileMarketplace.checkPurchase(
        fileId,
        buyer.address
      );
      expect(hasPurchased).to.be.true;

      // Verificar lista de arquivos comprados
      const purchasedFiles = await fileMarketplace.getPurchasedFiles(
        buyer.address
      );
      expect(purchasedFiles).to.include(BigInt(fileId));
    });

    it("Não deve permitir compra com pagamento incorreto", async function () {
      const fileId = 1;
      const wrongPrice = ethers.parseEther("0.05");

      await expect(
        fileMarketplace
          .connect(buyer)
          .purchaseFile(fileId, { value: wrongPrice })
      ).to.be.revertedWith("FileMarketplace: Incorrect payment amount");
    });

    it("Não deve permitir compra de arquivo inexistente", async function () {
      const fileId = 999;
      const price = ethers.parseEther("0.1");

      await expect(
        fileMarketplace.connect(buyer).purchaseFile(fileId, { value: price })
      ).to.be.revertedWith("FileMarketplace: File does not exist");
    });

    it("Não deve permitir compra do próprio arquivo", async function () {
      const fileId = 1;
      const price = ethers.parseEther("0.1");

      await expect(
        fileMarketplace.connect(uploader).purchaseFile(fileId, { value: price })
      ).to.be.revertedWith("FileMarketplace: Cannot purchase your own file");
    });

    it("Não deve permitir compra duplicada", async function () {
      const fileId = 1;
      const price = ethers.parseEther("0.1");

      await fileMarketplace
        .connect(buyer)
        .purchaseFile(fileId, { value: price });

      await expect(
        fileMarketplace.connect(buyer).purchaseFile(fileId, { value: price })
      ).to.be.revertedWith(
        "FileMarketplace: File already purchased by this buyer"
      );
    });

    it("Deve permitir múltiplos compradores para o mesmo arquivo", async function () {
      const fileId = 1;
      const price = ethers.parseEther("0.1");

      await fileMarketplace
        .connect(buyer)
        .purchaseFile(fileId, { value: price });
      await fileMarketplace
        .connect(buyer2)
        .purchaseFile(fileId, { value: price });

      expect(await fileMarketplace.checkPurchase(fileId, buyer.address)).to.be
        .true;
      expect(await fileMarketplace.checkPurchase(fileId, buyer2.address)).to.be
        .true;
    });
  });

  describe("Funções de consulta", function () {
    it("Deve retornar informações corretas do arquivo", async function () {
      const ipfsHash = "QmTest123";
      const price = ethers.parseEther("0.1");

      await fileMarketplace.connect(uploader).uploadFile(ipfsHash, price);

      const [hash, uploaderAddr, filePrice, exists] =
        await fileMarketplace.getFile(1);
      expect(hash).to.equal(ipfsHash);
      expect(uploaderAddr).to.equal(uploader.address);
      expect(filePrice).to.equal(price);
      expect(exists).to.be.true;
    });

    it("Deve retornar lista vazia para comprador sem compras", async function () {
      const purchasedFiles = await fileMarketplace.getPurchasedFiles(
        buyer.address
      );
      expect(purchasedFiles).to.be.an("array").that.is.empty;
    });

    it("Deve retornar total de arquivos correto", async function () {
      expect(await fileMarketplace.getTotalFiles()).to.equal(0n);

      await fileMarketplace
        .connect(uploader)
        .uploadFile("QmTest1", ethers.parseEther("0.1"));
      expect(await fileMarketplace.getTotalFiles()).to.equal(1n);

      await fileMarketplace
        .connect(uploader)
        .uploadFile("QmTest2", ethers.parseEther("0.2"));
      expect(await fileMarketplace.getTotalFiles()).to.equal(2n);
    });
  });

  describe("Integração com IPFS", function () {
    it("Deve fazer upload de arquivo real para IPFS (se disponível)", async function () {
      if (!ipfs) {
        this.skip();
      }

      // Criar arquivo de teste
      const testContent = "Este é um arquivo de teste para IPFS";
      const testFileName = "test-file.txt";
      const testDir = path.join(__dirname, "..", "test-files");

      if (!fs.existsSync(testDir)) {
        fs.mkdirSync(testDir, { recursive: true });
      }

      const testFilePath = path.join(testDir, testFileName);
      fs.writeFileSync(testFilePath, testContent);

      try {
        // Upload para IPFS
        const fileBuffer = fs.readFileSync(testFilePath);
        const result = await ipfs.add({
          path: testFileName,
          content: fileBuffer,
        });

        const ipfsHash = result.cid.toString();
        expect(ipfsHash).to.not.be.empty;

        // Registrar na blockchain
        const price = ethers.parseEther("0.1");
        const tx = await fileMarketplace
          .connect(uploader)
          .uploadFile(ipfsHash, price);
        await tx.wait();

        // Verificar
        const [hash, uploaderAddr, filePrice, exists] =
          await fileMarketplace.getFile(1);
        expect(hash).to.equal(ipfsHash);
        expect(exists).to.be.true;

        // Limpar
        fs.unlinkSync(testFilePath);
      } catch (error) {
        // Limpar em caso de erro
        if (fs.existsSync(testFilePath)) {
          fs.unlinkSync(testFilePath);
        }
        throw error;
      }
    });
  });
});
