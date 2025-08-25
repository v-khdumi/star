// Log Analytics Workspace and Application Insights

metadata description = 'Creates Azure Monitor Log Analytics workspace and Application Insights'

@description('Location for all resources')
param location string = resourceGroup().location

@description('The name of the Log Analytics workspace')
param logAnalyticsName string

@description('The name of Application Insights')
param applicationInsightsName string

@description('Resource tags')
param tags object = {}

// Log Analytics Workspace
resource logAnalyticsWorkspace 'Microsoft.OperationalInsights/workspaces@2022-10-01' = {
  name: logAnalyticsName
  location: location
  tags: tags
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: 30
    features: {
      searchVersion: 1
      legacy: 0
      enableLogAccessUsingOnlyResourcePermissions: true
    }
  }
}

// Application Insights
resource applicationInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: applicationInsightsName
  location: location
  tags: tags
  kind: 'web'
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logAnalyticsWorkspace.id
    IngestionMode: 'LogAnalytics'
  }
}

// Outputs
output APPLICATION_INSIGHTS_NAME string = applicationInsights.name
output APPLICATION_INSIGHTS_CONNECTION_STRING string = applicationInsights.properties.ConnectionString
output APPLICATION_INSIGHTS_INSTRUMENTATION_KEY string = applicationInsights.properties.InstrumentationKey
output LOGANALYTICS_WORKSPACE_NAME string = logAnalyticsWorkspace.name
output LOGANALYTICS_WORKSPACE_ID string = logAnalyticsWorkspace.id
