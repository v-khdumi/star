-- Drop table if exists
DROP TABLE IF EXISTS __production_reference CASCADE;

-- Create __production_reference table (matching old schema)
CREATE TABLE IF NOT EXISTS __production_reference (
    id SERIAL PRIMARY KEY,
    production_id INTEGER,
    reference_id VARCHAR(255)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx___production_reference_production_id ON __production_reference(production_id);

-- Comments on table
COMMENT ON TABLE __production_reference IS 'Production references (matching old schema)';
