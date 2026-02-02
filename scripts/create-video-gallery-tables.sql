-- Create video gallery tables for all entity types
-- Run this script to set up video storage for productions, persons, works, and institutions

-- ======================
-- PRODUCTION VIDEOS
-- ======================
CREATE TABLE IF NOT EXISTS __production_video (
  id SERIAL PRIMARY KEY,
  production_id INTEGER REFERENCES __production(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  title VARCHAR(255),
  description TEXT,
  platform VARCHAR(50) DEFAULT 'other', -- youtube, vimeo, dailymotion, facebook, other
  thumbnail_url TEXT,
  duration INTEGER, -- in seconds (optional, for future use)
  rank INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for production videos
CREATE INDEX IF NOT EXISTS idx_production_video_production_id ON __production_video(production_id);
CREATE INDEX IF NOT EXISTS idx_production_video_platform ON __production_video(platform);
CREATE INDEX IF NOT EXISTS idx_production_video_rank ON __production_video(production_id, rank);

-- Comment
COMMENT ON TABLE __production_video IS 'Video gallery (URLs) for productions';
COMMENT ON COLUMN __production_video.url IS 'Video URL (YouTube, Vimeo, etc.)';
COMMENT ON COLUMN __production_video.platform IS 'Video platform: youtube, vimeo, dailymotion, facebook, other';

-- ======================
-- PERSON VIDEOS
-- ======================
CREATE TABLE IF NOT EXISTS __person_video (
  id SERIAL PRIMARY KEY,
  person_id INTEGER REFERENCES __person(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  title VARCHAR(255),
  description TEXT,
  platform VARCHAR(50) DEFAULT 'other',
  thumbnail_url TEXT,
  duration INTEGER,
  rank INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for person videos
CREATE INDEX IF NOT EXISTS idx_person_video_person_id ON __person_video(person_id);
CREATE INDEX IF NOT EXISTS idx_person_video_platform ON __person_video(platform);
CREATE INDEX IF NOT EXISTS idx_person_video_rank ON __person_video(person_id, rank);

-- Comment
COMMENT ON TABLE __person_video IS 'Video gallery (URLs) for persons';

-- ======================
-- WORK VIDEOS
-- ======================
CREATE TABLE IF NOT EXISTS __work_video (
  id SERIAL PRIMARY KEY,
  work_id INTEGER REFERENCES __work(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  title VARCHAR(255),
  description TEXT,
  platform VARCHAR(50) DEFAULT 'other',
  thumbnail_url TEXT,
  duration INTEGER,
  rank INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for work videos
CREATE INDEX IF NOT EXISTS idx_work_video_work_id ON __work_video(work_id);
CREATE INDEX IF NOT EXISTS idx_work_video_platform ON __work_video(platform);
CREATE INDEX IF NOT EXISTS idx_work_video_rank ON __work_video(work_id, rank);

-- Comment
COMMENT ON TABLE __work_video IS 'Video gallery (URLs) for works';

-- ======================
-- INSTITUTION VIDEOS
-- ======================
CREATE TABLE IF NOT EXISTS __institution_video (
  id SERIAL PRIMARY KEY,
  institution_id INTEGER REFERENCES __institution(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  title VARCHAR(255),
  description TEXT,
  platform VARCHAR(50) DEFAULT 'other',
  thumbnail_url TEXT,
  duration INTEGER,
  rank INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for institution videos
CREATE INDEX IF NOT EXISTS idx_institution_video_institution_id ON __institution_video(institution_id);
CREATE INDEX IF NOT EXISTS idx_institution_video_platform ON __institution_video(platform);
CREATE INDEX IF NOT EXISTS idx_institution_video_rank ON __institution_video(institution_id, rank);

-- Comment
COMMENT ON TABLE __institution_video IS 'Video gallery (URLs) for institutions';

-- ======================
-- VERIFICATION QUERIES
-- ======================
-- Check table structures
SELECT 
  'Video tables created successfully!' as status,
  (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = '__production_video') as production_video,
  (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = '__person_video') as person_video,
  (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = '__work_video') as work_video,
  (SELECT COUNT(*) FROM information_schema.tables WHERE table_name = '__institution_video') as institution_video;

-- Check indexes
SELECT 
  tablename, 
  indexname
FROM pg_indexes 
WHERE tablename LIKE '%_video'
ORDER BY tablename, indexname;

-- Display structure of one table as example
\d __production_video
