# GitHub Actions Setup pentru Azure Deployment

## Pas 1: Configurarea Secretelor în GitHub

Pentru ca GitHub Actions să funcționeze corect, trebuie să configurezi următoarele secrete în repository-ul tău GitHub:

### 1. Accesează GitHub Repository Settings
- Mergi la repository-ul tău: https://github.com/v-khdumi/star
- Click pe **Settings** (tab-ul din dreapta)
- În sidebar-ul din stânga, click pe **Secrets and variables** → **Actions**

### 2. Adaugă următoarele Repository Secrets:

#### Pentru Azure Authentication:
```
Name: AZURE_CLIENT_ID
Value: <your-azure-client-id>

Name: AZURE_CLIENT_SECRET  
Value: <your-azure-client-secret>

Name: AZURE_TENANT_ID
Value: <your-azure-tenant-id>

Name: AZURE_SUBSCRIPTION_ID
Value: <your-azure-subscription-id>

Name: AZURE_CREDENTIALS
Value: {
  "clientId": "<your-azure-client-id>",
  "clientSecret": "<your-azure-client-secret>",
  "subscriptionId": "<your-azure-subscription-id>",
  "tenantId": "<your-azure-tenant-id>"
}
```

#### Pentru Azure Web App Deployment:
```
Name: AZURE_WEBAPP_PUBLISH_PROFILE
Value: <content-of-publish-profile-file>
```

### 3. Configurează Repository Variables:
În aceeași secțiune, dar sub **Variables** tab:

```
Name: AZURE_ENV_NAME
Value: prod (sau numele environmentului tău)

Name: AZURE_LOCATION
Value: West Europe (sau regiunea ta preferată)

Name: AZURE_SUBSCRIPTION_ID
Value: <your-azure-subscription-id>
```

## Pas 2: Obținerea Credențialelor Azure

### Metoda 1: Folosind Azure CLI

```bash
# Login în Azure
az login

# Creează un Service Principal
az ad sp create-for-rbac --name "github-actions-star" --role contributor --scopes /subscriptions/<subscription-id> --sdk-auth

# Output-ul va conține valorile pentru AZURE_CREDENTIALS
```

### Metoda 2: Obținerea Publish Profile pentru Web App

```bash
# Downloadează publish profile pentru Web App
az webapp deployment list-publishing-profiles --name <your-webapp-name> --resource-group <your-resource-group>
```

## Pas 3: Configurarea Azure Web App

Asigură-te că ai:
1. Un Azure Web App creat
2. Node.js runtime configurat
3. Numele aplicației actualizat în workflow-ul GitHub Actions

## Pas 4: Testarea Deployment-ului

După configurarea secretelor:
1. Fă un commit în branch-ul `main`
2. Verifică în **Actions** tab din GitHub repository
3. Monitorizează logurile deployment-ului

## Workflow-uri Disponibile

Repository-ul conține două workflow-uri:

### 1. `azure-static-web-apps.yml` - Pentru Azure Static Web Apps + azd
- Folosește Azure Developer CLI (azd)
- Ideal pentru aplicații full-stack cu infrastructure as code
- Configurează automat resursele Azure

### 2. `azure-webapps-node.yml` - Pentru Azure Web App tradițional
- Deployment direct în Azure Web App
- Folosește publish profile
- Mai simplu pentru aplicații existente

## Troubleshooting

### Erori comune:
1. **Secret not found**: Verifică numele secretelor în GitHub
2. **Authentication failed**: Verifică că Service Principal are permisiunile necesare
3. **Build failed**: Verifică că toate dependencies sunt în package.json

### Loguri utile:
- GitHub Actions logs în repository → Actions tab
- Azure Web App logs în Azure Portal
- Azure CLI: `az webapp log tail`

## Actualizări Viitoare

Pentru a actualiza aplicația:
1. Fă modificări în codul local
2. Commit și push la GitHub
3. GitHub Actions va rula automat deployment-ul

## Medii Multiple

Pentru configurarea mai multor medii (staging, production):
1. Creează branch-uri separate
2. Configurează secrets separate pentru fiecare mediu
3. Actualizează workflow-urile pentru branch-uri specifice
