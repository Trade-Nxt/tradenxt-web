# TradeNxt Web - Azure Deployment Guide

## 📋 Prerequisites

- Azure account with active subscription
- Azure CLI installed
- Node.js 20+ installed locally
- Backend API deployed and running

## 🚀 Deployment Options

### Option 1: Azure Static Web Apps (Recommended)

**Best for:** React/Vite SPAs, automatic CI/CD, free SSL, global CDN

**Cost:** Free tier available, Standard ~₹700/month

#### Steps:

```bash
# Login to Azure
az login

# Create resource group (if not exists)
az group create --name tradenxt-rg --location eastus

# Create Static Web App
az staticwebapp create \
  --name tradenxt-web \
  --resource-group tradenxt-rg \
  --location eastus2 \
  --source https://github.com/YOUR_USERNAME/tradenxt \
  --branch main \
  --app-location "/tradenxt-web" \
  --output-location "dist" \
  --login-with-github

# Get deployment token
az staticwebapp secrets list \
  --name tradenxt-web \
  --resource-group tradenxt-rg \
  --query "properties.apiKey" -o tsv
```

Add to GitHub Secrets:
- `AZURE_STATIC_WEB_APPS_API_TOKEN` - Deployment token
- `VITE_API_URL` - Backend API URL

### Option 2: Azure App Service (Container)

**Best for:** More control, custom configurations

**Cost:** B1 ~₹1,200/month

```bash
# Create App Service Plan
az appservice plan create \
  --name tradenxt-web-plan \
  --resource-group tradenxt-rg \
  --sku B1 \
  --is-linux

# Create Web App
az webapp create \
  --resource-group tradenxt-rg \
  --plan tradenxt-web-plan \
  --name tradenxt-web \
  --deployment-container-image-name nginx:alpine

# Build and deploy Docker image
docker build -t tradenxt-web .
az acr create --name tradenxtregistry --resource-group tradenxt-rg --sku Basic
az acr login --name tradenxtregistry
docker tag tradenxt-web tradenxtregistry.azurecr.io/tradenxt-web:latest
docker push tradenxtregistry.azurecr.io/tradenxt-web:latest

# Update web app
az webapp config container set \
  --name tradenxt-web \
  --resource-group tradenxt-rg \
  --docker-custom-image-name tradenxtregistry.azurecr.io/tradenxt-web:latest
```

### Option 3: Azure Blob Storage + CDN

**Best for:** Lowest cost, static hosting

**Cost:** ~₹100/month

```bash
# Create storage account
az storage account create \
  --name tradenxtstorage \
  --resource-group tradenxt-rg \
  --location eastus \
  --sku Standard_LRS

# Enable static website
az storage blob service-properties update \
  --account-name tradenxtstorage \
  --static-website \
  --index-document index.html \
  --404-document index.html

# Build and upload
npm run build
az storage blob upload-batch \
  --account-name tradenxtstorage \
  --source ./dist \
  --destination '$web'

# Get website URL
az storage account show \
  --name tradenxtstorage \
  --resource-group tradenxt-rg \
  --query "primaryEndpoints.web" -o tsv
```

## 🔧 Configuration

### Environment Variables

Create `.env.production`:

```env
VITE_API_URL=https://tradenxt-api.azurewebsites.net/api/v1
VITE_APP_NAME=TradeNxt
VITE_APP_VERSION=1.0.0
```

### Build for Production

```bash
npm run build
```

Output: `dist/` folder

## 🔒 Security

### Enable HTTPS

```bash
az staticwebapp update \
  --name tradenxt-web \
  --resource-group tradenxt-rg \
  --https-only true
```

### Custom Domain

```bash
# Add custom domain
az staticwebapp hostname set \
  --name tradenxt-web \
  --resource-group tradenxt-rg \
  --hostname www.yourdomain.com

# SSL is automatic with Static Web Apps
```

## 📊 Monitoring

### Enable Application Insights

```bash
az monitor app-insights component create \
  --app tradenxt-web-insights \
  --location eastus \
  --resource-group tradenxt-rg \
  --application-type web
```

## 🧪 Testing

```bash
# Get app URL
APP_URL=$(az staticwebapp show \
  --name tradenxt-web \
  --resource-group tradenxt-rg \
  --query "defaultHostname" -o tsv)

# Test
curl https://$APP_URL
```

## 💰 Cost Comparison

| Option | Monthly Cost (INR) | Features |
|--------|-------------------|----------|
| Static Web Apps (Free) | ₹0 | 100GB bandwidth, SSL, CDN |
| Static Web Apps (Standard) | ₹700 | Unlimited bandwidth, custom domains |
| App Service (B1) | ₹1,200 | Full control, custom configs |
| Blob Storage + CDN | ₹100 | Cheapest, manual setup |

**Recommended:** Azure Static Web Apps (Free tier for development, Standard for production)

## 🗑️ Cleanup

```bash
az staticwebapp delete --name tradenxt-web --resource-group tradenxt-rg
```

## 📚 Resources

- [Azure Static Web Apps Docs](https://docs.microsoft.com/azure/static-web-apps/)
- [Vite Production Build](https://vitejs.dev/guide/build.html)
