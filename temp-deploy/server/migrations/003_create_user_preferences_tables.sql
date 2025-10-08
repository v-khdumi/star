-- Create user preferences and AI metrics tables
-- Migration 003: User Preferences and AI Metrics

-- Create table for user UI preferences
CREATE TABLE IF NOT EXISTS user_preferences (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL, -- References __users.id
    preference_key VARCHAR(100) NOT NULL,
    preference_value TEXT,
    preference_type VARCHAR(50) DEFAULT 'string', -- 'string', 'boolean', 'number', 'json'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, preference_key)
);

-- Create table for AI service metrics (replacing sessionStorage)
CREATE TABLE IF NOT EXISTS ai_metrics (
    id SERIAL PRIMARY KEY,
    user_id UUID, -- References __users.id, can be NULL for anonymous metrics
    method VARCHAR(100) NOT NULL,
    duration INTEGER NOT NULL, -- milliseconds
    success BOOLEAN NOT NULL,
    error_message TEXT,
    entity_type VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_preferences_user_id ON user_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_user_preferences_key ON user_preferences(preference_key);
CREATE INDEX IF NOT EXISTS idx_ai_metrics_user_id ON ai_metrics(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_metrics_created_at ON ai_metrics(created_at);
CREATE INDEX IF NOT EXISTS idx_ai_metrics_method ON ai_metrics(method);

-- Create trigger to update updated_at timestamp for user_preferences
CREATE OR REPLACE FUNCTION update_user_preferences_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER IF NOT EXISTS update_user_preferences_updated_at 
    BEFORE UPDATE ON user_preferences
    FOR EACH ROW EXECUTE FUNCTION update_user_preferences_updated_at();

-- Auto cleanup old AI metrics (keep only last 30 days)
CREATE OR REPLACE FUNCTION cleanup_old_ai_metrics()
RETURNS void AS $$
BEGIN
    DELETE FROM ai_metrics 
    WHERE created_at < (CURRENT_TIMESTAMP - INTERVAL '30 days');
END;
$$ language 'plpgsql';

-- Add some default preferences for common UI settings
INSERT INTO user_preferences (user_id, preference_key, preference_value, preference_type)
SELECT 
    id as user_id,
    'formTextSize' as preference_key,
    'compact' as preference_value,
    'string' as preference_type
FROM __users
ON CONFLICT (user_id, preference_key) DO NOTHING;
