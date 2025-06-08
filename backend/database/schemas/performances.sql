-- Drop table if exists
DROP TABLE IF EXISTS __performance CASCADE;

-- Create __performance table (matching old schema)
CREATE TABLE IF NOT EXISTS __performance (
    id SERIAL PRIMARY KEY,
    production_id INTEGER,
    type_id INTEGER,
    performer_id INTEGER,
    variant_id INTEGER,
    rank INTEGER
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx___performance_production_id ON __performance(production_id);
CREATE INDEX IF NOT EXISTS idx___performance_type_id ON __performance(type_id);
CREATE INDEX IF NOT EXISTS idx___performance_performer_id ON __performance(performer_id);
CREATE INDEX IF NOT EXISTS idx___performance_variant_id ON __performance(variant_id);

-- Comments on table
COMMENT ON TABLE __performance IS 'Performance records (matching old schema)';
