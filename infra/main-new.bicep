// Main Bicep template for STAR Application
// Uses existing Azure resources and adds monitoring, Key Vault, and configuration

targetScope = 'resourceGroup'

@minLength(1)
@maxLength(64)
@description('Name of the environment that can be used as part of naming resource convention')
param environmentName string

@minLength(1)
@description('Primary location for all resources')
param location string

@description('JWT Secret for authentication')
@secure()
param jwtSecret string = newGuid()

@description('Session Secret for sessions')
@secure()
param sessionSecret string = newGuid()

// Generate unique suffix based on resource group id
var resourceToken = toLower(uniqueString(subscription().id, environmentName, location))
var prefix = '${environmentName}-${resourceToken}'

// Common tags applied to all resources
var tags = {
  'azd-env-name': environmentName
  appName: 'star-app'
  environment: 'production'
}

// Load modules for new resources
module monitoring 'core/monitor/loganalytics.bicep' = {
  name: 'monitoring'
  params: {
    location: location
    tags: tags
    logAnalyticsName: '${prefix}-loganalytics'
    applicationInsightsName: '${prefix}-appinsights'
  }
}

module keyVault 'core/security/keyvault.bicep' = {
  name: 'keyvault'
  params: {
    location: location
    tags: tags
    name: '${take(replace(prefix, '-', ''), 17)}-kv'
    principalId: '' // Will be granted access via separate access policy
  }
}

// Update existing App Service (wa-teatru-star) with new configuration
module appService 'core/host/existing-appservice.bicep' = {
  name: 'appservice-update'
  params: {
    name: 'wa-teatru-star'
    tags: tags
    appSettings: {
      NODE_ENV: 'production'
      PORT: '8080'
      WEBSITE_NODE_DEFAULT_VERSION: '18-lts'
      SCM_DO_BUILD_DURING_DEPLOYMENT: 'true'
      ENABLE_ORYX_BUILD: 'true'
      APPINSIGHTS_INSTRUMENTATIONKEY: monitoring.outputs.APPLICATION_INSIGHTS_INSTRUMENTATION_KEY
      APPLICATIONINSIGHTS_CONNECTION_STRING: monitoring.outputs.APPLICATION_INSIGHTS_CONNECTION_STRING
      DATABASE_URL: '@Microsoft.KeyVault(VaultName=${keyVault.outputs.KEYVAULT_NAME};SecretName=DATABASE-URL)'
      DB_HOST: '@Microsoft.KeyVault(VaultName=${keyVault.outputs.KEYVAULT_NAME};SecretName=DB-HOST)'
      DB_USER: '@Microsoft.KeyVault(VaultName=${keyVault.outputs.KEYVAULT_NAME};SecretName=DB-USER)'
      DB_PASS: '@Microsoft.KeyVault(VaultName=${keyVault.outputs.KEYVAULT_NAME};SecretName=DB-PASS)'
      DB_NAME: '@Microsoft.KeyVault(VaultName=${keyVault.outputs.KEYVAULT_NAME};SecretName=DB-NAME)'
      DB_PORT: '@Microsoft.KeyVault(VaultName=${keyVault.outputs.KEYVAULT_NAME};SecretName=DB-PORT)'
      JWT_SECRET: '@Microsoft.KeyVault(VaultName=${keyVault.outputs.KEYVAULT_NAME};SecretName=JWT-SECRET)'
      SESSION_SECRET: '@Microsoft.KeyVault(VaultName=${keyVault.outputs.KEYVAULT_NAME};SecretName=SESSION-SECRET)'
    }
  }
}

// Grant Key Vault access to App Service managed identity
module keyVaultAccess 'core/security/keyvault-access.bicep' = {
  name: 'keyvault-access'
  params: {
    keyVaultName: keyVault.outputs.KEYVAULT_NAME
    principalId: appService.outputs.SERVICE_WEB_IDENTITY_PRINCIPAL_ID
  }
}

// Add secrets to Key Vault using existing database configuration
module keyVaultSecrets 'core/security/keyvault-secrets.bicep' = {
  name: 'keyvault-secrets'
  params: {
    keyVaultName: keyVault.outputs.KEYVAULT_NAME
    secrets: [
      {
        name: 'DATABASE-URL'
        value: 'postgresql://aadmin:Parolamea123%40@kha.postgres.database.azure.com:5432/performing_arts?sslmode=require'
      }
      {
        name: 'DB-HOST'
        value: 'kha.postgres.database.azure.com'
      }
      {
        name: 'DB-USER'
        value: 'aadmin'
      }
      {
        name: 'DB-PASS'
        value: 'Parolamea123@'
      }
      {
        name: 'DB-NAME'
        value: 'performing_arts'
      }
      {
        name: 'DB-PORT'
        value: '5432'
      }
      {
        name: 'JWT-SECRET'
        value: jwtSecret
      }
      {
        name: 'SESSION-SECRET'
        value: sessionSecret
      }
    ]
  }
}

// Outputs
output AZURE_LOCATION string = location
output AZURE_TENANT_ID string = tenant().tenantId
output SERVICE_WEB_NAME string = appService.outputs.SERVICE_WEB_NAME
output SERVICE_WEB_URI string = appService.outputs.SERVICE_WEB_URI
output POSTGRES_CONNECTION_STRING string = '@Microsoft.KeyVault(VaultName=${keyVault.outputs.KEYVAULT_NAME};SecretName=DATABASE-URL)'
