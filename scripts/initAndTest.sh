#!/bin/bash
# Script Bash para inicializar e testar o sistema completo
# Uso: bash scripts/initAndTest.sh

echo "🚀 Inicializando Sistema de Marketplace de Arquivos"
echo ""

# Verificar se o IPFS está rodando
echo "📡 Verificando conexão com IPFS..."
if curl -s -X POST http://localhost:5001/api/v0/version > /dev/null 2>&1; then
    echo "✅ IPFS está rodando!"
else
    echo "❌ IPFS não está rodando!"
    echo "   Por favor, inicie o IPFS Desktop antes de continuar."
    exit 1
fi

echo ""
echo "📦 Compilando contratos..."
npx hardhat compile

if [ $? -ne 0 ]; then
    echo "❌ Erro ao compilar contratos!"
    exit 1
fi

echo "✅ Contratos compilados com sucesso!"
echo ""
echo "🧪 Executando testes..."
npx hardhat test

if [ $? -ne 0 ]; then
    echo "❌ Alguns testes falharam!"
    exit 1
fi

echo ""
echo "✅ Todos os testes passaram!"
echo ""
echo "📋 Próximos passos:"
echo "   1. Inicie o nó Hardhat em um terminal separado: npx hardhat node"
echo "   2. Execute o teste completo: npx hardhat run scripts/testCompleteFlow.js --network localhost"
echo "   3. Ou siga o guia manual no GUIA_RAPIDO.md"
echo ""

