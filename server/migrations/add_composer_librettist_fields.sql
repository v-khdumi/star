-- SQL Script pentru adăugare câmpuri Muzică și Libret în tabelul __work

-- Adăugare câmpuri pentru opere muzicale
ALTER TABLE __work ADD COLUMN IF NOT EXISTS composer VARCHAR(255);
ALTER TABLE __work ADD COLUMN IF NOT EXISTS librettist VARCHAR(255);

-- Adăugare index pentru performanță
CREATE INDEX IF NOT EXISTS idx_work_composer ON __work(composer);
CREATE INDEX IF NOT EXISTS idx_work_librettist ON __work(librettist);

-- Verificare câmpuri adăugate
SELECT column_name, data_type, character_maximum_length
FROM information_schema.columns
WHERE table_name = '__work' 
AND column_name IN ('composer', 'librettist');

-- Verificare date existente pentru opere muzicale (category Muzică/Operă)
SELECT w.id, w.name_ro, w.name_original, wc.name as category, w.author, w.composer, w.librettist
FROM __work w
LEFT JOIN __work_category wc ON w.category_id = wc.id
WHERE wc.name ILIKE '%muzic%' OR wc.name ILIKE '%oper%'
ORDER BY w.name_ro
LIMIT 20;

-- Verificare date eronate: Traviata cu Eminescu
SELECT w.id, w.name_ro, w.name_original, wc.name as category,
       p.id as person_id, p.first_name, p.last_name, wa.role
FROM __work w
LEFT JOIN __work_category wc ON w.category_id = wc.id
LEFT JOIN __work_author wa ON w.id = wa.work_id  
LEFT JOIN __person p ON wa.author_id = p.id
WHERE w.name_ro ILIKE '%traviata%' OR w.name_original ILIKE '%traviata%';
