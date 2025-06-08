-- Drop table if exists (for idempotent setup)
DROP TABLE IF EXISTS __work CASCADE;

-- Create __work table (matching old schema)
CREATE TABLE IF NOT EXISTS __work (
  id SERIAL PRIMARY KEY,
  code VARCHAR(100),
  name_original VARCHAR(255),
  name_ro VARCHAR(255),
  short_desc TEXT,
  short_desc_en TEXT,
  description TEXT,
  description_en TEXT,
  country_id INTEGER,
  category_id INTEGER
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx___work_code ON __work(code);
CREATE INDEX IF NOT EXISTS idx___work_name_original ON __work(name_original);
CREATE INDEX IF NOT EXISTS idx___work_country_id ON __work(country_id);
CREATE INDEX IF NOT EXISTS idx___work_category_id ON __work(category_id);

-- Comments on table
COMMENT ON TABLE __work IS 'Literary works (matching old schema)';