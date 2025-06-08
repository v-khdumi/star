-- Drop table if exists
DROP TABLE IF EXISTS __person_performance CASCADE;

-- Create __person_performance table (matching old schema)
CREATE TABLE IF NOT EXISTS __person_performance (
    id SERIAL PRIMARY KEY,
    person_id INTEGER,
    performance_id INTEGER
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx___person_performance_person_id ON __person_performance(person_id);
CREATE INDEX IF NOT EXISTS idx___person_performance_performance_id ON __person_performance(performance_id);

-- Comments on table
COMMENT ON TABLE __person_performance IS 'Person performance relations (matching old schema)';
