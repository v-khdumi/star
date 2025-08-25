// Existing App Service Configuration Update

metadata description = 'Updates configuration for an existing Azure App Service'

@description('The name of the existing App Service')
param name string

@description('App settings for the App Service')
param appSettings object = {}

// Reference to existing App Service
resource existingAppService 'Microsoft.Web/sites@2024-04-01' existing = {
  name: name
}

// Update the App Service configuration
resource appServiceConfig 'Microsoft.Web/sites/config@2024-04-01' = {
  parent: existingAppService
  name: 'appsettings'
  properties: appSettings
}

// Update site configuration
resource siteConfig 'Microsoft.Web/sites/config@2024-04-01' = {
  parent: existingAppService
  name: 'web'
  properties: {
    linuxFxVersion: 'NODE|18-lts'
    alwaysOn: true
    ftpsState: 'Disabled'
    minTlsVersion: '1.2'
    scmMinTlsVersion: '1.2'
    use32BitWorkerProcess: false
    webSocketsEnabled: false
    managedPipelineMode: 'Integrated'
    defaultDocuments: [
      'app.js'
      'index.html'
    ]
  }
}

// Outputs
output SERVICE_WEB_NAME string = existingAppService.name
output SERVICE_WEB_URI string = 'https://${existingAppService.properties.defaultHostName}'
output SERVICE_WEB_IDENTITY_PRINCIPAL_ID string = existingAppService.identity.principalId
