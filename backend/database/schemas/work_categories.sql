-- Drop table if exists
DROP TABLE IF EXISTS __work_category CASCADE;

-- Create __work_category table (matching old schema)
CREATE TABLE IF NOT EXISTS __work_category (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255),
    name_en VARCHAR(255)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx___work_category_name ON __work_category(name);

-- Comments on table
COMMENT ON TABLE __work_category IS 'Work categories (matching old schema)';
