-- Create normalize_text function for PostgreSQL
-- This function removes diacritics from Romanian text for better search capabilities

CREATE OR REPLACE FUNCTION normalize_text(input_text TEXT)
RETURNS TEXT AS $$
BEGIN
  IF input_text IS NULL THEN
    RETURN NULL;
  END IF;
  
  RETURN LOWER(
    TRANSLATE(
      input_text,
      'ĂăÂâÎîȘșŞşȚțŢţÀàÁáÄäÇçÈèÉéËëÌìÍíÏïÑñÒòÓóÖöÙùÚúÜüÝýĄąĆćĘęŁłŃńŚśŹźŻż',
      'aaaaiissssttoaaaaaacceeeeiiiinnooooouuuuraaaccelnsszz'
    )
  );
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Test the function
-- SELECT normalize_text('Încercăm să normalizăm această propoziție cu diacritice: ăâîșțĂÂÎȘȚ');

-- Create an index for better performance on common search fields (optional)
-- You can uncomment these if you want to create indexes for normalized text searches
-- CREATE INDEX IF NOT EXISTS idx_production_title_normalized ON __production (normalize_text(title));
-- CREATE INDEX IF NOT EXISTS idx_work_name_normalized ON __work (normalize_text(name_ro));
-- CREATE INDEX IF NOT EXISTS idx_person_name_normalized ON __person (normalize_text(first_name || ' ' || last_name));
-- CREATE INDEX IF NOT EXISTS idx_institution_name_normalized ON __institution (normalize_text(name));
