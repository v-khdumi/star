-- Drop table if exists
DROP TABLE IF EXISTS __work_performance CASCADE;

-- Create __work_performance table (matching old schema)
CREATE TABLE IF NOT EXISTS __work_performance (
    id SERIAL PRIMARY KEY,
    work_id INTEGER,
    performance_id INTEGER
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx___work_performance_work_id ON __work_performance(work_id);
CREATE INDEX IF NOT EXISTS idx___work_performance_performance_id ON __work_performance(performance_id);

-- Comments on table
COMMENT ON TABLE __work_performance IS 'Work performance relations (matching old schema)';
