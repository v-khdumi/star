-- Drop table if exists
DROP TABLE IF EXISTS __production_image CASCADE;

-- Create __production_image table (matching old schema)
CREATE TABLE IF NOT EXISTS __production_image (
    id SERIAL PRIMARY KEY,
    production_id INTEGER,
    image_id VARCHAR(255)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx___production_image_production_id ON __production_image(production_id);

-- Comments on table
COMMENT ON TABLE __production_image IS 'Production images (matching old schema)';
