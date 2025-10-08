# Migrare Imagini din SSH către PostgreSQL

## Descriere

Acest script copiază imaginile asociate cu entitățile (institutions, persons, productions, works) din directorul `/media/d/DATA/` de pe serverul SSH către baza de date PostgreSQL `REDACTED_v2`.

**IMPORTANT**: Fișierele originale rămân intacte pe server (operațiune de COPY, nu MOVE).

## Prerequisite

1. **Node.js** instalat (versiunea 14 sau mai nouă)
2. **Dependențe NPM**:
   ```powershell
   npm install ssh2 pg
   ```

## Structura Directoarelor pe Server SSH

Scriptul se așteaptă la următoarea structură pe serverul SSH:

```
/media/d/DATA/
├── institutions/
│   ├── institution_1.jpg
│   ├── institution_2.png
│   └── ...
├── persons/
│   ├── person_100.jpg
│   ├── person_101.png
│   └── ...
├── productions/
│   ├── production_500.jpg
│   ├── production_501.png
│   └── ...
└── works/
    ├── work_1000.jpg
    ├── work_1001.png
    └── ...
```

**Convenție de denumire**: Fișierele trebuie să conțină ID-ul entității în nume (ex: `institution_123.jpg`, `person-456.png`).

## Configurare

### 1. Setare Parolă SSH

Scriptul necesită parola pentru serverul SSH. Setează-o ca variabilă de mediu:

```powershell
$env:SSH_PASSWORD = "REDACTED"
```

**SAU** modifică direct în script linia:
```javascript
password: process.env.SSH_PASSWORD || 'REDACTED',
```

### 2. Verificare Configurații

Verifică că următoarele configurații sunt corecte în script:

```javascript
// SSH
const SSH_CONFIG = {
  host: '194.102.35.244',
  port: 32122,
  username: 'padure',
  password: process.env.SSH_PASSWORD
};

// PostgreSQL
const PG_CONFIG = {
  host: '194.102.35.244',
  port: 5432,
  database: 'REDACTED_v2',
  user: 'REDACTED',
  password: 'REDACTED',
  ssl: false
};
```

## Rulare Script

### Pas 1: Navigare la Directorul Corect

```powershell
cd C:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend
```

### Pas 2: Instalare Dependențe (dacă nu sunt instalate)

```powershell
npm install ssh2 pg
```

### Pas 3: Setare Parolă SSH

```powershell
$env:SSH_PASSWORD = "parola_ta"
```

### Pas 4: Rulare Script

```powershell
node scripts/migrate-images-from-ssh.js
```

## Ce Face Scriptul

1. **Conectare SSH**: Se conectează la serverul `194.102.35.244:32122`
2. **Conectare PostgreSQL**: Se conectează la baza de date `REDACTED_v2`
3. **Scanare Directoare**: Scanează directoarele pentru fiecare tip de entitate
4. **Procesare Imagini**:
   - Citește fișierul de pe SSH
   - Extrage ID-ul entității din numele fișierului
   - Verifică dacă entitatea există în baza de date
   - Salvează imaginea în tabela `directus_files`
   - Creează asocierea în tabela corespunzătoare (`__institution_image`, `__person_image`, etc.)
5. **Raportare**: Afișează statistici despre migrare

## Tabele Afectate

Scriptul va insera date în următoarele tabele PostgreSQL:

- `directus_files` - Stochează metadatele imaginilor
- `__institution_image` - Asocieri imagini-instituții
- `__person_image` - Asocieri imagini-persoane
- `__production_image` - Asocieri imagini-producții
- `__work_image` - Asocieri imagini-lucrări

## Gestionarea Duplicatelor

- **Verificare Existență**: Scriptul verifică dacă imaginea există deja în `directus_files` folosind hash MD5
- **Skip Duplicates**: Dacă imaginea există deja, va fi omisă
- **Asocieri Multiple**: O imagine poate fi asociată cu multiple entități

## Exemplu de Output

```
🚀 Începere migrare imagini...

🔌 Conectare la serverul SSH...
✅ Conectat la SSH cu succes!
🔌 Conectare la PostgreSQL...
✅ Conectat la PostgreSQL cu succes!

📁 Procesare director: /media/d/DATA/institutions

📸 Procesare: institution_1.jpg (institutions)
📥 Citire fișier de pe SSH...
✅ Fișier citit: 45821 bytes
✅ Imagine salvată în directus_files: institution_1.jpg (ID: abc123...)
✅ Imagine asociată cu institutions 1
✅ Succes: institution_1.jpg -> institutions 1

...

============================================================
📊 STATISTICI FINALE:
============================================================
✅ Procesate:   156
✅ Succese:     142
❌ Eșecuri:     8
⏭️ Omise:       6

Pe tip de entitate:
  🏛️ Institutions: 45
  👤 Persons:      67
  🎭 Productions:  23
  📚 Works:        7
============================================================
```

## Troubleshooting

### Eroare: "Parola SSH nu este setată"

```
❌ Eroare: Parola SSH nu este setată!
```

**Soluție**: Setează variabila de mediu `SSH_PASSWORD` sau modifică scriptul.

### Eroare: "ECONNREFUSED" (PostgreSQL)

```
❌ Eroare conectare PostgreSQL: ECONNREFUSED
```

**Soluție**: 
- Verifică că PostgreSQL rulează pe `194.102.35.244:5432`
- Verifică credențialele de conectare
- Verifică reguli firewall

### Eroare: "ECONNREFUSED" (SSH)

```
❌ Eroare SSH: ECONNREFUSED
```

**Soluție**:
- Verifică că serverul SSH este accesibil pe `194.102.35.244:32122`
- Verifică username/password
- Verifică reguli firewall

### Warning: "Entitatea X cu ID Y nu există"

```
⚠️ Entitatea institutions cu ID 999 nu există în baza de date
```

**Soluție**: 
- Imaginea nu poate fi asociată deoarece entitatea nu există
- Verifică ID-ul în numele fișierului
- Creează entitatea în baza de date sau renumește fișierul

### Warning: "Nu s-a putut extrage ID din numele fișierului"

```
⚠️ Nu s-a putut extrage ID din numele fișierului: random_image.jpg
```

**Soluție**: Redenumește fișierul pentru a include ID-ul entității (ex: `institution_123.jpg`).

## Testare pe o Mostră Mică

Pentru a testa scriptul pe câteva imagini înainte de migrarea completă, poți modifica scriptul temporar pentru a limita numărul de fișiere procesate:

```javascript
const files = await this.listSSHDirectory(remotePath);
const limitedFiles = files.slice(0, 5); // Procesează doar primele 5 imagini
```

## Backup

**RECOMANDARE**: Înainte de a rula scriptul, fă un backup al bazei de date:

```bash
pg_dump -h 194.102.35.244 -p 5432 -U REDACTED -d REDACTED_v2 > backup_before_migration.sql
```

## Vizibilitate în Aplicație

După migrare, imaginile vor fi vizibile automat în aplicație:
- În paginile de detaliu ale entităților
- În galeriile asociate
- În listele de entități (imagini de profil)

API endpoints afectate:
- `GET /api/images/gallery/institution/:id`
- `GET /api/images/gallery/person/:id`
- `GET /api/images/gallery/production/:id`
- `GET /api/images/gallery/work/:id`

## Contacte

Pentru probleme sau întrebări, contactează administratorul sistemului.
