// PostgreSQL Flexible Server

metadata description = 'Creates Azure Database for PostgreSQL Flexible Server'

@description('Location for all resources')
param location string = resourceGroup().location

@description('The name of the PostgreSQL server')
param name string

@description('The administrator login for the PostgreSQL server')
param administratorLogin string = 'star_admin'

@description('The administrator password for the PostgreSQL server')
@secure()
param administratorPassword string = newGuid()

@description('PostgreSQL version')
param version string = '15'

@description('The SKU name for the PostgreSQL server')
param skuName string = 'Standard_B2s'

@description('The tier for the PostgreSQL server')
param tier string = 'Burstable'

@description('Storage size in GB')
param storageSizeGB int = 128

@description('Allow Azure services to access the server')
param allowAzureIps bool = true

@description('Allow all IPs to access the server')
param allowAllIps bool = false

@description('Resource tags')
param tags object = {}

// PostgreSQL Flexible Server
resource postgresqlServer 'Microsoft.DBforPostgreSQL/flexibleServers@2024-08-01' = {
  name: name
  location: location
  tags: tags
  sku: {
    name: skuName
    tier: tier
  }
  properties: {
    administratorLogin: administratorLogin
    administratorLoginPassword: administratorPassword
    version: version
    storage: {
      storageSizeGB: storageSizeGB
      autoGrow: 'Enabled'
      type: 'Premium_LRS'
    }
    backup: {
      backupRetentionDays: 7
      geoRedundantBackup: 'Disabled'
    }
    network: {
      publicNetworkAccess: allowAllIps ? 'Enabled' : (allowAzureIps ? 'Enabled' : 'Disabled')
    }
    highAvailability: {
      mode: 'Disabled'
    }
    maintenanceWindow: {
      customWindow: 'Disabled'
    }
  }
}

// Default database
resource postgresqlDatabase 'Microsoft.DBforPostgreSQL/flexibleServers/databases@2024-08-01' = {
  parent: postgresqlServer
  name: 'star_db'
  properties: {
    charset: 'utf8'
    collation: 'en_US.utf8'
  }
}

// Allow Azure services firewall rule
resource allowAzureServicesFirewallRule 'Microsoft.DBforPostgreSQL/flexibleServers/firewallRules@2024-08-01' = if (allowAzureIps) {
  parent: postgresqlServer
  name: 'AllowAzureServices'
  properties: {
    startIpAddress: '0.0.0.0'
    endIpAddress: '0.0.0.0'
  }
}

// Allow all IPs firewall rule (for development only)
resource allowAllIpsFirewallRule 'Microsoft.DBforPostgreSQL/flexibleServers/firewallRules@2024-08-01' = if (allowAllIps) {
  parent: postgresqlServer
  name: 'AllowAllIps'
  properties: {
    startIpAddress: '0.0.0.0'
    endIpAddress: '255.255.255.255'
  }
}

// Outputs
output POSTGRES_SERVER_NAME string = postgresqlServer.name
output POSTGRES_FQDN string = postgresqlServer.properties.fullyQualifiedDomainName
output POSTGRES_ADMIN_USERNAME string = administratorLogin
@secure()
output POSTGRES_ADMIN_PASSWORD string = administratorPassword
output POSTGRES_DATABASE_NAME string = postgresqlDatabase.name
@secure()
output POSTGRES_CONNECTION_STRING string = 'postgresql://${administratorLogin}:${administratorPassword}@${postgresqlServer.properties.fullyQualifiedDomainName}:5432/${postgresqlDatabase.name}?sslmode=require'
