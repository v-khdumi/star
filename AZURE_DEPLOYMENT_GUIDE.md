# Azure Deployment Configuration

## Configurarea Azure Web App

### 1. Configurarea Runtime
- **Runtime Stack**: Node.js
- **Version**: 18 LTS
- **Startup Command**: `node server/index.js`

### 2. Application Settings (Environment Variables)
În Azure Portal → Your Web App → Settings → Configuration → Application Settings:

```
DATABASE_URL = postgresql://username:password@server.postgres.database.azure.com:5432/database_name?sslmode=require
JWT_SECRET = your-super-secret-jwt-key-here-minimum-32-characters
NODE_ENV = production
PORT = 8080
CORS_ORIGIN = https://your-webapp-name.azurewebsites.net
DEFAULT_ADMIN_EMAIL = admin@teatru.com
DEFAULT_ADMIN_PASSWORD = secure-admin-password
DEFAULT_ADMIN_FIRST_NAME = Admin
DEFAULT_ADMIN_LAST_NAME = User
AZURE_OPENAI_ENDPOINT = https://your-openai-resource.openai.azure.com/
AZURE_OPENAI_API_KEY = your-azure-openai-api-key
AZURE_OPENAI_DEPLOYMENT_NAME = gpt-4o-mini
MAX_FILE_SIZE = 5242880
ALLOWED_FILE_TYPES = image/jpeg,image/png,image/gif,image/webp
BCRYPT_ROUNDS = 12
SESSION_SECRET = your_session_secret_here
LOG_LEVEL = info
WEBSITE_NODE_DEFAULT_VERSION = 18-lts
```

### 3. Configurarea Bazei de Date Azure PostgreSQL

```bash
# Creează un PostgreSQL server
az postgres server create \
  --name your-postgres-server \
  --resource-group your-resource-group \
  --location "West Europe" \
  --admin-user your-admin-user \
  --admin-password your-admin-password \
  --sku-name GP_Gen5_2 \
  --version 13

# Creează database
az postgres db create \
  --resource-group your-resource-group \
  --server-name your-postgres-server \
  --name your-database-name

# Configurează firewall pentru Azure services
az postgres server firewall-rule create \
  --resource-group your-resource-group \
  --server your-postgres-server \
  --name AllowAzureServices \
  --start-ip-address 0.0.0.0 \
  --end-ip-address 0.0.0.0
```

### 4. Configurarea SSL/TLS
- **HTTPS Only**: Enabled
- **TLS Version**: 1.2 minimum
- **Client Certificate Mode**: Ignore

### 5. Monitoring și Logging
- **Application Insights**: Enabled
- **Log Stream**: Enabled pentru debugging
- **Diagnostic Settings**: Configurate pentru loguri

## Comenzi Azure CLI pentru Deployment

### Setup inițial:
```bash
# Login
az login

# Creează resource group
az group create --name your-resource-group --location "West Europe"

# Creează service plan
az appservice plan create \
  --name your-app-service-plan \
  --resource-group your-resource-group \
  --sku B1 \
  --is-linux

# Creează web app
az webapp create \
  --resource-group your-resource-group \
  --plan your-app-service-plan \
  --name your-webapp-name \
  --runtime "NODE|18-lts" \
  --deployment-local-git
```

### Deployment:
```bash
# Configurează deployment source
az webapp deployment source config \
  --name your-webapp-name \
  --resource-group your-resource-group \
  --repo-url https://github.com/v-khdumi/star \
  --branch main \
  --manual-integration

# Sau folosește GitHub Actions (preferat)
az webapp deployment github-actions add \
  --resource-group your-resource-group \
  --name your-webapp-name \
  --repo https://github.com/v-khdumi/star \
  --branch main \
  --login-with-github
```

## Troubleshooting

### Probleme comune:

1. **Build fails**: Verifică că `package.json` conține toate dependencies
2. **Database connection**: Verifică connection string și firewall rules
3. **Static files**: Verifică că `build` folder este inclus în deployment
4. **Environment variables**: Verifică configurarea în Azure Portal

### Verificare deployment:
```bash
# Verifică logs
az webapp log tail --name your-webapp-name --resource-group your-resource-group

# Verifică configurația
az webapp config appsettings list --name your-webapp-name --resource-group your-resource-group

# Restart webapp
az webapp restart --name your-webapp-name --resource-group your-resource-group
```

## Optimizări pentru Producție

### 1. Build optimizat:
```json
{
  "scripts": {
    "build": "cross-env CI=false NODE_OPTIONS='--max-old-space-size=2048' react-scripts build",
    "start": "node server/index.js"
  }
}
```

### 2. Compresie și caching:
- Gzip compression: Enabled în Azure
- Static files caching: 30 days
- CDN: Opțional pentru performanță

### 3. Security headers:
```xml
<!-- în web.config -->
<httpProtocol>
  <customHeaders>
    <add name="X-Content-Type-Options" value="nosniff" />
    <add name="X-Frame-Options" value="DENY" />
    <add name="X-XSS-Protection" value="1; mode=block" />
    <add name="Strict-Transport-Security" value="max-age=31536000; includeSubDomains" />
  </customHeaders>
</httpProtocol>
```

## Monitoring și Maintenance

### Application Insights:
- Performance monitoring
- Error tracking
- Custom metrics

### Backup și Recovery:
- Database backups: Automated în Azure PostgreSQL
- Code backups: GitHub repository
- Configuration backups: Azure CLI export

### Scaling:
- Vertical scaling: Upgrade service plan
- Horizontal scaling: Multiple instances (cu load balancer)

## Costuri Estimate

### Resurse necesare:
- **Azure Web App**: Basic B1 (€45/lună)
- **PostgreSQL**: Basic (€25/lună)
- **Application Insights**: Pay-as-you-go
- **Storage**: Minim pentru logs și cache

### Optimizări costuri:
- Folosește Dev/Test pricing pentru non-production
- Monitorizează usage cu Azure Cost Management
- Configurează alerts pentru costuri
