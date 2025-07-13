# 🚀 STAR Theatre Application - GitHub Actions Deployment Checklist

## ✅ Realizat (Completed)

- [x] **Repository GitHub configurat**: https://github.com/v-khdumi/star
- [x] **Codul publicat** cu toate fișierele necesare
- [x] **GitHub Actions workflow-uri** configurate:
  - `azure-static-web-apps.yml` (pentru azd deployment)
  - `azure-webapps-node.yml` (pentru Web App deployment)
- [x] **Documentație completă** creată:
  - README.md
  - GITHUB_ACTIONS_SETUP.md
  - AZURE_DEPLOYMENT_GUIDE.md
  - .env.example actualizat
- [x] **Configurații Azure** pregătite:
  - web.config pentru IIS
  - azure.yaml pentru azd
  - Bicep files pentru infrastructure

## 🔧 Următorii Pași (Next Steps)

### 1. Configurarea Secretelor GitHub (URGENT)
Accesează: https://github.com/v-khdumi/star/settings/secrets/actions

#### Repository Secrets de adăugat:
```
AZURE_CLIENT_ID=<your-azure-client-id>
AZURE_CLIENT_SECRET=<your-azure-client-secret>
AZURE_TENANT_ID=<your-azure-tenant-id>
AZURE_SUBSCRIPTION_ID=<your-azure-subscription-id>
AZURE_CREDENTIALS=<json-cu-toate-credentialele>
AZURE_WEBAPP_PUBLISH_PROFILE=<publish-profile-content>
```

#### Repository Variables de adăugat:
```
AZURE_ENV_NAME=prod
AZURE_LOCATION=West Europe
AZURE_SUBSCRIPTION_ID=<your-azure-subscription-id>
```

### 2. Configurarea Azure Resources

#### Opțiunea A: Folosind Azure Developer CLI (azd) - RECOMANDAT
```bash
# Instalează azd
# https://learn.microsoft.com/en-us/azure/developer/azure-developer-cli/install-azd

# Login și deploy
azd auth login
azd up
```

#### Opțiunea B: Configurare manuală Azure Web App
```bash
# Creează resource group
az group create --name star-app-rg --location "West Europe"

# Creează App Service Plan
az appservice plan create --name star-app-plan --resource-group star-app-rg --sku B1 --is-linux

# Creează Web App
az webapp create --resource-group star-app-rg --plan star-app-plan --name star-theatre-app --runtime "NODE|18-lts"

# Configurează deployment din GitHub
az webapp deployment github-actions add --resource-group star-app-rg --name star-theatre-app --repo https://github.com/v-khdumi/star --branch main --login-with-github
```

### 3. Configurarea Bazei de Date

#### Creează PostgreSQL în Azure:
```bash
# Creează PostgreSQL server
az postgres server create --name star-db-server --resource-group star-app-rg --location "West Europe" --admin-user staradmin --admin-password "YourSecurePassword123!" --sku-name GP_Gen5_2 --version 13

# Creează database
az postgres db create --resource-group star-app-rg --server-name star-db-server --name stardb

# Configurează firewall
az postgres server firewall-rule create --resource-group star-app-rg --server star-db-server --name AllowAzureServices --start-ip-address 0.0.0.0 --end-ip-address 0.0.0.0
```

### 4. Configurarea Environment Variables în Azure
În Azure Portal → Web App → Configuration → Application Settings:
```
DATABASE_URL=postgresql://staradmin:YourSecurePassword123!@star-db-server.postgres.database.azure.com:5432/stardb?sslmode=require
JWT_SECRET=your-super-secret-jwt-key-here-minimum-32-characters
NODE_ENV=production
PORT=8080
CORS_ORIGIN=https://star-theatre-app.azurewebsites.net
```

### 5. Testarea Deployment

#### După configurarea secretelor:
1. **Fă un push la GitHub** - workflow-ul va rula automat
2. **Verifică GitHub Actions** - https://github.com/v-khdumi/star/actions
3. **Monitorizează deployment** - urmărește logurile în Actions
4. **Testează aplicația** - accesează URL-ul Azure Web App

#### Verificare finală:
```bash
# Verifică aplicația
curl https://star-theatre-app.azurewebsites.net

# Testează API
curl https://star-theatre-app.azurewebsites.net/api/statistics
```

## 🛠️ Troubleshooting

### Probleme comune:

1. **Workflow fails cu "secret not found"**
   - Verifică că ai adăugat toate secretele în GitHub

2. **Build fails în Azure**
   - Verifică că `package.json` are toate dependencies
   - Verifică Node.js version în Azure Web App

3. **Database connection failed**
   - Verifică connection string
   - Verifică firewall rules pentru PostgreSQL

4. **Static files not served**
   - Verifică că build folder este inclus
   - Verifică web.config configuration

### Comenzi utile pentru debugging:
```bash
# Verifică logs Azure Web App
az webapp log tail --name star-theatre-app --resource-group star-app-rg

# Restart aplicația
az webapp restart --name star-theatre-app --resource-group star-app-rg

# Verifică configuration
az webapp config appsettings list --name star-theatre-app --resource-group star-app-rg
```

## 📋 Resurse Utile

- **GitHub Repository**: https://github.com/v-khdumi/star
- **Azure Portal**: https://portal.azure.com
- **GitHub Actions**: https://github.com/v-khdumi/star/actions
- **Azure CLI Documentation**: https://docs.microsoft.com/en-us/cli/azure/
- **Azure Developer CLI**: https://learn.microsoft.com/en-us/azure/developer/azure-developer-cli/

## 🎯 Rezultat Final Așteptat

După completarea acestor pași, vei avea:
- ✅ Aplicația STAR deployată automat în Azure
- ✅ CI/CD pipeline funcțional cu GitHub Actions
- ✅ Deployment automat la fiecare push pe branch main
- ✅ Monitoring și logging configurat
- ✅ Database PostgreSQL în Azure
- ✅ SSL/HTTPS activat automat

---

**Primul pas urgent:** Configurează secretele GitHub din secțiunea 1 pentru a activa deployment-ul automat!
