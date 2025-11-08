-- ADD ALL MISSING COLUMNS
-- Generated on 2025-10-15
-- Total: 97 missing columns across 4 tables

-- ============================================
-- PRODUCTION TABLE (22 missing columns)
-- ============================================
ALTER TABLE __production ADD COLUMN IF NOT EXISTS slug VARCHAR(255);
ALTER TABLE __production ADD COLUMN IF NOT EXISTS production_type VARCHAR(100);
ALTER TABLE __production ADD COLUMN IF NOT EXISTS genre VARCHAR(255);
ALTER TABLE __production ADD COLUMN IF NOT EXISTS works TEXT;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS duration INTEGER;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS synopsis TEXT;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS program_notes TEXT;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS production_cast TEXT;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS "cast" TEXT;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS country VARCHAR(100);
ALTER TABLE __production ADD COLUMN IF NOT EXISTS season VARCHAR(100);
ALTER TABLE __production ADD COLUMN IF NOT EXISTS status VARCHAR(50);
ALTER TABLE __production ADD COLUMN IF NOT EXISTS image TEXT;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS poster_url TEXT;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS wikipedia_url TEXT;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS imdb_url TEXT;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS trailer_url TEXT;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS official_site TEXT;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS website_url TEXT;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS awards TEXT;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS budget DECIMAL;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS box_office DECIMAL;

-- ============================================
-- WORK TABLE (35 missing columns)
-- ============================================
ALTER TABLE __work ADD COLUMN IF NOT EXISTS title VARCHAR(255);
ALTER TABLE __work ADD COLUMN IF NOT EXISTS title_ro VARCHAR(255);
ALTER TABLE __work ADD COLUMN IF NOT EXISTS title_en VARCHAR(255);
ALTER TABLE __work ADD COLUMN IF NOT EXISTS original_title VARCHAR(255);
ALTER TABLE __work ADD COLUMN IF NOT EXISTS slug VARCHAR(255);
ALTER TABLE __work ADD COLUMN IF NOT EXISTS genre VARCHAR(255);
ALTER TABLE __work ADD COLUMN IF NOT EXISTS language VARCHAR(100);
ALTER TABLE __work ADD COLUMN IF NOT EXISTS original_language VARCHAR(100);
ALTER TABLE __work ADD COLUMN IF NOT EXISTS synopsis TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS program_notes TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS critical_analysis TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS author VARCHAR(255);
ALTER TABLE __work ADD COLUMN IF NOT EXISTS translator VARCHAR(255);
ALTER TABLE __work ADD COLUMN IF NOT EXISTS is_translation BOOLEAN DEFAULT FALSE;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS year_written INTEGER;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS publication_year INTEGER;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS publication_place VARCHAR(255);
ALTER TABLE __work ADD COLUMN IF NOT EXISTS premiere_year INTEGER;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS first_performed_date VARCHAR(50);
ALTER TABLE __work ADD COLUMN IF NOT EXISTS acts_count INTEGER;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS number_of_acts INTEGER;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS actsCount INTEGER;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS acts VARCHAR(50);
ALTER TABLE __work ADD COLUMN IF NOT EXISTS awards TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS bibliography TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS adaptations TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS image TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS wikipedia_url TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS website_url TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS jstor_url TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS youtube_url TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS podcast_url TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS academia_url TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS institution_id INTEGER;

-- ============================================
-- PERSON TABLE (21 missing columns)
-- ============================================
ALTER TABLE __person ADD COLUMN IF NOT EXISTS other_names VARCHAR(255);
ALTER TABLE __person ADD COLUMN IF NOT EXISTS birth_place VARCHAR(255);
ALTER TABLE __person ADD COLUMN IF NOT EXISTS death_place VARCHAR(255);
ALTER TABLE __person ADD COLUMN IF NOT EXISTS birth_year INTEGER;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS death_year INTEGER;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS countries_of_activity TEXT;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS profession VARCHAR(255);
ALTER TABLE __person ADD COLUMN IF NOT EXISTS qualification VARCHAR(255);
ALTER TABLE __person ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS description_en TEXT;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS awards TEXT;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS education TEXT;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS career_highlights TEXT;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS achievements TEXT;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS bibliography TEXT;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS wikipedia_url TEXT;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS imdb_url TEXT;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS cinemagia_url TEXT;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS digital_library_url TEXT;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS institution_id INTEGER;

-- ============================================
-- INSTITUTION TABLE (19 missing columns)
-- ============================================
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS short_name VARCHAR(255);
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS type VARCHAR(100);
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS country VARCHAR(100);
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS facebook TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS instagram_url TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS youtube_url TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS social_media TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS description_en TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS special_programs TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS founding_year INTEGER;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS founding_date VARCHAR(50);
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS capacity INTEGER;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS director VARCHAR(255);
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT TRUE;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS image TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS wikipedia_url TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS digital_library_url TEXT;

-- ============================================
-- VERIFICATION
-- ============================================
SELECT 
  '__production' as table_name,
  COUNT(*) as total_columns
FROM information_schema.columns
WHERE table_name = '__production'

UNION ALL

SELECT 
  '__work' as table_name,
  COUNT(*) as total_columns
FROM information_schema.columns
WHERE table_name = '__work'

UNION ALL

SELECT 
  '__person' as table_name,
  COUNT(*) as total_columns
FROM information_schema.columns
WHERE table_name = '__person'

UNION ALL

SELECT 
  '__institution' as table_name,
  COUNT(*) as total_columns
FROM information_schema.columns
WHERE table_name = '__institution';
