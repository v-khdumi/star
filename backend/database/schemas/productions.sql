-- Drop table if exists (for idempotent setup)
DROP TABLE IF EXISTS __production CASCADE;

-- Create productions table (matching old schema)
CREATE TABLE IF NOT EXISTS __production (
  id SERIAL PRIMARY KEY,
  reference VARCHAR(100),
  title VARCHAR(255) NOT NULL,
  title_ro VARCHAR(255),
  title_en VARCHAR(255),
  premiere_date DATE,
  premiere_year INTEGER,
  premiere_month INTEGER,
  show_date DATE,
  rank INTEGER DEFAULT 1,
  name_original VARCHAR(255),
  name_ro VARCHAR(255),
  acts INTEGER,
  hours INTEGER,
  minutes INTEGER,
  notes TEXT,
  notes_en TEXT,
  description TEXT,
  description_en TEXT,
  language_id INTEGER,
  category_id INTEGER,
  genre_id INTEGER,
  type_id INTEGER,
  institution_id INTEGER,
  work_id INTEGER,
  parent_id INTEGER
);

-- Create index on title
CREATE INDEX IF NOT EXISTS idx___production_title ON __production(title);

-- Create index on premiere_date
CREATE INDEX IF NOT EXISTS idx___production_premiere_date ON __production(premiere_date);

-- Create index on parent_id for hierarchy queries
CREATE INDEX IF NOT EXISTS idx___production_parent_id ON __production(parent_id);

-- Create index on reference
CREATE INDEX IF NOT EXISTS idx___production_reference ON __production(reference);

-- Create index on rank
CREATE INDEX IF NOT EXISTS idx___production_rank ON __production(rank);

-- Comments on table
COMMENT ON TABLE __production IS 'Theater productions (matching old schema)';

-- Comments on columns
COMMENT ON COLUMN __production.id IS 'Primary key';
COMMENT ON COLUMN __production.reference IS 'Production reference code';
COMMENT ON COLUMN __production.title IS 'Production title';
COMMENT ON COLUMN __production.title_ro IS 'Romanian title';
COMMENT ON COLUMN __production.title_en IS 'English title';
COMMENT ON COLUMN __production.premiere_date IS 'Premiere date';
COMMENT ON COLUMN __production.premiere_year IS 'Premiere year';
COMMENT ON COLUMN __production.premiere_month IS 'Premiere month';
COMMENT ON COLUMN __production.show_date IS 'Show date';
COMMENT ON COLUMN __production.rank IS 'Production ranking';
COMMENT ON COLUMN __production.name_original IS 'Original name';
COMMENT ON COLUMN __production.name_ro IS 'Romanian name';
COMMENT ON COLUMN __production.acts IS 'Number of acts';
COMMENT ON COLUMN __production.hours IS 'Duration hours';
COMMENT ON COLUMN __production.minutes IS 'Duration minutes';
COMMENT ON COLUMN __production.notes IS 'Notes';
COMMENT ON COLUMN __production.notes_en IS 'English notes';
COMMENT ON COLUMN __production.description IS 'Description';
COMMENT ON COLUMN __production.description_en IS 'English description';
COMMENT ON COLUMN __production.language_id IS 'Reference to language';
COMMENT ON COLUMN __production.category_id IS 'Reference to production category';
COMMENT ON COLUMN __production.genre_id IS 'Reference to production genre';
COMMENT ON COLUMN __production.type_id IS 'Reference to production type';
COMMENT ON COLUMN __production.institution_id IS 'Reference to institution';
COMMENT ON COLUMN __production.work_id IS 'Reference to work';
COMMENT ON COLUMN __production.parent_id IS 'Reference to parent production';
