-- Migration: Add indexes to improve pagination performance for large offsets
-- Created: 2024-11-28
-- Purpose: Speed up production queries, especially for high page numbers

-- Index for title-based sorting (most common sort)
CREATE INDEX IF NOT EXISTS idx_production_title_sort 
ON __production (COALESCE(title, title_ro) NULLS LAST, id);

-- Index for premiere date sorting (chronological sorting)
CREATE INDEX IF NOT EXISTS idx_production_premiere_year 
ON __production (premiere_year DESC NULLS LAST, premiere_month DESC NULLS LAST, id DESC);

-- Index for recently added sorting
CREATE INDEX IF NOT EXISTS idx_production_created 
ON __production (created_at DESC NULLS LAST, id DESC);

-- Index for institution filtering (common filter)
CREATE INDEX IF NOT EXISTS idx_production_institution 
ON __production (institution_id);

-- Index for status (if used for filtering)
CREATE INDEX IF NOT EXISTS idx_production_status 
ON __production (status);

-- Combined index for common query pattern (institution + title sort)
CREATE INDEX IF NOT EXISTS idx_production_inst_title 
ON __production (institution_id, COALESCE(title, title_ro) NULLS LAST);

-- Index on production_image for batch loading
CREATE INDEX IF NOT EXISTS idx_production_image_production 
ON __production_image (production_id, "rank" DESC NULLS LAST, id);

-- Analyze the table to update statistics
ANALYZE __production;
ANALYZE __production_image;

-- Show existing indexes for verification
SELECT 
    indexname,
    tablename,
    indexdef
FROM pg_indexes
WHERE tablename IN ('__production', '__production_image')
ORDER BY tablename, indexname;
