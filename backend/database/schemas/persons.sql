-- Drop table if exists (for idempotent setup)
DROP TABLE IF EXISTS __person CASCADE;

-- Create persons table (matching old schema)
CREATE TABLE IF NOT EXISTS __person (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50),
  last_name VARCHAR(100) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  dates VARCHAR(255),
  qualifier VARCHAR(255),
  biography TEXT,
  biography_en TEXT,
  actor BOOLEAN DEFAULT FALSE,
  country_id INTEGER
);

-- Create index on name
CREATE INDEX IF NOT EXISTS idx___person_name ON __person(last_name, first_name);

-- Create index on code
CREATE INDEX IF NOT EXISTS idx___person_code ON __person(code);

-- Comments on table
COMMENT ON TABLE __person IS 'Persons involved in theater productions (matching old schema)';
COMMENT ON COLUMN __person.id IS 'Primary key';
COMMENT ON COLUMN __person.code IS 'Person code';
COMMENT ON COLUMN __person.last_name IS 'Last name';
COMMENT ON COLUMN __person.first_name IS 'First name';
COMMENT ON COLUMN __person.dates IS 'Birth and death dates as text';
COMMENT ON COLUMN __person.qualifier IS 'Professional qualifier';
COMMENT ON COLUMN __person.biography IS 'Biography';
COMMENT ON COLUMN __person.biography_en IS 'Biography in English';
COMMENT ON COLUMN __person.actor IS 'Whether person is an actor';
COMMENT ON COLUMN __person.country_id IS 'Reference to country';