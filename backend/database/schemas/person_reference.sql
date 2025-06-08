-- Drop table if exists
DROP TABLE IF EXISTS __person_reference CASCADE;

-- Create __person_reference table (matching old schema)
CREATE TABLE IF NOT EXISTS __person_reference (
    id SERIAL PRIMARY KEY,
    person_id INTEGER,
    reference_id VARCHAR(255)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx___person_reference_person_id ON __person_reference(person_id);

-- Comments on table
COMMENT ON TABLE __person_reference IS 'Person references (matching old schema)';
