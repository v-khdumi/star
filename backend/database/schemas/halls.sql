-- Drop table if exists
DROP TABLE IF EXISTS __hall CASCADE;

-- Create __hall table (matching old schema)
CREATE TABLE IF NOT EXISTS __hall (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50),
    name VARCHAR(255),
    name_en VARCHAR(255),
    institution_id INTEGER
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx___hall_institution_id ON __hall(institution_id);
CREATE INDEX IF NOT EXISTS idx___hall_name ON __hall(name);
CREATE INDEX IF NOT EXISTS idx___hall_code ON __hall(code);

-- Comments on table
COMMENT ON TABLE __hall IS 'Theater halls (matching old schema)';
