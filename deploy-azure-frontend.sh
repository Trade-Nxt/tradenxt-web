#!/bin/bash

# TradeNXT Web - Azure Static Web Apps Deployment Script

set -e

# Configuration
RESOURCE_GROUP="tradenxt-rg"
STATIC_WEB_APP_NAME="tradenxt-web-$(date +%s)"
LOCATION="eastus2"
SKU="Free"  # Free tier for development

echo "🚀 Starting TradeNXT Web (Frontend) Azure Deployment..."

# Check if Azure CLI is installed
if ! command -v az &> /dev/null; then
    echo "❌ Azure CLI is not installed. Please install it first."
    exit 1
fi

# Login to Azure
echo "🔐 Logging into Azure..."
az login

# Create Resource Group (if not exists)
echo "📦 Creating/Using resource group: $RESOURCE_GROUP"
az group create --name $RESOURCE_GROUP --location $LOCATION --output none || true

# Create Static Web App
echo "🌐 Creating Static Web App: $STATIC_WEB_APP_NAME"
az staticwebapp create \
  --name $STATIC_WEB_APP_NAME \
  --resource-group $RESOURCE_GROUP \
  --location $LOCATION \
  --sku $SKU

# Get deployment token
echo "🔑 Getting deployment token..."
DEPLOYMENT_TOKEN=$(az staticwebapp secrets list \
  --name $STATIC_WEB_APP_NAME \
  --resource-group $RESOURCE_GROUP \
  --query properties.apiKey -o tsv)

# Build the application
echo "🔨 Building application..."
npm install
npm run build

# Deploy using SWA CLI
echo "📦 Deploying to Static Web App..."
npx @azure/static-web-apps-cli deploy \
  --deployment-token $DEPLOYMENT_TOKEN \
  --app-location "." \
  --output-location "dist"

# Get app URL
APP_URL=$(az staticwebapp show \
  --name $STATIC_WEB_APP_NAME \
  --resource-group $RESOURCE_GROUP \
  --query defaultHostname -o tsv)

echo ""
echo "✅ Frontend deployment completed successfully!"
echo ""
echo "📋 Deployment Summary:"
echo "   Resource Group: $RESOURCE_GROUP"
echo "   Static Web App: $STATIC_WEB_APP_NAME"
echo "   App URL: https://$APP_URL"
echo ""
echo "⚠️ Next Steps:"
echo "1. Update your backend CORS_ORIGIN to: https://$APP_URL"
echo "2. Update frontend API URL in environment variables"
echo ""
echo "🎉 Frontend is live!"