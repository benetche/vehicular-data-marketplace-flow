# Script PowerShell para inicializar e testar o sistema completo
# Uso: .\scripts\initAndTest.ps1

Write-Host "🚀 Inicializando Sistema de Marketplace de Arquivos" -ForegroundColor Cyan
Write-Host ""

# Verificar se o IPFS está rodando
Write-Host "📡 Verificando conexão com IPFS..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:5001/api/v0/version" -Method POST -TimeoutSec 2 -ErrorAction Stop
    Write-Host "✅ IPFS está rodando!" -ForegroundColor Green
} catch {
    Write-Host "❌ IPFS não está rodando!" -ForegroundColor Red
    Write-Host "   Por favor, inicie o IPFS Desktop antes de continuar." -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "📦 Compilando contratos..." -ForegroundColor Yellow
npx hardhat compile

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Erro ao compilar contratos!" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Contratos compilados com sucesso!" -ForegroundColor Green
Write-Host ""
Write-Host "🧪 Executando testes..." -ForegroundColor Yellow
npx hardhat test

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Alguns testes falharam!" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "✅ Todos os testes passaram!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Próximos passos:" -ForegroundColor Cyan
Write-Host "   1. Inicie o nó Hardhat em um terminal separado: npx hardhat node" -ForegroundColor White
Write-Host "   2. Execute o teste completo: npx hardhat run scripts/testCompleteFlow.js --network localhost" -ForegroundColor White
Write-Host "   3. Ou siga o guia manual no GUIA_RAPIDO.md" -ForegroundColor White
Write-Host ""

