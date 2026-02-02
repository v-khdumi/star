-- Script verificare spectacole și instituții noi
-- Data: 8 noiembrie 2025
-- Verificare: Centrul Replika și alte producții recent adăugate

-- ============================================
-- 1. VERIFICARE INSTITUȚIE "CENTRUL REPLIKA"
-- ============================================

-- Căutare instituție după nume
SELECT 
    id,
    name,
    type_id,
    city,
    founded_year,
    is_active,
    created_at,
    updated_at
FROM __institution 
WHERE name ILIKE '%Replika%'
ORDER BY id DESC;

-- Căutare variante posibile de nume
SELECT 
    id,
    name,
    type_id,
    city,
    is_active
FROM __institution 
WHERE name ILIKE '%centrul%' 
   OR name ILIKE '%replika%'
   OR name ILIKE '%replica%'
ORDER BY name;

-- ============================================
-- 2. VERIFICARE PRODUCȚII ASOCIATE
-- ============================================

-- Dacă instituția există, căutare producții
SELECT 
    p.id,
    p.title,
    p.title_ro,
    p.premiere_date,
    p.premiere_year,
    i.name as institution_name,
    p.is_active,
    p.created_at
FROM __production p
LEFT JOIN __institution i ON p.institution_id = i.id
WHERE i.name ILIKE '%Replika%'
ORDER BY p.created_at DESC
LIMIT 20;

-- ============================================
-- 3. VERIFICARE ULTIMELE PRODUCȚII ADĂUGATE
-- ============================================

-- Top 20 producții recent create
SELECT 
    p.id,
    p.title,
    p.title_ro,
    i.name as institution_name,
    i.city,
    p.premiere_date,
    p.premiere_year,
    p.is_active,
    p.created_at,
    p.updated_at
FROM __production p
LEFT JOIN __institution i ON p.institution_id = i.id
ORDER BY p.created_at DESC
LIMIT 20;

-- ============================================
-- 4. VERIFICARE ULTIMELE INSTITUȚII ADĂUGATE
-- ============================================

-- Top 20 instituții recent create
SELECT 
    id,
    name,
    city,
    county,
    type_id,
    founded_year,
    is_active,
    created_at,
    updated_at
FROM __institution
ORDER BY created_at DESC
LIMIT 20;

-- ============================================
-- 5. VERIFICARE PRODUCȚII INACTIVE
-- ============================================

-- Producții cu is_active = false (posibil filtrate)
SELECT 
    COUNT(*) as total_inactive,
    COUNT(CASE WHEN created_at > NOW() - INTERVAL '30 days' THEN 1 END) as recent_inactive
FROM __production
WHERE is_active = false OR is_active IS NULL;

-- Detalii producții inactive recente
SELECT 
    p.id,
    p.title,
    i.name as institution_name,
    p.is_active,
    p.created_at
FROM __production p
LEFT JOIN __institution i ON p.institution_id = i.id
WHERE (p.is_active = false OR p.is_active IS NULL)
  AND p.created_at > NOW() - INTERVAL '30 days'
ORDER BY p.created_at DESC
LIMIT 10;

-- ============================================
-- 6. VERIFICARE INSTITUȚII INACTIVE
-- ============================================

-- Instituții cu is_active = false
SELECT 
    COUNT(*) as total_inactive,
    COUNT(CASE WHEN created_at > NOW() - INTERVAL '30 days' THEN 1 END) as recent_inactive
FROM __institution
WHERE is_active = false OR is_active IS NULL;

-- Detalii instituții inactive recente
SELECT 
    id,
    name,
    city,
    is_active,
    created_at
FROM __institution
WHERE (is_active = false OR is_active IS NULL)
  AND created_at > NOW() - INTERVAL '30 days'
ORDER BY created_at DESC
LIMIT 10;

-- ============================================
-- 7. STATISTICI GENERALE
-- ============================================

-- Total producții și instituții
SELECT 
    'Productions' as entity,
    COUNT(*) as total,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active,
    COUNT(CASE WHEN is_active = false OR is_active IS NULL THEN 1 END) as inactive
FROM __production
UNION ALL
SELECT 
    'Institutions' as entity,
    COUNT(*) as total,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active,
    COUNT(CASE WHEN is_active = false OR is_active IS NULL THEN 1 END) as inactive
FROM __institution;

-- ============================================
-- 8. VERIFICARE PRODUCȚII FĂRĂ INSTITUȚIE
-- ============================================

-- Producții care nu au instituție asociată
SELECT 
    p.id,
    p.title,
    p.title_ro,
    p.premiere_date,
    p.institution_id,
    p.is_active,
    p.created_at
FROM __production p
WHERE p.institution_id IS NULL
ORDER BY p.created_at DESC
LIMIT 20;

-- ============================================
-- 9. CĂUTARE DUPĂ CUVINTE CHEIE
-- ============================================

-- Căutare în titluri de producții
SELECT 
    p.id,
    p.title,
    p.title_ro,
    i.name as institution_name,
    p.premiere_date,
    p.is_active
FROM __production p
LEFT JOIN __institution i ON p.institution_id = i.id
WHERE p.title ILIKE '%Replika%'
   OR p.title_ro ILIKE '%Replika%'
   OR i.name ILIKE '%Replika%'
ORDER BY p.created_at DESC;

-- ============================================
-- 10. VERIFICARE DATE PREMIERE RECENTE
-- ============================================

-- Producții cu premiere în ultimele 6 luni
SELECT 
    p.id,
    p.title,
    p.title_ro,
    i.name as institution_name,
    p.premiere_date,
    p.premiere_year,
    p.is_active,
    p.created_at
FROM __production p
LEFT JOIN __institution i ON p.institution_id = i.id
WHERE p.premiere_date >= CURRENT_DATE - INTERVAL '6 months'
   OR p.premiere_year >= EXTRACT(YEAR FROM CURRENT_DATE)
ORDER BY p.premiere_date DESC, p.premiere_year DESC
LIMIT 30;
