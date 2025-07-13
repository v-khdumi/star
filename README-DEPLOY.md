# Deployment Guide - Romanian Theater Application

## Prerequisites

1. **Azure CLI** - Install and login
2. **Azure Developer CLI (azd)** - Install azd
3. **Node.js 18+** - For local development
4. **PostgreSQL database** - Already exists in Resource Group "PostgreSQL"

## Azure Resources

- **Resource Group**: `PostgreSQL` (Sweden Central)
- **Database**: Existing PostgreSQL database
- **Web App**: Will be created during deployment

## Deployment Steps

### 1. Install Azure Developer CLI

```powershell
# Install Azure Developer CLI
winget install microsoft.azd
```

### 2. Login to Azure

```powershell
# Login to Azure
azd auth login
az login
```

### 3. Initialize Azure Developer Environment

```powershell
# Initialize azd environment
azd init --template .
```

### 4. Set Environment Variables

```powershell
# Set the environment name
azd env set AZURE_ENV_NAME "teatru-prod"

# Set the location
azd env set AZURE_LOCATION "swedencentral"

# Set the resource group
azd env set AZURE_RESOURCE_GROUP "PostgreSQL"

# Database connection string (replace with your actual values)
azd env set DATABASE_URL "postgres://username:password@hostname:5432/database_name"

# JWT Secret (generate a secure random string)
azd env set JWT_SECRET "your-super-secure-jwt-secret-here"

# Azure OpenAI Configuration (optional)
azd env set AZURE_OPENAI_ENDPOINT "https://your-openai-resource.openai.azure.com/"
azd env set AZURE_OPENAI_API_KEY "your-azure-openai-api-key"
azd env set AZURE_OPENAI_DEPLOYMENT_NAME "gpt-4o-mini"
```

### 5. Deploy to Azure

```powershell
# Deploy the application
azd deploy
```

### 6. Verify Deployment

After deployment, check:

- Web App URL (will be displayed after deployment)
- Health check endpoint: `https://your-app-name.azurewebsites.net/health`
- Admin panel: `https://your-app-name.azurewebsites.net/admin`

## Post-Deployment Configuration

### Database Migrations

The AI settings table should already be created. If not, run:

```powershell
# Connect to your database and run:
# CREATE TABLE ai_settings (id SERIAL PRIMARY KEY, enabled BOOLEAN DEFAULT true, ...);
```

### Admin User

The application will automatically create a default admin user on first startup.

## Environment Variables in Azure

The following environment variables are set automatically:

- `NODE_ENV=production`
- `PORT=8080`
- `DATABASE_URL` (from azd env)
- `JWT_SECRET` (from azd env)
- `AZURE_OPENAI_*` (from azd env)

## Troubleshooting

### Check Application Logs

```powershell
# Stream logs from Azure Web App
az webapp log tail --name <your-web-app-name> --resource-group PostgreSQL
```

### Check Health Endpoint

```powershell
# Test health endpoint
curl https://your-app-name.azurewebsites.net/health
```

### Common Issues

1. **Database Connection**: Ensure DATABASE_URL is correct
2. **Port Configuration**: Azure Web Apps expect port 8080
3. **Build Issues**: Check deployment logs in Azure Portal

## File Structure

```
├── azure.yaml                 # Azure Developer CLI configuration
├── infra/
│   ├── main.bicep             # Infrastructure as Code
│   └── main.parameters.json   # Parameters for Bicep
├── web.config                 # IIS configuration for Azure Web Apps
├── deploy.cmd                 # Deployment script
├── Dockerfile                 # Container configuration
└── .env.example              # Environment variables template
```

## Support

For issues, check:
- Azure Portal > Web App > Logs
- Azure Portal > Web App > Configuration
- Health endpoint: `/health`
