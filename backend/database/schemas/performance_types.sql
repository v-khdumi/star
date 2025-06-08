-- Drop table if exists
DROP TABLE IF EXISTS __performance_type CASCADE;

-- Create __performance_type table (matching old schema)
CREATE TABLE IF NOT EXISTS __performance_type (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50),
    name VARCHAR(255),
    name_en VARCHAR(255),
    rank INTEGER,
    show_first BOOLEAN,
    show_in_work BOOLEAN,
    show_in_theatre_work BOOLEAN
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx___performance_type_code ON __performance_type(code);
CREATE INDEX IF NOT EXISTS idx___performance_type_rank ON __performance_type(rank);

-- Comments on table
COMMENT ON TABLE __performance_type IS 'Performance types (matching old schema)';
