-- Add tableaux column to __production table
-- Date: November 23, 2025
-- Purpose: Support production structure details (tableaux/scenes)

-- Add tableaux column if it doesn't exist
ALTER TABLE __production 
ADD COLUMN IF NOT EXISTS tableaux VARCHAR(50);

-- Add comment for documentation
COMMENT ON COLUMN __production.tableaux IS 'Number of tableaux or scenes in the production';

-- Verify the column was added
SELECT column_name, data_type, character_maximum_length
FROM information_schema.columns
WHERE table_name = '__production' 
  AND column_name IN ('acts', 'tableaux')
ORDER BY ordinal_position;
