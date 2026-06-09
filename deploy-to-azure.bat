@echo off
REM TradeNXT Web Application - Azure Deployment Script for Windows
REM This script deploys the application to Azure using Docker Hub as registry

echo 🚀 Starting TradeNXT Web Application Deployment to Azure...

REM Configuration
set DOCKER_HUB_USERNAME=your-dockerhub-username
set IMAGE_NAME=tradenxt-web
set AZURE_RESOURCE_GROUP=tradenxt-rg
set AZURE_CONTAINER_NAME=tradenxt-web-app
set AZURE_LOCATION=East US

echo 📋 Deployment Configuration:
echo    Docker Image: %DOCKER_HUB_USERNAME%/%IMAGE_NAME%:latest
echo    Resource Group: %AZURE_RESOURCE_GROUP%
echo    Container Name: %AZURE_CONTAINER_NAME%
echo    Location: %AZURE_LOCATION%
echo.

REM Step 1: Build Docker image
echo 🔨 Step 1: Building Docker image...
docker build -t %DOCKER_HUB_USERNAME%/%IMAGE_NAME%:latest .
if %errorlevel% neq 0 (
    echo ❌ Docker build failed!
    exit /b 1
)
echo ✅ Docker image built successfully!

REM Step 2: Push to Docker Hub
echo 📤 Step 2: Pushing to Docker Hub...
echo Please make sure you're logged in to Docker Hub (docker login)
docker push %DOCKER_HUB_USERNAME%/%IMAGE_NAME%:latest
if %errorlevel% neq 0 (
    echo ❌ Docker push failed!
    exit /b 1
)
echo ✅ Image pushed to Docker Hub successfully!

REM Step 3: Deploy to Azure Container Instances
echo ☁️  Step 3: Deploying to Azure Container Instances...
echo Please make sure you're logged in to Azure CLI (az login)

REM Create resource group if it doesn't exist
az group create --name %AZURE_RESOURCE_GROUP% --location "%AZURE_LOCATION%" --output table

REM Deploy container
az container create ^
  --resource-group %AZURE_RESOURCE_GROUP% ^
  --name %AZURE_CONTAINER_NAME% ^
  --image %DOCKER_HUB_USERNAME%/%IMAGE_NAME%:latest ^
  --cpu 1 ^
  --memory 1.5 ^
  --ip-address Public ^
  --ports 80 ^
  --environment-variables NODE_ENV=production ^
  --output table

if %errorlevel% neq 0 (
    echo ❌ Azure deployment failed!
    exit /b 1
)
echo ✅ Container deployed successfully!

REM Step 4: Get public IP
echo 🌐 Step 4: Getting public IP address...
for /f %%i in ('az container show --resource-group %AZURE_RESOURCE_GROUP% --name %AZURE_CONTAINER_NAME% --query ipAddress.ip --output tsv') do set PUBLIC_IP=%%i

echo.
echo 🎉 Deployment completed successfully!
echo 📱 Application URL: http://%PUBLIC_IP%
echo 🔑 Login Credentials: john@gmail.com / john@gmail.com
echo.
echo 📝 Next Steps:
echo 1. Wait 2-3 minutes for the container to fully start
echo 2. Open your browser and navigate to: http://%PUBLIC_IP%
echo 3. Login with the provided credentials
echo 4. Verify all 15 products are loaded correctly
echo.
echo 🛠️  Management Commands:
echo View logs: az container logs --resource-group %AZURE_RESOURCE_GROUP% --name %AZURE_CONTAINER_NAME%
echo Restart: az container restart --resource-group %AZURE_RESOURCE_GROUP% --name %AZURE_CONTAINER_NAME%
echo Delete: az container delete --resource-group %AZURE_RESOURCE_GROUP% --name %AZURE_CONTAINER_NAME% --yes
echo.
echo 🧹 To clean up all resources:
echo az group delete --name %AZURE_RESOURCE_GROUP% --yes --no-wait

pause