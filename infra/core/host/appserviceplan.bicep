// App Service Plan

metadata description = 'Creates an Azure App Service Plan'

@description('Location for all resources')
param location string = resourceGroup().location

@description('The name of the App Service Plan')
param name string

@description('The pricing tier for the App Service Plan')
param sku object = {
  name: 'B1'
  tier: 'Basic'
}

@description('The kind of App Service Plan')
param kind string = 'linux'

@description('True if the App Service Plan is Linux')
param reserved bool = true

@description('Resource tags')
param tags object = {}

// App Service Plan
resource appServicePlan 'Microsoft.Web/serverfarms@2024-04-01' = {
  name: name
  location: location
  tags: tags
  kind: kind
  properties: {
    reserved: reserved
  }
  sku: sku
}

// Outputs
output APPSERVICE_PLAN_ID string = appServicePlan.id
output APPSERVICE_PLAN_NAME string = appServicePlan.name
