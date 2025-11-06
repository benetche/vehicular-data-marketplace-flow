# File Marketplace - Guia de Instalação e Execução

Sistema completo de marketplace de arquivos usando blockchain (Hardhat/Ethereum) e IPFS para armazenamento descentralizado, com arquitetura modular.

## 📋 Pré-requisitos

1. **Node.js** (versão 18 ou superior)
2. **IPFS Desktop** instalado e rodando localmente
   - Baixe em: https://docs.ipfs.tech/install/ipfs-desktop/
   - Certifique-se de que está rodando na porta 5001 antes de executar os scripts

## 🚀 Instalação

1. Clone o repositório e instale as dependências:

```bash
npm install
```

2. Certifique-se de que o IPFS Desktop está rodando localmente

3. Compile os contratos:

```bash
npx hardhat compile
```

## 🏗️ Estrutura do Projeto

### 📁 Contratos (contracts/)

- **`FileMarketplace.sol`** - Contrato principal que orquestra todas as operações do marketplace
- **`FileRegistry.sol`** - Gerencia armazenamento e registro de arquivos
- **`PurchaseManager.sol`** - Gerencia compras e controle de acesso
- **`PaymentHandler.sol`** - Gerencia transferências de pagamento
- **`FileMarketplaceFactory.sol`** - Factory para deploy simplificado de todos os contratos
- **`interfaces/IFileRegistry.sol`** - Interface para registro de arquivos
- **`interfaces/IPurchaseManager.sol`** - Interface para gerenciamento de compras
- **`interfaces/IPaymentHandler.sol`** - Interface para transferências de pagamento

### 📜 Scripts (scripts/)

- **`deployModular.js`** - Deploy de todos os contratos usando Factory
- **`uploadFile.js`** - Faz upload de arquivo para IPFS e registra na blockchain
- **`purchaseFile.js`** - Compra um arquivo usando carteira digital
- **`downloadFile.js`** - Baixa arquivo comprado do IPFS
- **`listFiles.js`** - Lista todos os arquivos disponíveis (busca automática na blockchain)
- **`listFilesFromBlockchain.js`** - Busca detalhada de arquivos diretamente na blockchain
- **`testCompleteFlow.js`** - Teste completo automatizado (end-to-end) com relatório de gas no console
- **`testUpload.js`** - Teste rápido de upload
- **`setupWallets.js`** - Visualiza carteiras disponíveis e saldos
- **`runTest.js`** - Teste rápido do sistema
- **`initAndTest.ps1`** - Script PowerShell para inicialização completa
- **`initAndTest.sh`** - Script Bash para inicialização completa
- **`setContractAddress.ps1`** - Helper PowerShell para definir endereço do contrato
- **`helpers/deployMarketplace.js`** - Helper para deploy modular (usado em scripts e testes)

### 🧪 Testes (test/)

- **`FileMarketplace.test.js`** - Testes unitários completos do marketplace
- **`helpers/deployMarketplace.js`** - Helper para deploy nos testes

### 📚 Documentação

- **`README.md`** - Este arquivo (guia de instalação e execução)
- **`GUIA_RAPIDO.md`** - Guia rápido de uso com exemplos práticos
- **`IMPLEMENTACAO.md`** - Documentação detalhada da implementação
- **`ARQUITETURA_MODULAR.md`** - Documentação da arquitetura modular
- **`BUSCA_BLOCKCHAIN.md`** - Como funciona a busca descentralizada
- **`CORRECAO_IPFS.md`** - Correção do import do IPFS

## 🎯 Execução Rápida

### 1. Iniciar o nó Hardhat local

Em um terminal, inicie o nó Hardhat:

```bash
npx hardhat node
```

Deixe este terminal rodando. Em outro terminal, execute os comandos abaixo.

### 2. Verificar carteiras disponíveis

```bash
npx hardhat run scripts/setupWallets.js
```

Isso mostrará as carteiras disponíveis:

- **Conta 0**: Uploader (padrão)
- **Conta 1**: Buyer (padrão)
- **Contas 2-9**: Contas adicionais

### 3. Deploy do Marketplace

**Opção A: Usando Factory (Recomendado)**

```bash
npx hardhat run scripts/deployModular.js --network localhost
```

**Opção B: Deploy automático (primeiro upload)**

O contrato será deployado automaticamente na primeira execução de `uploadFile.js`.

### 4. Fazer upload de um arquivo

```bash
npx hardhat run scripts/uploadFile.js -- <caminho-do-arquivo> [preço-em-ETH]
```

**Exemplo:**

```bash
# Upload com preço padrão (0.05 ETH)
npx hardhat run scripts/uploadFile.js -- ./example-file.txt

# Upload com preço personalizado
npx hardhat run scripts/uploadFile.js -- ./example-file.txt 0.1
```

### 5. Listar arquivos disponíveis

```bash
npx hardhat run scripts/listFiles.js --network localhost
```

**✨ Funcionalidade:** O script busca automaticamente na blockchain através de eventos. Não precisa definir `CONTRACT_ADDRESS`!

**Alternativa com mais detalhes:**

```bash
npx hardhat run scripts/listFilesFromBlockchain.js --network localhost
```

### 6. Comprar um arquivo

```bash
npx hardhat run scripts/purchaseFile.js -- <file-id> [buyer-index]
```

**Exemplo:**

```bash
# Comprar arquivo ID 1 usando a conta Buyer padrão (índice 1)
npx hardhat run scripts/purchaseFile.js -- 1

# Comprar usando outra conta (índice 2)
npx hardhat run scripts/purchaseFile.js -- 1 2
```

**Nota:** Se não usar busca automática, defina `CONTRACT_ADDRESS`:

**Windows (PowerShell):**

```powershell
$env:CONTRACT_ADDRESS="0x..."
```

**Linux/Mac:**

```bash
export CONTRACT_ADDRESS="0x..."
```

### 7. Baixar um arquivo comprado

```bash
npx hardhat run scripts/downloadFile.js -- <file-id> [buyer-index]
```

**Exemplo:**

```bash
# Baixar arquivo ID 1 usando a conta Buyer padrão
npx hardhat run scripts/downloadFile.js -- 1

# Baixar usando outra conta
npx hardhat run scripts/downloadFile.js -- 1 2
```

O arquivo será salvo no diretório `downloads/`.

## 🧪 Executar Testes

### Testes Unitários

Execute todos os testes:

```bash
npx hardhat test
```

Execute testes com relatório de gas:

```bash
REPORT_GAS=true npx hardhat test
```

Os testes incluem:

- ✅ Testes de upload de arquivos
- ✅ Testes de compra de arquivos
- ✅ Testes de validação e segurança
- ✅ Testes de integração com IPFS (se disponível)

### Teste Completo Automatizado (End-to-End)

Para testar todo o fluxo completo (upload → compra → download) com relatório de gas no console:

```bash
# Terminal 1: Iniciar nó Hardhat
npx hardhat node

# Terminal 2: Executar teste completo
npx hardhat run scripts/testCompleteFlow.js --network localhost
```

Este teste automatizado:

- ✅ Configura carteiras
- ✅ Implanta contratos modulares
- ✅ Conecta ao IPFS
- ✅ Cria e faz upload de arquivo
- ✅ Verifica arquivo disponível
- ✅ Realiza compra
- ✅ Verifica transferência de fundos
- ✅ Faz download do arquivo
- ✅ Valida integridade do arquivo
- ✅ **Exibe relatório de gas no console**

## 📝 Fluxo Completo de Exemplo

```bash
# 1. Iniciar nó Hardhat (em um terminal separado)
npx hardhat node

# 2. Deploy do marketplace
npx hardhat run scripts/deployModular.js --network localhost

# 3. Fazer upload de um arquivo
npx hardhat run scripts/uploadFile.js -- ./example-file.txt 0.05

# 4. Listar arquivos (busca automática na blockchain)
npx hardhat run scripts/listFiles.js --network localhost

# 5. Comprar arquivo (substitua 1 pelo File ID exibido)
npx hardhat run scripts/purchaseFile.js -- 1

# 6. Baixar arquivo comprado
npx hardhat run scripts/downloadFile.js -- 1
```

## 🛠️ Comandos Úteis

```bash
# Compilar contratos
npx hardhat compile

# Limpar cache e artifacts
npx hardhat clean

# Verificar carteiras
npx hardhat run scripts/setupWallets.js

# Teste rápido
npx hardhat run scripts/runTest.js --network localhost
```

## 📁 Estrutura de Arquivos Gerados

- **`downloads/`** - Contém arquivos baixados do IPFS
- **`test-files/`** - Arquivos temporários de teste
- **`deployments/`** - Informações de deploy (quando usando deployModular.js)

## ⚠️ Notas Importantes

1. **IPFS Desktop**: Deve estar rodando antes de executar uploads ou downloads
2. **Rede Local**: O projeto usa a rede Hardhat local. Para produção, configure outras redes no `hardhat.config.cjs`
3. **Saldo**: As carteiras no Hardhat local começam com 10000 ETH cada, suficiente para testes
4. **Busca Automática**: O `listFiles.js` busca automaticamente na blockchain, não precisa mais de `CONTRACT_ADDRESS` na maioria dos casos

## 📚 Tecnologias Utilizadas

- **Hardhat**: Framework de desenvolvimento Ethereum
- **Solidity**: Linguagem de smart contracts
- **IPFS**: Sistema de arquivos distribuído
- **Ethers.js**: Biblioteca para interagir com Ethereum
- **Chai**: Framework de testes

## 🏗️ Arquitetura

O sistema utiliza uma **arquitetura modular** com separação de responsabilidades:

- **FileRegistry**: Armazenamento de arquivos
- **PurchaseManager**: Gerenciamento de compras
- **PaymentHandler**: Transferências de pagamento
- **FileMarketplace**: Orquestração principal
