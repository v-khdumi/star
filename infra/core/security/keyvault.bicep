// Azure Key Vault

metadata description = 'Creates an Azure Key Vault'

@description('Location for all resources')
param location string = resourceGroup().location

@description('The name of the Key Vault')
param name string

@description('The principal ID to grant access to')
param principalId string = ''

@description('Resource tags')
param tags object = {}

@description('Specifies whether the vault will accept traffic from public internet')
param publicNetworkAccess string = 'Enabled'

// Key Vault
resource keyVault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: name
  location: location
  tags: tags
  properties: {
    tenantId: subscription().tenantId
    sku: {
      family: 'A'
      name: 'standard'
    }
    publicNetworkAccess: publicNetworkAccess
    enabledForDeployment: false
    enabledForDiskEncryption: false
    enabledForTemplateDeployment: true
    enableSoftDelete: true
    enableRbacAuthorization: false
    softDeleteRetentionInDays: 90
    accessPolicies: !empty(principalId) ? [
      {
        objectId: principalId
        tenantId: subscription().tenantId
        permissions: {
          secrets: [
            'get'
            'list'
          ]
        }
      }
    ] : []
  }
}

// Grant current user access to manage the Key Vault
resource keyVaultAccessPolicy 'Microsoft.KeyVault/vaults/accessPolicies@2023-07-01' = if (!empty(principalId)) {
  parent: keyVault
  name: 'add'
  properties: {
    accessPolicies: [
      {
        objectId: principalId
        tenantId: subscription().tenantId
        permissions: {
          secrets: [
            'get'
            'list'
          ]
        }
      }
    ]
  }
}

// Outputs
output KEYVAULT_NAME string = keyVault.name
output KEYVAULT_URI string = keyVault.properties.vaultUri
