-- Stage Plays Schema (matching old schema)
-- This table stores individual performances/shows of productions

-- Drop table if exists (for development/reset purposes)
DROP TABLE IF EXISTS __stage_play CASCADE;

-- Create __stage_play table (matching old schema)
CREATE TABLE IF NOT EXISTS __stage_play (
  id SERIAL PRIMARY KEY,
  production_id INTEGER,
  play_date DATE,
  notes TEXT
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx___stage_play_production_id ON __stage_play(production_id);
CREATE INDEX IF NOT EXISTS idx___stage_play_play_date ON __stage_play(play_date);

-- Comments on table
COMMENT ON TABLE __stage_play IS 'Stage play performances (matching old schema)';
