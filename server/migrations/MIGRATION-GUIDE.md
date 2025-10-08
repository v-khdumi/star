# Ghid Migrare Imagini din Tomcat în PostgreSQL

## 📋 Prezentare

Acest script migrează imaginile din `/media/d/DATA/` de pe serverul Tomcat în baza de date PostgreSQL `REDACTED_v2` și le face vizibile în galeriile aplicației.

---

## 🎯 Ce Face Scriptul

1. **Conectează** la serverul Tomcat (194.102.35.244:8080)
2. **Listează** toate imaginile din `/media/d/DATA/`
3. **Identifică** entitatea asociată fiecărei imagini
4. **Inserează** imaginile în tabelul `gallery_images`
5. **Raportează** statistici detaliate

---

## 🚀 Rulare Rapidă

### Pas 1: Instalează dependențele

```powershell
cd server\migrations
npm install axios pg
```

### Pas 2: Rulează migrarea automată

```powershell
node migrate-tomcat-images.js
```

---

## 📊 Pattern-uri de Identificare

Scriptul identifică automat entitățile folosind următoarele pattern-uri în numele fișierului:

### Pattern 1: `entityType_entityId_description.ext`
```
production_123_poster.jpg       → Production ID 123
person_456_portrait.jpg         → Person ID 456
work_789_cover.jpg              → Work ID 789
institution_012_logo.jpg        → Institution ID 012
```

### Pattern 2: `id_description.ext`
```
123_image.jpg                   → Caută în toate tabelele pentru ID 123
```

### Pattern 3: Căutare în production_images
Dacă nu găsește pattern-uri, caută în tabela `production_images` după URL.

---

## 🔧 Migrare Manuală

Dacă pattern-urile automate nu funcționează, poți specifica manual asocierile:

### Creează un fișier `manual-mappings.js`:

```javascript
const { migrateSpecificImages } = require('./migrate-tomcat-images');

const mappings = [
  {
    filename: '000b530720c75f1ed fb15be7c83bb944.tif',
    entityType: 'production',
    entityId: 1,
    metadata: {
      title: 'Poster principal',
      description: 'Posterul producției X',
      is_main: true,
      display_order: 0
    }
  },
  {
    filename: '00a5e0bb966749ff9638b576d11b85ca.tif',
    entityType: 'person',
    entityId: 42,
    metadata: {
      title: 'Portret',
      description: 'Fotografie de profil',
      is_main: false,
      display_order: 1
    }
  },
  // ... mai multe mapări
];

migrateSpecificImages(mappings)
  .then(() => console.log('✅ Migrare manuală completă!'))
  .catch(err => console.error('❌ Eroare:', err));
```

### Rulează migrarea manuală:

```powershell
node manual-mappings.js
```

---

## 📁 Structura Tabelului `gallery_images`

```sql
CREATE TABLE gallery_images (
  id SERIAL PRIMARY KEY,
  entity_type VARCHAR(50) NOT NULL,      -- 'production', 'person', 'work', 'institution'
  entity_id INTEGER NOT NULL,             -- ID-ul entității
  filename VARCHAR(255) NOT NULL,         -- Numele fișierului
  url TEXT,                               -- URL complet către imagine
  title VARCHAR(255),                     -- Titlu imagine
  description TEXT,                       -- Descriere
  display_order INTEGER DEFAULT 0,        -- Ordine afișare
  is_main BOOLEAN DEFAULT false,          -- Imagine principală?
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_gallery_entity ON gallery_images(entity_type, entity_id);
CREATE INDEX idx_gallery_filename ON gallery_images(filename);
```

---

## 🔍 Verificare După Migrare

### Verifică imaginile migrate:

```sql
-- Total imagini migrate
SELECT entity_type, COUNT(*) as total
FROM gallery_images
GROUP BY entity_type;

-- Imagini pentru o producție specifică
SELECT *
FROM gallery_images
WHERE entity_type = 'production' AND entity_id = 123;

-- Imagini principale
SELECT entity_type, entity_id, filename, title
FROM gallery_images
WHERE is_main = true;
```

### Testează în aplicație:

1. Deschide o producție: `http://localhost:3001/spectacole/[id]`
2. Click pe tab "Galerie"
3. Verifică dacă imaginile apar

---

## ⚠️ Troubleshooting

### Problema: Nu se listează imaginile din Tomcat

**Verifică:**
1. URL-ul Tomcat este accesibil: `http://194.102.35.244:8080/media/d/DATA/`
2. Credențialele sunt corecte: `tomcat-performing-arts` / `REDACTED`
3. Directorul permite listare (directory browsing enabled)

**Soluție alternativă:**
Dacă Tomcat nu permite listare automată, creează un fișier cu lista:

```powershell
# Pe serverul Tomcat, rulează:
ls /media/d/DATA/ > image-list.txt

# Apoi modifică scriptul să citească din acest fișier
```

### Problema: Imaginile nu apar în aplicație

**Verifică:**
1. Component `UnifiedGallery` e inclus în pagină
2. API endpoint `/images/gallery/{entityType}/{entityId}` funcționează
3. Imaginile au `entity_type` și `entity_id` corect

**Test API:**
```powershell
curl http://localhost:3002/api/images/gallery/production/123
```

### Problema: Erori de permisiuni PostgreSQL

```sql
-- Acordă permisiuni utilizatorului
GRANT ALL PRIVILEGES ON TABLE gallery_images TO REDACTED;
GRANT USAGE, SELECT ON SEQUENCE gallery_images_id_seq TO REDACTED;
```

---

## 🎨 Integrare în Aplicație

Imaginile migrate vor apărea automat în galeriile aplicației:

### Productions
```
http://localhost:3001/spectacole/[id]
→ Tab "Galerie"
```

### Persons
```
http://localhost:3001/persoane/[id]
→ Tab "Galerie"
```

### Works
```
http://localhost:3001/lucrari/[id]
→ Tab "Galerie"
```

### Institutions
```
http://localhost:3001/institutii/[id]
→ Tab "Galerie"
```

---

## 📈 Statistici Migrare

Scriptul va afișa:

```
📊 RAPORT FINAL MIGRARE
============================================================
📁 Total imagini: 150
✅ Migrate cu succes: 120
⏭️  Skipped (existente): 25
❌ Eșuate: 5
============================================================
```

---

## 🔄 Re-rulare Sigură

Scriptul este **idempotent** - poți să-l rulezi de multe ori:
- Verifică dacă imaginea există deja
- Nu creează duplicate
- Skip imagini deja migrate

---

## 📝 Note Importante

1. **URL-uri vs Binary Data**: Scriptul stochează doar URL-urile către imagini, NU binary data. Imaginile rămân pe serverul Tomcat.

2. **Performance**: Scriptul adaugă o pauză de 100ms între imagini pentru a nu suprasolicita serverul.

3. **Backup**: Înainte de migrare, fă backup la baza de date:
   ```sql
   pg_dump -h 194.102.35.244 -U REDACTED REDACTED_v2 > backup.sql
   ```

4. **Rollback**: Pentru a șterge imaginile migrate:
   ```sql
   DELETE FROM gallery_images WHERE description LIKE 'Migrat din Tomcat:%';
   ```

---

## 🆘 Suport

În caz de probleme:
1. Verifică logs: `console.log` în script
2. Testează conexiunile separat
3. Rulează migrare manuală pentru imagini critice
4. Contactează echipa de dezvoltare

---

**Autor**: Migrare automată Tomcat → PostgreSQL  
**Data**: 2025-01-05  
**Versiune**: 1.0.0
