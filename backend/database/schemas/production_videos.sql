-- Drop table if exists
DROP TABLE IF EXISTS __production_video CASCADE;

-- Create __production_video table (matching old schema)
CREATE TABLE IF NOT EXISTS __production_video (
    id SERIAL PRIMARY KEY,
    production_id INTEGER,
    video_id VARCHAR(255)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx___production_video_production_id ON __production_video(production_id);

-- Comments on table
COMMENT ON TABLE __production_video IS 'Production videos (matching old schema)';
