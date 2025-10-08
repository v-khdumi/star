# 🚀 Migrare Imagini SSH -> PostgreSQL - Ghid Rapid

## Prezentare Generală

Acest set de scripturi copiază imaginile din serverul SSH (`194.102.35.244:/media/d/DATA/`) către baza de date PostgreSQL `REDACTED_v2`.

**Fișierele originale rămân intacte pe server (COPY, nu MOVE)!**

---

## 📋 Checklist Înainte de Migrare

- [ ] Node.js instalat (v14+)
- [ ] Acces SSH la server (user: `padure`, port: `32122`)
- [ ] Acces PostgreSQL la `REDACTED_v2`
- [ ] Backup baza de date (RECOMANDAT)

---

## 🧪 OPȚIUNEA 1: Testare (RECOMANDAT PRIMA DATĂ)

### Testează pe 2 imagini per tip:

```powershell
# Navigare la directorul frontend
cd C:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend

# Setare parolă SSH
$env:SSH_PASSWORD = "REDACTED"

# Instalare dependențe (dacă e necesar)
npm install ssh2 pg

# Rulare test
node scripts/test-migrate-images.js
```

**SAU** folosește scriptul PowerShell interactiv:

```powershell
cd C:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend
.\scripts\test-migrate-images.ps1
```

**Ce face**: Procesează maxim 2 imagini pentru fiecare tip (institutions, persons, productions, works).

---

## 🚀 OPȚIUNEA 2: Migrare Completă

### Metodă A: Script PowerShell Interactiv (CEL MAI UȘOR)

```powershell
cd C:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend
.\scripts\migrate-images.ps1
```

**Avantaje**:
- Ghidare pas cu pas
- Cere parola interactiv
- Verificări automate
- Raportare colorată

### Metodă B: Script Node.js Direct

```powershell
# Setare parolă
$env:SSH_PASSWORD = "REDACTED"

# Rulare
node scripts/migrate-images-from-ssh.js
```

---

## 📁 Structura Așteptată pe Server

```
/media/d/DATA/
├── institutions/
│   ├── institution_1.jpg      ← ID-ul trebuie în nume
│   ├── institution_2.png
│   └── ...
├── persons/
│   ├── person_100.jpg
│   ├── person_101.png
│   └── ...
├── productions/
│   ├── production_500.jpg
│   └── ...
└── works/
    ├── work_1000.jpg
    └── ...
```

**IMPORTANT**: Fișierele trebuie să conțină ID-ul entității în nume!
- ✅ `institution_123.jpg`
- ✅ `person-456.png`
- ✅ `prod_789.jpeg`
- ❌ `random_image.jpg` (nu se va putea procesa)

---

## 📊 Ce Tabele Sunt Afectate

- `directus_files` - Metadate imagini
- `__institution_image` - Asocieri imagini-instituții
- `__person_image` - Asocieri imagini-persoane
- `__production_image` - Asocieri imagini-producții
- `__work_image` - Asocieri imagini-lucrări

---

## ✅ Verificare Rezultate

După migrare, verifică în aplicație:

1. **Pagini de detaliu**:
   - Accesează o instituție/persoană/producție/lucrare
   - Verifică că imaginile apar în galerie

2. **API Endpoints**:
   ```
   GET /api/images/gallery/institution/:id
   GET /api/images/gallery/person/:id
   GET /api/images/gallery/production/:id
   GET /api/images/gallery/work/:id
   ```

3. **Direct în PostgreSQL**:
   ```sql
   -- Verifică câte imagini au fost adăugate
   SELECT COUNT(*) FROM directus_files WHERE description LIKE 'Migrat din server SSH%';
   
   -- Verifică asocierile
   SELECT COUNT(*) FROM __institution_image;
   SELECT COUNT(*) FROM __person_image;
   SELECT COUNT(*) FROM __production_image;
   SELECT COUNT(*) FROM __work_image;
   ```

---

## 🔧 Troubleshooting Rapid

### Eroare: "Parola SSH nu este setată"
```powershell
$env:SSH_PASSWORD = "parola_ta"
```

### Eroare: "ssh2 module not found"
```powershell
npm install ssh2 pg
```

### Eroare: "ECONNREFUSED" (SSH sau PostgreSQL)
- Verifică că serverele rulează
- Verifică credențialele
- Verifică firewall-ul

### Warning: "Nu s-a putut extrage ID"
- Verifică numele fișierului
- Trebuie să conțină ID-ul: `entity_123.jpg`

### Warning: "Entitatea nu există în baza de date"
- ID-ul din numele fișierului nu corespunde cu o entitate reală
- Creează entitatea sau redenumește fișierul

---

## 📚 Documentație Completă

Pentru detalii complete, vezi:
- `MIGRATE-IMAGES-README.md` - Documentație detaliată
- `migrate-images-from-ssh.js` - Scriptul principal (comentat)
- `test-migrate-images.js` - Script de test

---

## ⚡ Scurtături

```powershell
# Test rapid (2 imagini/tip)
$env:SSH_PASSWORD="parola"; node scripts/test-migrate-images.js

# Migrare completă (interactiv)
.\scripts\migrate-images.ps1

# Migrare completă (direct)
$env:SSH_PASSWORD="parola"; node scripts/migrate-images-from-ssh.js
```

---

## 📞 Suport

Pentru probleme sau întrebări:
1. Consultă `MIGRATE-IMAGES-README.md`
2. Verifică outputul pentru erori specifice
3. Contactează administratorul

---

**IMPORTANT**: Fă backup la baza de date înainte de migrare!

```bash
pg_dump -h 194.102.35.244 -p 5432 -U REDACTED -d REDACTED_v2 > backup.sql
```
