-- Create form_fields table for dynamic field definitions
CREATE TABLE IF NOT EXISTS form_fields (
    id SERIAL PRIMARY KEY,
    entity_type VARCHAR(50) NOT NULL,
    field_id VARCHAR(100) NOT NULL,
    label VARCHAR(200) NOT NULL,
    field_type VARCHAR(50) NOT NULL DEFAULT 'text',
    required BOOLEAN DEFAULT FALSE,
    editable BOOLEAN DEFAULT TRUE,
    custom BOOLEAN DEFAULT TRUE,
    options JSONB,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(entity_type, field_id)
);

-- Create form_field_values table for storing actual field values
CREATE TABLE IF NOT EXISTS form_field_values (
    id SERIAL PRIMARY KEY,
    entity_type VARCHAR(50) NOT NULL,
    entity_id INTEGER NOT NULL,
    field_id INTEGER NOT NULL REFERENCES form_fields(id) ON DELETE CASCADE,
    field_value TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(entity_type, entity_id, field_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_form_fields_entity_type ON form_fields(entity_type);
CREATE INDEX IF NOT EXISTS idx_form_fields_active ON form_fields(is_active);
CREATE INDEX IF NOT EXISTS idx_form_field_values_entity ON form_field_values(entity_type, entity_id);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER IF NOT EXISTS update_form_fields_updated_at 
    BEFORE UPDATE ON form_fields
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER IF NOT EXISTS update_form_field_values_updated_at 
    BEFORE UPDATE ON form_field_values
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
