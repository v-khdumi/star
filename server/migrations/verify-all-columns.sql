-- ==========================================
-- VERIFY ALL DATABASE COLUMNS FOR EDIT FORMS
-- ==========================================
-- This script checks if all required columns exist in tables
-- based on the edit forms used in the application

-- Check __production table columns
SELECT 
    'PRODUCTION TABLE' as check_type,
    CASE 
        WHEN COUNT(*) > 0 THEN '✅ EXISTS'
        ELSE '❌ MISSING'
    END as status,
    'title' as column_name
FROM information_schema.columns 
WHERE table_name = '__production' AND column_name = 'title'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'title_ro' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'title_ro'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'title_en' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'title_en'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'name_original' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'name_original'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'name_ro' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'name_ro'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'description' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'description'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'description_en' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'description_en'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'notes' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'notes'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'notes_en' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'notes_en'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'premiere_date' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'premiere_date'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'premiere_year' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'premiere_year'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'category_id' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'category_id'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'genre_id' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'genre_id'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'type_id' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'type_id'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'work_id' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'work_id'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'institution_id' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'institution_id'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'acts' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'acts'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'hours' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'hours'
UNION ALL
SELECT 'PRODUCTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'minutes' FROM information_schema.columns WHERE table_name = '__production' AND column_name = 'minutes'

UNION ALL

-- Check __work table columns
SELECT 'WORK TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'name_original' FROM information_schema.columns WHERE table_name = '__work' AND column_name = 'name_original'
UNION ALL
SELECT 'WORK TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'name_ro' FROM information_schema.columns WHERE table_name = '__work' AND column_name = 'name_ro'
UNION ALL
SELECT 'WORK TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'description' FROM information_schema.columns WHERE table_name = '__work' AND column_name = 'description'
UNION ALL
SELECT 'WORK TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'description_en' FROM information_schema.columns WHERE table_name = '__work' AND column_name = 'description_en'
UNION ALL
SELECT 'WORK TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'short_desc' FROM information_schema.columns WHERE table_name = '__work' AND column_name = 'short_desc'
UNION ALL
SELECT 'WORK TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'short_desc_en' FROM information_schema.columns WHERE table_name = '__work' AND column_name = 'short_desc_en'
UNION ALL
SELECT 'WORK TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'category_id' FROM information_schema.columns WHERE table_name = '__work' AND column_name = 'category_id'
UNION ALL
SELECT 'WORK TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'country_id' FROM information_schema.columns WHERE table_name = '__work' AND column_name = 'country_id'

UNION ALL

-- Check __person table columns
SELECT 'PERSON TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'first_name' FROM information_schema.columns WHERE table_name = '__person' AND column_name = 'first_name'
UNION ALL
SELECT 'PERSON TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'last_name' FROM information_schema.columns WHERE table_name = '__person' AND column_name = 'last_name'
UNION ALL
SELECT 'PERSON TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'biography' FROM information_schema.columns WHERE table_name = '__person' AND column_name = 'biography'
UNION ALL
SELECT 'PERSON TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'biography_en' FROM information_schema.columns WHERE table_name = '__person' AND column_name = 'biography_en'
UNION ALL
SELECT 'PERSON TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'notes' FROM information_schema.columns WHERE table_name = '__person' AND column_name = 'notes'
UNION ALL
SELECT 'PERSON TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'notes_en' FROM information_schema.columns WHERE table_name = '__person' AND column_name = 'notes_en'
UNION ALL
SELECT 'PERSON TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'birth_date' FROM information_schema.columns WHERE table_name = '__person' AND column_name = 'birth_date'
UNION ALL
SELECT 'PERSON TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'death_date' FROM information_schema.columns WHERE table_name = '__person' AND column_name = 'death_date'
UNION ALL
SELECT 'PERSON TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'sex' FROM information_schema.columns WHERE table_name = '__person' AND column_name = 'sex'
UNION ALL
SELECT 'PERSON TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'nationality' FROM information_schema.columns WHERE table_name = '__person' AND column_name = 'nationality'

UNION ALL

-- Check __institution table columns
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'name' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'name'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'name_en' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'name_en'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'type_id' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'type_id'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'address' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'address'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'city' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'city'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'county' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'county'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'postal_code' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'postal_code'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'telephone' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'telephone'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'email' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'email'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'website' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'website'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'facebook_url' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'facebook_url'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'description' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'description'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'history' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'history'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'mission' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'mission'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'vision' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'vision'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'awards' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'awards'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'notable_productions' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'notable_productions'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'activities' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'activities'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'achievements' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'achievements'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'narrative' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'narrative'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'narrative_en' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'narrative_en'
UNION ALL
SELECT 'INSTITUTION TABLE', CASE WHEN COUNT(*) > 0 THEN '✅ EXISTS' ELSE '❌ MISSING' END, 'founded_year' FROM information_schema.columns WHERE table_name = '__institution' AND column_name = 'founded_year'

ORDER BY check_type, column_name;
