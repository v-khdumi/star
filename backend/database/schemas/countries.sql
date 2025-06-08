-- Drop table if exists
DROP TABLE IF EXISTS __country CASCADE;

-- Create __country table (matching old schema)
CREATE TABLE IF NOT EXISTS __country (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50),
    name VARCHAR(255)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx___country_code ON __country(code);

-- Comments on table
COMMENT ON TABLE __country IS 'Countries (matching old schema)';
