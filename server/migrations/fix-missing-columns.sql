-- ==========================================
-- FIX MISSING DATABASE COLUMNS
-- ==========================================
-- This script adds missing columns to tables based on the schema
-- Run this on the production database to ensure all fields exist

-- Add missing columns to __production table
ALTER TABLE __production ADD COLUMN IF NOT EXISTS title_ro VARCHAR(255);
ALTER TABLE __production ADD COLUMN IF NOT EXISTS title_en VARCHAR(255);
ALTER TABLE __production ADD COLUMN IF NOT EXISTS name_original VARCHAR(255);
ALTER TABLE __production ADD COLUMN IF NOT EXISTS name_ro VARCHAR(255);
ALTER TABLE __production ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS notes_en TEXT;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE __production ADD COLUMN IF NOT EXISTS description_en TEXT;

-- Add missing columns to __work table
ALTER TABLE __work ADD COLUMN IF NOT EXISTS name_original VARCHAR(255);
ALTER TABLE __work ADD COLUMN IF NOT EXISTS name_ro VARCHAR(255);
ALTER TABLE __work ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS description_en TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS short_desc TEXT;
ALTER TABLE __work ADD COLUMN IF NOT EXISTS short_desc_en TEXT;

-- Add missing columns to __person table
ALTER TABLE __person ADD COLUMN IF NOT EXISTS biography TEXT;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS biography_en TEXT;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS notes_en TEXT;

-- Add missing columns to __institution table
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS name_en VARCHAR(255);
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS narrative TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS narrative_en TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS history TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS notable_productions TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS activities TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS achievements TEXT;

-- Verify columns were added
SELECT 
    'production' as table_name,
    column_name,
    data_type
FROM information_schema.columns 
WHERE table_name = '__production'
AND column_name IN ('title_ro', 'title_en', 'name_original', 'name_ro', 'notes', 'notes_en', 'description', 'description_en')
ORDER BY column_name;

SELECT 
    'work' as table_name,
    column_name,
    data_type
FROM information_schema.columns 
WHERE table_name = '__work'
AND column_name IN ('name_original', 'name_ro', 'description', 'description_en', 'short_desc', 'short_desc_en')
ORDER BY column_name;

SELECT 
    'person' as table_name,
    column_name,
    data_type
FROM information_schema.columns 
WHERE table_name = '__person'
AND column_name IN ('biography', 'biography_en', 'notes', 'notes_en')
ORDER BY column_name;

SELECT 
    'institution' as table_name,
    column_name,
    data_type
FROM information_schema.columns 
WHERE table_name = '__institution'
AND column_name IN ('name_en', 'narrative', 'narrative_en', 'description', 'history', 'notable_productions', 'activities', 'achievements')
ORDER BY column_name;
