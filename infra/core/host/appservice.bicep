// App Service

metadata description = 'Creates an Azure App Service (Web App)'

@description('Location for all resources')
param location string = resourceGroup().location

@description('The name of the App Service')
param name string

@description('The resource ID of the App Service Plan')
param appServicePlanId string

@description('App settings for the App Service')
param appSettings object = {}

@description('Enable managed identity')
param managedIdentity bool = true

@description('Resource tags')
param tags object = {}

// App Service
resource appService 'Microsoft.Web/sites@2024-04-01' = {
  name: name
  location: location
  tags: tags
  identity: managedIdentity ? {
    type: 'SystemAssigned'
  } : null
  properties: {
    serverFarmId: appServicePlanId
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'NODE|18-lts'
      alwaysOn: true
      ftpsState: 'Disabled'
      minTlsVersion: '1.2'
      scmMinTlsVersion: '1.2'
      use32BitWorkerProcess: false
      webSocketsEnabled: false
      managedPipelineMode: 'Integrated'
      appSettings: [for setting in items(appSettings): {
        name: setting.key
        value: setting.value
      }]
    }
  }
}

// Outputs
output SERVICE_WEB_NAME string = appService.name
output SERVICE_WEB_URI string = 'https://${appService.properties.defaultHostName}'
output SERVICE_WEB_IDENTITY_PRINCIPAL_ID string = managedIdentity ? appService.identity.principalId : ''
