# Script PowerShell para definir o endereço do contrato
# Uso: .\scripts\setContractAddress.ps1 <endereço-do-contrato>

param(
    [Parameter(Mandatory=$true)]
    [string]$ContractAddress
)

$env:CONTRACT_ADDRESS = $ContractAddress
Write-Host "✅ CONTRACT_ADDRESS definido como: $ContractAddress" -ForegroundColor Green
Write-Host "⚠️  Nota: Esta variável é válida apenas para esta sessão do PowerShell" -ForegroundColor Yellow
Write-Host "   Para tornar permanente, adicione ao seu perfil PowerShell ou use variáveis do sistema" -ForegroundColor Yellow

