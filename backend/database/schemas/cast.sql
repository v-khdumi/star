-- Drop table if exists (for idempotent setup)
DROP TABLE IF EXISTS __cast CASCADE;

-- Create cast table (matching old schema)
CREATE TABLE IF NOT EXISTS __cast (
    id SERIAL PRIMARY KEY,
    production_id INTEGER NOT NULL,
    performer_id INTEGER NOT NULL,
    variant_id INTEGER,
    character VARCHAR(255),
    secondary BOOLEAN DEFAULT FALSE,
    rank INTEGER
);

-- Indexes for fast lookup
CREATE INDEX IF NOT EXISTS idx___cast_production_id ON __cast(production_id);
CREATE INDEX IF NOT EXISTS idx___cast_performer_id ON __cast(performer_id);
CREATE INDEX IF NOT EXISTS idx___cast_variant_id ON __cast(variant_id);

-- Comments on table
COMMENT ON TABLE __cast IS 'Cast members for productions (matching old schema)';
COMMENT ON COLUMN __cast.id IS 'Primary key';
COMMENT ON COLUMN __cast.production_id IS 'Reference to production';
COMMENT ON COLUMN __cast.performer_id IS 'Reference to person (performer)';
COMMENT ON COLUMN __cast.variant_id IS 'Reference to person variant';
COMMENT ON COLUMN __cast.character IS 'Character name';
COMMENT ON COLUMN __cast.secondary IS 'Whether this is a secondary role';
COMMENT ON COLUMN __cast.rank IS 'Ranking order';
