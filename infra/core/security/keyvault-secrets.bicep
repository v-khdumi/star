// Key Vault Secrets

metadata description = 'Adds secrets to an existing Azure Key Vault'

@description('The name of the Key Vault')
param keyVaultName string

@description('Array of secrets to add')
param secrets array = []

// Key Vault reference
resource keyVault 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: keyVaultName
}

// Create secrets
resource keyVaultSecrets 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = [for secret in secrets: {
  parent: keyVault
  name: secret.name
  properties: {
    value: secret.value
  }
}]

// Outputs
output KEYVAULT_SECRETS array = [for (secret, i) in secrets: {
  name: secret.name
  secretUri: keyVaultSecrets[i].properties.secretUri
}]
