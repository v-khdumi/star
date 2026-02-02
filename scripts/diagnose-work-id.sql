-- ========================================
-- DIAGNOSTIC COMPLET: PostgreSQL __work ID Generation
-- ========================================
-- Data: 10 noiembrie 2025
-- Scop: Identificare problema cu id = null la INSERT
-- Rulează acest script în psql conectat prin SSH
-- ========================================

\echo '========================================'
\echo '1. STRUCTURA TABELULUI __work'
\echo '========================================'
\d __work

\echo ''
\echo '========================================'
\echo '2. CONFIGURAȚIA COLOANEI id'
\echo '========================================'
SELECT 
    column_name, 
    column_default, 
    data_type, 
    is_nullable,
    character_maximum_length
FROM information_schema.columns 
WHERE table_name = '__work' 
  AND column_name = 'id';

\echo ''
\echo '========================================'
\echo '3. SECVENȚE DISPONIBILE (like %work%)'
\echo '========================================'
SELECT 
    schemaname, 
    sequencename, 
    last_value, 
    start_value, 
    increment_by
FROM pg_sequences
WHERE sequencename LIKE '%work%';

\echo ''
\echo '========================================'
\echo '4. TOATE SECVENȚELE DIN BAZA DE DATE'
\echo '========================================'
SELECT 
    c.relname AS sequence_name,
    n.nspname AS schema_name
FROM pg_class c
JOIN pg_namespace n ON c.relnamespace = n.oid
WHERE c.relkind = 'S'
ORDER BY c.relname;

\echo ''
\echo '========================================'
\echo '5. OWNERSHIP SECVENȚĂ → TABEL'
\echo '========================================'
SELECT 
    d.refobjid::regclass AS table_name,
    a.attname AS column_name,
    c.relname AS sequence_name,
    c.oid AS sequence_oid
FROM pg_depend d
JOIN pg_class c ON c.oid = d.objid
JOIN pg_attribute a ON a.attrelid = d.refobjid AND a.attnum = d.refobjsubid
WHERE d.classid = 'pg_class'::regclass
  AND c.relkind = 'S'
  AND d.refobjid = '__work'::regclass;

\echo ''
\echo '========================================'
\echo '6. VERIFICARE PRIMARY KEY'
\echo '========================================'
SELECT 
    conname AS constraint_name,
    contype AS constraint_type,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = '__work'::regclass;

\echo ''
\echo '========================================'
\echo '7. VALOAREA CURENTĂ ȘI MAX ID'
\echo '========================================'
-- Număr total de lucrări
SELECT COUNT(*) AS total_works FROM __work;

-- ID maxim existent
SELECT MAX(id) AS max_id FROM __work;

-- Ultimele 5 lucrări (pentru verificare)
SELECT id, name_ro, created_at 
FROM __work 
ORDER BY created_at DESC NULLS LAST
LIMIT 5;

\echo ''
\echo '========================================'
\echo '8. TEST GENERARE ID (DACĂ SECVENȚA EXISTĂ)'
\echo '========================================'
\echo 'Încearcă: SELECT nextval(''__work_id_seq'');'
\echo 'Dacă secvența nu există, vei primi eroare.'
\echo ''

-- Uncomment pentru test (doar dacă secvența există):
-- SELECT nextval('__work_id_seq') AS next_id;

\echo ''
\echo '========================================'
\echo '9. INFORMAȚII VERSIUNE POSTGRESQL'
\echo '========================================'
SELECT version();

\echo ''
\echo '========================================'
\echo 'DIAGNOSTIC COMPLET!'
\echo '========================================'
\echo ''
\echo 'INTERPRETARE REZULTATE:'
\echo '----------------------'
\echo ''
\echo 'Cazul A: Secvența există (__work_id_seq apare în listă)'
\echo '  → Verifică dacă este atașată la __work.id (Secțiunea 5)'
\echo '  → Dacă NU apare în Secțiunea 5 → Rulează FIX-A.sql'
\echo ''
\echo 'Cazul B: Secvența NU există (lista goală în Secțiunea 3)'
\echo '  → Trebuie creată secvența'
\echo '  → Rulează FIX-B.sql'
\echo ''
\echo 'Cazul C: column_default este NULL (Secțiunea 2)'
\echo '  → Coloana id nu are DEFAULT value'
\echo '  → Secvența poate exista dar nu e configurată'
\echo '  → Rulează FIX-A.sql'
\echo ''
\echo 'După identificare, rulează script-ul corespunzător:'
\echo '  - FIX-A: Atașează secvența existentă'
\echo '  - FIX-B: Creează și configurează secvență nouă'
\echo '========================================'
