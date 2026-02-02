-- Create image gallery tables for all entity types
-- Run this script to set up image storage for productions, persons, works, and institutions

-- ======================
-- PRODUCTION IMAGES
-- ======================
CREATE TABLE IF NOT EXISTS __production_image (
  id SERIAL PRIMARY KEY,
  production_id INTEGER REFERENCES __production(id) ON DELETE CASCADE,
  image_id UUID REFERENCES directus_files(id) ON DELETE CASCADE,
  title VARCHAR(255),
  description TEXT,
  rank INTEGER DEFAULT 0,
  position INTEGER DEFAULT 0,
  is_main BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for production images
CREATE INDEX IF NOT EXISTS idx_production_image_production_id ON __production_image(production_id);
CREATE INDEX IF NOT EXISTS idx_production_image_image_id ON __production_image(image_id);
CREATE INDEX IF NOT EXISTS idx_production_image_rank ON __production_image(production_id, rank);

-- Comment
COMMENT ON TABLE __production_image IS 'Gallery images for productions';

-- ======================
-- PERSON IMAGES
-- ======================
CREATE TABLE IF NOT EXISTS __person_image (
  id SERIAL PRIMARY KEY,
  person_id INTEGER REFERENCES __person(id) ON DELETE CASCADE,
  image_id UUID REFERENCES directus_files(id) ON DELETE CASCADE,
  title VARCHAR(255),
  description TEXT,
  rank INTEGER DEFAULT 0,
  position INTEGER DEFAULT 0,
  is_main BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for person images
CREATE INDEX IF NOT EXISTS idx_person_image_person_id ON __person_image(person_id);
CREATE INDEX IF NOT EXISTS idx_person_image_image_id ON __person_image(image_id);
CREATE INDEX IF NOT EXISTS idx_person_image_rank ON __person_image(person_id, rank);

-- Comment
COMMENT ON TABLE __person_image IS 'Gallery images for persons';

-- ======================
-- WORK IMAGES
-- ======================
CREATE TABLE IF NOT EXISTS __work_image (
  id SERIAL PRIMARY KEY,
  work_id INTEGER REFERENCES __work(id) ON DELETE CASCADE,
  image_id UUID REFERENCES directus_files(id) ON DELETE CASCADE,
  title VARCHAR(255),
  description TEXT,
  rank INTEGER DEFAULT 0,
  position INTEGER DEFAULT 0,
  is_main BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for work images
CREATE INDEX IF NOT EXISTS idx_work_image_work_id ON __work_image(work_id);
CREATE INDEX IF NOT EXISTS idx_work_image_image_id ON __work_image(image_id);
CREATE INDEX IF NOT EXISTS idx_work_image_rank ON __work_image(work_id, rank);

-- Comment
COMMENT ON TABLE __work_image IS 'Gallery images for works';

-- ======================
-- INSTITUTION IMAGES
-- ======================
CREATE TABLE IF NOT EXISTS __institution_image (
  id SERIAL PRIMARY KEY,
  institution_id INTEGER REFERENCES __institution(id) ON DELETE CASCADE,
  image_id UUID REFERENCES directus_files(id) ON DELETE CASCADE,
  title VARCHAR(255),
  description TEXT,
  rank INTEGER DEFAULT 0,
  position INTEGER DEFAULT 0,
  is_main BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for institution images
CREATE INDEX IF NOT EXISTS idx_institution_image_institution_id ON __institution_image(institution_id);
CREATE INDEX IF NOT EXISTS idx_institution_image_image_id ON __institution_image(image_id);
CREATE INDEX IF NOT EXISTS idx_institution_image_rank ON __institution_image(institution_id, rank);

-- Comment
COMMENT ON TABLE __institution_image IS 'Gallery images for institutions';

-- ======================
-- DIRECTUS FILES CHECK
-- ======================
-- Verify directus_files table structure
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_name = 'directus_files'
  ) THEN
    RAISE NOTICE 'WARNING: directus_files table does not exist!';
    RAISE NOTICE 'You need to create it or use a different storage approach.';
  ELSE
    RAISE NOTICE 'directus_files table exists ✓';
  END IF;
END $$;

-- ======================
-- VERIFICATION QUERIES
-- ======================
-- Check table structures
SELECT 
  'Tables created successfully!' as status,
  (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = '__production_image') as production_image,
  (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = '__person_image') as person_image,
  (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = '__work_image') as work_image,
  (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = '__institution_image') as institution_image;

-- Check indexes
SELECT 
  tablename, 
  indexname
FROM pg_indexes 
WHERE tablename LIKE '%_image'
ORDER BY tablename, indexname;

-- Display structure of one table as example
\d __production_image
