-- =====================================================
-- Add Missing Columns to __work Table
-- Date: 2025-11-10
-- =====================================================

-- Check if columns exist before adding them
DO $$ 
BEGIN
    -- Add subtitle column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='__work' AND column_name='subtitle') THEN
        ALTER TABLE __work ADD COLUMN subtitle TEXT;
        RAISE NOTICE 'Added column: subtitle';
    END IF;

    -- Add author_id column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='__work' AND column_name='author_id') THEN
        ALTER TABLE __work ADD COLUMN author_id UUID;
        RAISE NOTICE 'Added column: author_id';
    END IF;

    -- Add subgenre column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='__work' AND column_name='subgenre') THEN
        ALTER TABLE __work ADD COLUMN subgenre VARCHAR(255);
        RAISE NOTICE 'Added column: subgenre';
    END IF;

    -- Add pages column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='__work' AND column_name='pages') THEN
        ALTER TABLE __work ADD COLUMN pages INTEGER;
        RAISE NOTICE 'Added column: pages';
    END IF;

    -- Add creation_year column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='__work' AND column_name='creation_year') THEN
        ALTER TABLE __work ADD COLUMN creation_year INTEGER;
        RAISE NOTICE 'Added column: creation_year';
    END IF;

    -- Add first_performance_year column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='__work' AND column_name='first_performance_year') THEN
        ALTER TABLE __work ADD COLUMN first_performance_year INTEGER;
        RAISE NOTICE 'Added column: first_performance_year';
    END IF;

    -- Add scenes_count column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='__work' AND column_name='scenes_count') THEN
        ALTER TABLE __work ADD COLUMN scenes_count INTEGER;
        RAISE NOTICE 'Added column: scenes_count';
    END IF;

    -- Add characters_count column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='__work' AND column_name='characters_count') THEN
        ALTER TABLE __work ADD COLUMN characters_count INTEGER;
        RAISE NOTICE 'Added column: characters_count';
    END IF;

    -- Add duration_minutes column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='__work' AND column_name='duration_minutes') THEN
        ALTER TABLE __work ADD COLUMN duration_minutes INTEGER;
        RAISE NOTICE 'Added column: duration_minutes';
    END IF;

    -- Add city column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='__work' AND column_name='city') THEN
        ALTER TABLE __work ADD COLUMN city VARCHAR(255);
        RAISE NOTICE 'Added column: city';
    END IF;

    -- Add notes column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='__work' AND column_name='notes') THEN
        ALTER TABLE __work ADD COLUMN notes TEXT;
        RAISE NOTICE 'Added column: notes';
    END IF;

    -- Add reception_impact column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='__work' AND column_name='reception_impact') THEN
        ALTER TABLE __work ADD COLUMN reception_impact TEXT;
        RAISE NOTICE 'Added column: reception_impact';
    END IF;

    -- Add notable_quotes column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='__work' AND column_name='notable_quotes') THEN
        ALTER TABLE __work ADD COLUMN notable_quotes TEXT;
        RAISE NOTICE 'Added column: notable_quotes';
    END IF;

    -- Add reviews column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='__work' AND column_name='reviews') THEN
        ALTER TABLE __work ADD COLUMN reviews TEXT;
        RAISE NOTICE 'Added column: reviews';
    END IF;

    -- Add show_ai_search column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='__work' AND column_name='show_ai_search') THEN
        ALTER TABLE __work ADD COLUMN show_ai_search BOOLEAN DEFAULT FALSE;
        RAISE NOTICE 'Added column: show_ai_search';
    END IF;

END $$;

-- Verify all columns were added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = '__work' 
ORDER BY ordinal_position;
