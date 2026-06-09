#!/bin/bash

# TradeNXT Web Application - Azure Deployment Script
# This script deploys the application to Azure using Docker Hub as registry

set -e

echo "🚀 Starting TradeNXT Web Application Deployment to Azure..."

# Configuration
DOCKER_HUB_USERNAME="your-dockerhub-username"
IMAGE_NAME="tradenxt-web"
AZURE_RESOURCE_GROUP="tradenxt-rg"
AZURE_CONTAINER_NAME="tradenxt-web-app"
AZURE_LOCATION="East US"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}📋 Deployment Configuration:${NC}"
echo -e "   Docker Image: ${DOCKER_HUB_USERNAME}/${IMAGE_NAME}:latest"
echo -e "   Resource Group: ${AZURE_RESOURCE_GROUP}"
echo -e "   Container Name: ${AZURE_CONTAINER_NAME}"
echo -e "   Location: ${AZURE_LOCATION}"
echo ""

# Step 1: Build Docker image
echo -e "${YELLOW}🔨 Step 1: Building Docker image...${NC}"
docker build -t ${DOCKER_HUB_USERNAME}/${IMAGE_NAME}:latest .
echo -e "${GREEN}✅ Docker image built successfully!${NC}"

# Step 2: Push to Docker Hub
echo -e "${YELLOW}📤 Step 2: Pushing to Docker Hub...${NC}"
echo "Please make sure you're logged in to Docker Hub (docker login)"
docker push ${DOCKER_HUB_USERNAME}/${IMAGE_NAME}:latest
echo -e "${GREEN}✅ Image pushed to Docker Hub successfully!${NC}"

# Step 3: Deploy to Azure Container Instances
echo -e "${YELLOW}☁️  Step 3: Deploying to Azure Container Instances...${NC}"
echo "Please make sure you're logged in to Azure CLI (az login)"

# Create resource group if it doesn't exist
az group create --name ${AZURE_RESOURCE_GROUP} --location "${AZURE_LOCATION}" --output table

# Deploy container
az container create \
  --resource-group ${AZURE_RESOURCE_GROUP} \
  --name ${AZURE_CONTAINER_NAME} \
  --image ${DOCKER_HUB_USERNAME}/${IMAGE_NAME}:latest \
  --cpu 1 \
  --memory 1.5 \
  --ip-address Public \
  --ports 80 \
  --environment-variables NODE_ENV=production \
  --output table

echo -e "${GREEN}✅ Container deployed successfully!${NC}"

# Step 4: Get public IP
echo -e "${YELLOW}🌐 Step 4: Getting public IP address...${NC}"
PUBLIC_IP=$(az container show --resource-group ${AZURE_RESOURCE_GROUP} --name ${AZURE_CONTAINER_NAME} --query ipAddress.ip --output tsv)

echo ""
echo -e "${GREEN}🎉 Deployment completed successfully!${NC}"
echo -e "${GREEN}📱 Application URL: http://${PUBLIC_IP}${NC}"
echo -e "${GREEN}🔑 Login Credentials: john@gmail.com / john@gmail.com${NC}"
echo ""
echo -e "${YELLOW}📝 Next Steps:${NC}"
echo "1. Wait 2-3 minutes for the container to fully start"
echo "2. Open your browser and navigate to: http://${PUBLIC_IP}"
echo "3. Login with the provided credentials"
echo "4. Verify all 15 products are loaded correctly"
echo ""
echo -e "${YELLOW}🛠️  Management Commands:${NC}"
echo "View logs: az container logs --resource-group ${AZURE_RESOURCE_GROUP} --name ${AZURE_CONTAINER_NAME}"
echo "Restart: az container restart --resource-group ${AZURE_RESOURCE_GROUP} --name ${AZURE_CONTAINER_NAME}"
echo "Delete: az container delete --resource-group ${AZURE_RESOURCE_GROUP} --name ${AZURE_CONTAINER_NAME} --yes"
echo ""
echo -e "${RED}🧹 To clean up all resources:${NC}"
echo "az group delete --name ${AZURE_RESOURCE_GROUP} --yes --no-wait"