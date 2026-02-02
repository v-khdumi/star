-- SQL script to optimize database performance for institutions
-- Run this in PostgreSQL to add indexes

-- Index for production -> institution lookups (most important)
CREATE INDEX IF NOT EXISTS idx_production_institution_id 
ON __production(institution_id);

-- Index for production -> work lookups
CREATE INDEX IF NOT EXISTS idx_production_work_id 
ON __production(work_id);

-- Index for person -> institution lookups
CREATE INDEX IF NOT EXISTS idx_person_institution_id 
ON __person(institution_id);

-- Index for institution name searches
CREATE INDEX IF NOT EXISTS idx_institution_name 
ON __institution(name);

-- Index for institution city searches
CREATE INDEX IF NOT EXISTS idx_institution_city 
ON __institution(city);

-- Composite index for production ordering
CREATE INDEX IF NOT EXISTS idx_production_institution_year 
ON __production(institution_id, premiere_year DESC NULLS LAST);

-- Analyze tables to update statistics
ANALYZE __production;
ANALYZE __institution;
ANALYZE __person;

-- Show existing indexes
SELECT 
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public' 
AND tablename IN ('__production', '__institution', '__person')
ORDER BY tablename, indexname;
