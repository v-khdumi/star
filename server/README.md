# 🔧 Server Scripts - REDACTED_v2

Acest director conține backend-ul aplicației și scripturi utile pentru administrare.

---

## 📁 Structura

### Backend Principal

- **`index.js`** - Server Express principal
- **`routes/`** - Rutele API

### Scripturi Administrare Galerii

#### ✅ Scripturi Disponibile

| Script | Descriere | Folosire |
|--------|-----------|----------|
| **`verify-all-image-mappings.js`** | Verifică starea tuturor galeriilor | `node verify-all-image-mappings.js` |
| **`quick-status.js`** | Status rapid sistem | `node quick-status.js` |
| **`restore-person-4-REMOTE.js`** | Exemplu restaurare mapping | `node restore-person-4-REMOTE.js` |
| **`cleanup-all-galleries-NUCLEAR.js`** | Șterge TOATE mappingurile | ⚠️ Folosește cu precauție! |

**NOTĂ**: Acestea sunt SINGURELE scripturi din directorul `server/`. Toate scripturile de test/debug au fost eliminate.

---

## 🚀 Pornire Backend

```powershell
cd "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\server"
node index.js
```

Backend-ul va porni pe portul configurat (implicit 3001).

---

## 🔍 Verificare Status Galerii

Pentru a vedea câte mappinguri există și care este starea lor:

```powershell
node "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\server\verify-all-image-mappings.js"
```

**Output**:
- Total mappinguri per tip (persoane, producții, lucrări, instituții)
- Sănătatea generală (% mappinguri valide)
- Sample de mappinguri pentru verificare
- Recomandări pentru fix

---

## ⚙️ Configurare

### Conexiune Bază de Date

Configurarea se face în fișierele de configurare sau environment variables:

```javascript
{
  host: '194.102.35.244',
  port: 5432,
  database: 'REDACTED_v2',
  user: 'REDACTED',
  password: 'REDACTED'
}
```

### Directus

```javascript
{
  url: 'http://194.102.35.244:8055',
  token: '<admin_token>'
}
```

---

## 📚 Documentație

Pentru ghiduri complete, vezi:

- **`GHID-ADMINISTRARE-GALERII.md`** - Cum să administrezi galeriile
- **`RAPORT-FINAL-GALERII.md`** - Status complet sistem
- **`USER-GUIDE.md`** - Ghid utilizare aplicație

---

## ⚠️ Atenție

**NU rula scripturi necunoscute în producție!**

Întotdeauna:
1. Verifică ce face scriptul
2. Fă backup înainte de operații majore
3. Testează pe un env de dev dacă e posibil
4. Rulează `verify-all-image-mappings.js` după modificări

---

## 🆘 Suport

Pentru probleme:
1. Verifică logs în `server/logs/` (dacă există)
2. Rulează `verify-all-image-mappings.js` pentru diagnostic
3. Consultă documentația relevantă
4. Contactează echipa tehnică

---

**Ultima actualizare**: 11 Octombrie 2025  
**Database**: `REDACTED_v2` @ `194.102.35.244:5432`
