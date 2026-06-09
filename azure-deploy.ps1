# Azure Deployment Script for TradeNXT Web Application
# This script helps deploy the application to Azure Container Registry and Azure Container Instances

param(
    [Parameter(Mandatory=$true)]
    [string]$ResourceGroupName,
    
    [Parameter(Mandatory=$true)]
    [string]$ContainerRegistryName,
    
    [Parameter(Mandatory=$true)]
    [string]$ContainerInstanceName,
    
    [Parameter(Mandatory=$false)]
    [string]$Location = "East US"
)

Write-Host "Starting Azure deployment for TradeNXT Web Application..." -ForegroundColor Green

# Login to Azure (if not already logged in)
Write-Host "Checking Azure login status..." -ForegroundColor Yellow
$context = Get-AzContext
if (-not $context) {
    Write-Host "Please login to Azure..." -ForegroundColor Yellow
    Connect-AzAccount
}

# Create Resource Group if it doesn't exist
Write-Host "Creating/Checking Resource Group: $ResourceGroupName" -ForegroundColor Yellow
$rg = Get-AzResourceGroup -Name $ResourceGroupName -ErrorAction SilentlyContinue
if (-not $rg) {
    New-AzResourceGroup -Name $ResourceGroupName -Location $Location
    Write-Host "Resource Group created successfully!" -ForegroundColor Green
} else {
    Write-Host "Resource Group already exists." -ForegroundColor Green
}

# Create Azure Container Registry if it doesn't exist
Write-Host "Creating/Checking Azure Container Registry: $ContainerRegistryName" -ForegroundColor Yellow
$acr = Get-AzContainerRegistry -ResourceGroupName $ResourceGroupName -Name $ContainerRegistryName -ErrorAction SilentlyContinue
if (-not $acr) {
    New-AzContainerRegistry -ResourceGroupName $ResourceGroupName -Name $ContainerRegistryName -Sku Basic -Location $Location
    Write-Host "Azure Container Registry created successfully!" -ForegroundColor Green
} else {
    Write-Host "Azure Container Registry already exists." -ForegroundColor Green
}

# Enable admin user for ACR
Write-Host "Enabling admin user for ACR..." -ForegroundColor Yellow
Update-AzContainerRegistry -ResourceGroupName $ResourceGroupName -Name $ContainerRegistryName -EnableAdminUser

# Get ACR credentials
Write-Host "Getting ACR credentials..." -ForegroundColor Yellow
$acrCredentials = Get-AzContainerRegistryCredential -ResourceGroupName $ResourceGroupName -Name $ContainerRegistryName
$acrLoginServer = (Get-AzContainerRegistry -ResourceGroupName $ResourceGroupName -Name $ContainerRegistryName).LoginServer

Write-Host "ACR Login Server: $acrLoginServer" -ForegroundColor Cyan
Write-Host "ACR Username: $($acrCredentials.Username)" -ForegroundColor Cyan

# Build and push Docker image
Write-Host "Building and pushing Docker image..." -ForegroundColor Yellow
$imageName = "$acrLoginServer/tradenxt-web:latest"

# Login to ACR
docker login $acrLoginServer -u $acrCredentials.Username -p $acrCredentials.Password

# Build image
docker build -t $imageName .

# Push image
docker push $imageName

Write-Host "Docker image pushed successfully!" -ForegroundColor Green

# Deploy to Azure Container Instances
Write-Host "Deploying to Azure Container Instances..." -ForegroundColor Yellow
$securePassword = ConvertTo-SecureString $acrCredentials.Password -AsPlainText -Force
$psCred = New-Object System.Management.Automation.PSCredential($acrCredentials.Username, $securePassword)

New-AzContainerGroup `
    -ResourceGroupName $ResourceGroupName `
    -Name $ContainerInstanceName `
    -Image $imageName `
    -OsType Linux `
    -Cpu 1 `
    -MemoryInGB 1.5 `
    -IpAddressType Public `
    -Port 80 `
    -RegistryCredential $psCred `
    -Location $Location

# Get the public IP
$containerGroup = Get-AzContainerGroup -ResourceGroupName $ResourceGroupName -Name $ContainerInstanceName
$publicIP = $containerGroup.IpAddress

Write-Host "Deployment completed successfully!" -ForegroundColor Green
Write-Host "Application URL: http://$publicIP" -ForegroundColor Cyan
Write-Host "Resource Group: $ResourceGroupName" -ForegroundColor Cyan
Write-Host "Container Registry: $ContainerRegistryName" -ForegroundColor Cyan
Write-Host "Container Instance: $ContainerInstanceName" -ForegroundColor Cyan

Write-Host "`nNext steps:" -ForegroundColor Yellow
Write-Host "1. Wait a few minutes for the container to fully start" -ForegroundColor White
Write-Host "2. Access your application at: http://$publicIP" -ForegroundColor White
Write-Host "3. Login with: john@gmail.com / john@gmail.com" -ForegroundColor White