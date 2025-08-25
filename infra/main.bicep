// Update existing wa-teatru-star App Service with environment variables
// Uses existing resources: wa-teatru-star (Web App), kha (PostgreSQL)

targetScope = 'resourceGroup'

// Reference to existing wa-teatru-star Web App
resource existingWebApp 'Microsoft.Web/sites@2024-04-01' existing = {
  name: 'wa-teatru-star'
}

// Update App Service configuration with environment variables
resource appServiceConfig 'Microsoft.Web/sites/config@2024-04-01' = {
  parent: existingWebApp
  name: 'appsettings'
  properties: {
    // Node.js settings for Azure
    NODE_ENV: 'production'
    PORT: '8080'
    WEBSITE_NODE_DEFAULT_VERSION: '18-lts'
    SCM_DO_BUILD_DURING_DEPLOYMENT: 'true'
    ENABLE_ORYX_BUILD: 'true'
    
    // Database connection (using existing kha PostgreSQL server)
    DATABASE_URL: 'postgresql://aadmin:Parolamea123%40@kha.postgres.database.azure.com:5432/performing_arts?sslmode=require'
    DB_HOST: 'kha.postgres.database.azure.com'
    DB_USER: 'aadmin'
    DB_PASS: 'Parolamea123@'
    DB_NAME: 'performing_arts'
    DB_PORT: '5432'
    DB_SSL: 'true'
    
    // Authentication secrets
    JWT_SECRET: 'Kha2025SecretPerformingArts!'
    SESSION_TIMEOUT: '24h'
    
    // Admin defaults
    DEFAULT_ADMIN_EMAIL: 'test@admin.com'
    DEFAULT_ADMIN_FIRST_NAME: 'Test'
    DEFAULT_ADMIN_LAST_NAME: 'Administrator'
    DEFAULT_ADMIN_PASSWORD: 'admin123'
    
    // Frontend configuration
    FRONTEND_URL: 'https://wa-teatru-star.azurewebsites.net'
    GENERATE_SOURCEMAP: 'false'
    ESLINT_NO_DEV_ERRORS: 'true'
    FAST_REFRESH: 'false'
    
    // Performance settings
    NODE_OPTIONS: '--max-old-space-size=4096'
    RATE_LIMIT_MAX_REQUESTS: '100'
    RATE_LIMIT_WINDOW: '15'
    
    // Azure OpenAI (if used)
    AZURE_OPENAI_ENDPOINT: 'https://kha-oai.openai.azure.com'
    AZURE_OPENAI_API_KEY: 'BqHjnvPjTFTcNf9DCSl7KOgwMdY8lvS6htDcauFf5kkJawqEzuujJQQJ99BFACfhMk5XJ'
    AZURE_OPENAI_DEPLOYMENT_NAME: 'gpt-4.1-nano'
  }
}

// Update site configuration
resource siteConfig 'Microsoft.Web/sites/config@2024-04-01' = {
  parent: existingWebApp
  name: 'web'
  properties: {
    linuxFxVersion: 'NODE|18-lts'
    alwaysOn: true
    ftpsState: 'Disabled'
    minTlsVersion: '1.2'
    scmMinTlsVersion: '1.2'
    use32BitWorkerProcess: false
    webSocketsEnabled: true
    managedPipelineMode: 'Integrated'
    defaultDocuments: [
      'app.js'
      'index.html'
    ]
    appCommandLine: 'node app.js'
  }
}

// Outputs
output SERVICE_WEB_NAME string = existingWebApp.name
output SERVICE_WEB_URI string = 'https://${existingWebApp.properties.defaultHostName}'