-- Drop table if exists (for idempotent setup)
DROP TABLE IF EXISTS __institution CASCADE;

-- Create institutions table (matching old schema)
CREATE TABLE IF NOT EXISTS __institution (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50),
  name VARCHAR(255) NOT NULL,
  name_en VARCHAR(255),
  type_id INTEGER,
  county VARCHAR(100),
  city VARCHAR(100),
  postal_code VARCHAR(20),
  address TEXT,
  telephone VARCHAR(50),
  fax VARCHAR(50),
  email VARCHAR(100),
  website VARCHAR(255),
  narrative TEXT,
  narrative_en TEXT,
  location VARCHAR(255)
);

-- Create index on name
CREATE INDEX IF NOT EXISTS idx___institution_name ON __institution(name);

-- Create index on code
CREATE INDEX IF NOT EXISTS idx___institution_code ON __institution(code);

-- Create index on city
CREATE INDEX IF NOT EXISTS idx___institution_city ON __institution(city);

-- Comment on table
COMMENT ON TABLE __institution IS 'Theater and arts institutions (matching old schema)';

-- Comments on columns
COMMENT ON COLUMN __institution.id IS 'Primary key';
COMMENT ON COLUMN __institution.code IS 'Institution code';
COMMENT ON COLUMN __institution.name IS 'Full institution name';
COMMENT ON COLUMN __institution.name_en IS 'Institution name in English';
COMMENT ON COLUMN __institution.type_id IS 'Reference to institution type';
COMMENT ON COLUMN __institution.county IS 'County where the institution is located';
COMMENT ON COLUMN __institution.city IS 'City where the institution is located';
COMMENT ON COLUMN __institution.postal_code IS 'Postal code';
COMMENT ON COLUMN __institution.address IS 'Physical address';
COMMENT ON COLUMN __institution.telephone IS 'Telephone number';
COMMENT ON COLUMN __institution.fax IS 'Fax number';
COMMENT ON COLUMN __institution.email IS 'Email address';
COMMENT ON COLUMN __institution.website IS 'Institution website URL';
COMMENT ON COLUMN __institution.narrative IS 'Institution description';
COMMENT ON COLUMN __institution.narrative_en IS 'Institution description in English';
COMMENT ON COLUMN __institution.location IS 'Geographic location';