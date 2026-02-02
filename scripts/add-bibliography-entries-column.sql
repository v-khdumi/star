-- Migration: Add bibliography_entries column to __production table
-- This stores structured bibliography data as JSON array

-- Add the column
ALTER TABLE __production 
ADD COLUMN IF NOT EXISTS bibliography_entries JSONB;

-- Add comment explaining the structure
COMMENT ON COLUMN __production.bibliography_entries IS 'Structured bibliography entries as JSON array. Each entry contains: article_title, publication_title, author, year, link';

-- Create an index for better JSON query performance (optional but recommended)
CREATE INDEX IF NOT EXISTS idx_production_bibliography_entries 
ON __production USING gin (bibliography_entries);

-- Example of expected data structure:
-- [
--   {
--     "id": 1234567890,
--     "article_title": "Recenzie spectacol",
--     "publication_title": "Revista de Teatru",
--     "author": "Ion Popescu",
--     "year": "2024",
--     "link": "https://..."
--   }
-- ]
