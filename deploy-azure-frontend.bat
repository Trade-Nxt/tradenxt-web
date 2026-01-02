@echo off
setlocal enabledelayedexpansion

REM TradeNXT Web - Azure Static Web Apps Deployment Script (Windows)
echo 🚀 Starting TradeNXT Web (Frontend) Azure Deployment...

REM Configuration
set RESOURCE_GROUP=tradenxt-rg
set STATIC_WEB_APP_NAME=tradenxt-web-%RANDOM%
set LOCATION=eastus2
set SKU=Free

REM Check if Azure CLI is installed
az --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Azure CLI is not installed. Please install it first.
    pause
    exit /b 1
)

REM Login to Azure
echo 🔐 Logging into Azure...
az login

REM Create Resource Group (if not exists)
echo 📦 Creating/Using resource group: %RESOURCE_GROUP%
az group create --name %RESOURCE_GROUP% --location %LOCATION% --output none

REM Create Static Web App
echo 🌐 Creating Static Web App: %STATIC_WEB_APP_NAME%
az staticwebapp create --name %STATIC_WEB_APP_NAME% --resource-group %RESOURCE_GROUP% --location %LOCATION% --sku %SKU%

REM Get deployment token
echo 🔑 Getting deployment token...
for /f %%i in ('az staticwebapp secrets list --name %STATIC_WEB_APP_NAME% --resource-group %RESOURCE_GROUP% --query properties.apiKey -o tsv') do set DEPLOYMENT_TOKEN=%%i

REM Build the application
echo 🔨 Building application...
call npm install
call npm run build

REM Deploy using SWA CLI
echo 📦 Deploying to Static Web App...
npx @azure/static-web-apps-cli deploy --deployment-token %DEPLOYMENT_TOKEN% --app-location "." --output-location "dist"

REM Get app URL
for /f %%i in ('az staticwebapp show --name %STATIC_WEB_APP_NAME% --resource-group %RESOURCE_GROUP% --query defaultHostname -o tsv') do set APP_URL=%%i

echo.
echo ✅ Frontend deployment completed successfully!
echo.
echo 📋 Deployment Summary:
echo    Resource Group: %RESOURCE_GROUP%
echo    Static Web App: %STATIC_WEB_APP_NAME%
echo    App URL: https://%APP_URL%
echo.
echo ⚠️ Next Steps:
echo 1. Update your backend CORS_ORIGIN to: https://%APP_URL%
echo 2. Update frontend API URL in environment variables
echo.
echo 🎉 Frontend is live!
pause