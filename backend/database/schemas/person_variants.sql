-- Drop table if exists
DROP TABLE IF EXISTS __person_variant CASCADE;

-- Create __person_variant table (matching old schema)
CREATE TABLE IF NOT EXISTS __person_variant (
    id SERIAL PRIMARY KEY,
    person_id INTEGER,
    last_name VARCHAR(255),
    first_name VARCHAR(255),
    rank INTEGER
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx___person_variant_person_id ON __person_variant(person_id);
CREATE INDEX IF NOT EXISTS idx___person_variant_rank ON __person_variant(rank);

-- Comments on table
COMMENT ON TABLE __person_variant IS 'Person name variants (matching old schema)';
