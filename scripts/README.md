# 📁 Scripts Directory

Acest director conține scripturi utile pentru gestionarea aplicației STAR (Performing Arts Database).

## 📋 Cuprins

### 🖼️ Migrare Imagini SSH -> PostgreSQL

Setul complet de scripturi pentru migrarea imaginilor din serverul SSH către baza de date PostgreSQL `REDACTED_v2`.

#### Fișiere:

1. **`QUICK-START.md`** 📖
   - Ghid rapid de utilizare
   - Comenzi rapide și scurtături
   - Verificare rezultate
   - **START AICI pentru instrucțiuni rapide!**

2. **`MIGRATE-IMAGES-README.md`** 📚
   - Documentație completă
   - Prerequisite și configurare detaliată
   - Troubleshooting extensiv
   - Explicații despre structura tabelelor

3. **`migrate-images-from-ssh.js`** 🔧 (Node.js)
   - Scriptul principal de migrare
   - Migrează TOATE imaginile din directoarele SSH
   - Salvează în PostgreSQL și creează asocierile

4. **`test-migrate-images.js`** 🧪 (Node.js)
   - Script de test
   - Procesează doar 2 imagini per tip
   - Folosește-l ÎNAINTE de migrarea completă!

5. **`migrate-images.ps1`** 🚀 (PowerShell)
   - Script interactiv PowerShell
   - Cea mai ușoară metodă de rulare
   - Ghidare pas cu pas
   - **RECOMANDAT pentru prima rulare**

6. **`test-migrate-images.ps1`** 🧪 (PowerShell)
   - Script de test interactiv PowerShell
   - Verifică configurația înainte de migrarea completă

---

## 🚀 Cum să Folosești Scripturile de Migrare

### Pentru Prima Dată - Testare

```powershell
# Navigare la directorul frontend
cd C:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend

# Rulează testul interactiv
.\scripts\test-migrate-images.ps1

# SAU manual cu Node.js
$env:SSH_PASSWORD = "parola_ta"
node scripts/test-migrate-images.js
```

### Migrare Completă

```powershell
# Navigare la directorul frontend (dacă nu ești deja acolo)
cd C:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend

# Metoda ușoară (recomandat)
.\scripts\migrate-images.ps1

# SAU manual cu Node.js
$env:SSH_PASSWORD = "parola_ta"
node scripts/migrate-images-from-ssh.js
```

---

## 📊 Ce Fac Scripturile

1. **Conectare SSH**: Se conectează la `194.102.35.244:32122` (user: `padure`)
2. **Scanare Directoare**: Scanează `/media/d/DATA/{institutions,persons,productions,works}/`
3. **Procesare Imagini**:
   - Citește imaginea de pe SSH
   - Extrage ID-ul entității din numele fișierului
   - Verifică dacă entitatea există în PostgreSQL
   - Salvează imaginea în `directus_files`
   - Creează asocierea în tabela corespunzătoare (`__institution_image`, etc.)
4. **Raportare**: Afișează statistici despre procesare

---

## 🔑 Cerințe

- **Node.js** v14 sau mai nou
- **npm** packages: `ssh2`, `pg`
- **Acces SSH** la serverul de producție
- **Acces PostgreSQL** la `REDACTED_v2`

### Instalare Dependențe

```powershell
npm install ssh2 pg
```

---

## 📁 Structura Așteptată pe Server

```
/media/d/DATA/
├── institutions/
│   ├── institution_1.jpg
│   ├── institution_2.png
│   └── ...
├── persons/
│   ├── person_100.jpg
│   └── ...
├── productions/
│   ├── production_500.jpg
│   └── ...
└── works/
    ├── work_1000.jpg
    └── ...
```

**IMPORTANT**: Fișierele trebuie să conțină ID-ul entității în nume!

---

## ⚠️ IMPORTANT

- **Fișierele originale rămân pe server** (operațiune de COPY, nu MOVE)
- **Fă backup la baza de date** înainte de migrare:
  ```bash
  pg_dump -h 194.102.35.244 -p 5432 -U REDACTED -d REDACTED_v2 > backup.sql
  ```
- **Testează întâi** cu `test-migrate-images.ps1` sau `test-migrate-images.js`
- **Verifică rezultatele** în aplicație după migrare

---

## 🆘 Troubleshooting

### Eroare: "Parola SSH nu este setată"
```powershell
$env:SSH_PASSWORD = "parola_ta"
```

### Eroare: "Module not found: ssh2"
```powershell
npm install ssh2 pg
```

### Eroare: "ECONNREFUSED"
- Verifică că serverul SSH/PostgreSQL rulează
- Verifică credențialele
- Verifică firewall-ul

Pentru mai multe detalii, vezi `MIGRATE-IMAGES-README.md`.

---

## 📚 Documentație Completă

- **Quick Start**: `QUICK-START.md` - Pentru început rapid
- **Full Documentation**: `MIGRATE-IMAGES-README.md` - Pentru detalii complete
- **Source Code**: Scripturile `.js` și `.ps1` sunt bine comentate

---

## 🔄 Flux de Lucru Recomandat

1. **Citește** `QUICK-START.md`
2. **Testează** cu `test-migrate-images.ps1`
3. **Verifică** rezultatele testului
4. **Rulează** migrarea completă cu `migrate-images.ps1`
5. **Verifică** în aplicație și PostgreSQL

---

## 📞 Suport

Pentru probleme sau întrebări:
1. Consultă `MIGRATE-IMAGES-README.md`
2. Verifică outputul scripturilor pentru erori
3. Contactează administratorul sistemului

---

## ✨ Features

- ✅ Conectare SSH securizată
- ✅ Verificare existență entități în PostgreSQL
- ✅ Detectare și skip duplicate
- ✅ Asocieri automate cu entități
- ✅ Raportare detaliată
- ✅ Mod test pentru verificare
- ✅ Gestionare erori robustă
- ✅ Scripturi PowerShell interactive
- ✅ Documentație completă

---

**Creat pentru**: STAR - Performing Arts Database Application
**Versiune**: 1.0
**Data**: Octombrie 2025
