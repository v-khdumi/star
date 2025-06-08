-- Drop table if exists
DROP TABLE IF EXISTS __language CASCADE;

-- Create __language table (matching old schema)
CREATE TABLE IF NOT EXISTS __language (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50),
    name VARCHAR(255)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx___language_code ON __language(code);

-- Comments on table
COMMENT ON TABLE __language IS 'Languages (matching old schema)';
