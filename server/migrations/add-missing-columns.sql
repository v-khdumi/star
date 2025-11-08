-- ==========================================
-- ADD MISSING COLUMNS - Fix remaining gaps
-- ==========================================
-- This script adds the 9 missing columns identified in verification

-- INSTITUTION TABLE - Add 5 missing columns
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS awards TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS facebook_url VARCHAR(255);
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS founded_year INTEGER;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS mission TEXT;
ALTER TABLE __institution ADD COLUMN IF NOT EXISTS vision TEXT;

-- PERSON TABLE - Add 4 missing columns
ALTER TABLE __person ADD COLUMN IF NOT EXISTS birth_date DATE;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS death_date DATE;
ALTER TABLE __person ADD COLUMN IF NOT EXISTS nationality VARCHAR(100);
ALTER TABLE __person ADD COLUMN IF NOT EXISTS sex VARCHAR(20);

-- Verify all columns were added successfully
SELECT 
    'Institution missing columns' as check_result,
    COUNT(*) as columns_added
FROM information_schema.columns 
WHERE table_name = '__institution' 
AND column_name IN ('awards', 'facebook_url', 'founded_year', 'mission', 'vision');

SELECT 
    'Person missing columns' as check_result,
    COUNT(*) as columns_added
FROM information_schema.columns 
WHERE table_name = '__person' 
AND column_name IN ('birth_date', 'death_date', 'nationality', 'sex');

-- Final verification - should show 0 missing columns
SELECT 
    'MISSING COLUMNS COUNT' as final_check,
    COUNT(*) as total_missing
FROM (
    SELECT 'awards' as col WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'awards')
    UNION ALL
    SELECT 'facebook_url' WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'facebook_url')
    UNION ALL
    SELECT 'founded_year' WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'founded_year')
    UNION ALL
    SELECT 'mission' WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'mission')
    UNION ALL
    SELECT 'vision' WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'vision')
    UNION ALL
    SELECT 'birth_date' WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = '__person' AND column_name = 'birth_date')
    UNION ALL
    SELECT 'death_date' WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = '__person' AND column_name = 'death_date')
    UNION ALL
    SELECT 'nationality' WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = '__person' AND column_name = 'nationality')
    UNION ALL
    SELECT 'sex' WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = '__person' AND column_name = 'sex')
) missing_check;
