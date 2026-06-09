# Azure Deployment Guide for TradeNXT Web Application

## Prerequisites
- Azure CLI installed
- Docker installed
- Azure subscription with appropriate permissions

## Quick Deployment Steps

### Option 1: Using Azure CLI (Recommended)

1. **Login to Azure**
   ```bash
   az login
   ```

2. **Create Resource Group**
   ```bash
   az group create --name tradenxt-rg --location "East US"
   ```

3. **Create Azure Container Registry**
   ```bash
   az acr create --resource-group tradenxt-rg --name tradenxtregistry --sku Basic --admin-enabled true
   ```

4. **Get ACR credentials**
   ```bash
   az acr credential show --name tradenxtregistry --resource-group tradenxt-rg
   ```

5. **Build and push Docker image**
   ```bash
   # Login to ACR
   az acr login --name tradenxtregistry
   
   # Build and push
   docker build -t tradenxtregistry.azurecr.io/tradenxt-web:latest .
   docker push tradenxtregistry.azurecr.io/tradenxt-web:latest
   ```

6. **Deploy to Azure Container Instances**
   ```bash
   az container create \
     --resource-group tradenxt-rg \
     --name tradenxt-web-app \
     --image tradenxtregistry.azurecr.io/tradenxt-web:latest \
     --cpu 1 \
     --memory 1.5 \
     --registry-login-server tradenxtregistry.azurecr.io \
     --registry-username [ACR_USERNAME] \
     --registry-password [ACR_PASSWORD] \
     --ip-address Public \
     --ports 80
   ```

7. **Get the public IP**
   ```bash
   az container show --resource-group tradenxt-rg --name tradenxt-web-app --query ipAddress.ip --output tsv
   ```

### Option 2: Using PowerShell Script

Run the provided PowerShell script:
```powershell
.\azure-deploy.ps1 -ResourceGroupName "tradenxt-rg" -ContainerRegistryName "tradenxtregistry" -ContainerInstanceName "tradenxt-web-app"
```

### Option 3: Using GitHub Actions (Automated)

The repository includes a GitHub Actions workflow that automatically:
- Builds the Docker image
- Pushes to Azure Container Registry
- Deploys to Azure Container Instances

To use this:
1. Set up the following GitHub secrets:
   - `ACR_USERNAME`: Your ACR username
   - `ACR_PASSWORD`: Your ACR password
2. Push to the main branch to trigger deployment

## Application Details

- **Login Credentials**: john@gmail.com / john@gmail.com
- **Port**: 80
- **Products**: 15 products across 5 categories (Industrial, Electronics, Furniture, Tools, Safety)
- **CORS**: Configured for Azure domains

## Post-Deployment

1. Wait 2-3 minutes for the container to fully start
2. Access your application at the provided public IP
3. Test login functionality
4. Verify all 15 products are loaded correctly

## Troubleshooting

- If the container fails to start, check logs: `az container logs --resource-group tradenxt-rg --name tradenxt-web-app`
- If CORS issues occur, verify the domain is added to the CORS configuration in server.js
- For performance issues, consider upgrading to higher CPU/memory allocation

## Clean Up

To remove all resources:
```bash
az group delete --name tradenxt-rg --yes --no-wait
```