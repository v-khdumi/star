# 🎭 STAR - Performing Arts Database

Aplicație web full-stack pentru gestionarea bazei de date a spectacolelor și artiștilor din domeniul artelor performative.

## 📋 Cuprins

- [Prezentare generală](#prezentare-generală)
- [Tehnologii](#tehnologii)
- [Instalare](#instalare)
- [Configurare](#configurare)
- [Rulare](#rulare)
- [Structura proiectului](#structura-proiectului)
- [Funcționalități](#funcționalități)
- [Documentație](#documentație)

---

## 🎯 Prezentare generală

**STAR** este o platformă modernă pentru catalogarea și gestionarea:
- **Producții teatrale** (spectacole, opere, balete)
- **Persoane** (actori, regizori, scenografi, etc.)
- **Instituții** (teatre, opere, centre culturale)
- **Opere** (piese, libretti, scenarii)
- **Galerii foto** asociate cu producțiile

### Caracteristici principale:
- ✅ Autentificare multi-nivel (Admin, Editor, Viewer)
- ✅ Interfață intuitivă și responsivă
- ✅ Gestionare complexă a relațiilor între entități
- ✅ Suport pentru imagini TIFF și conversia automată
- ✅ SSH tunnel pentru conexiune securizată la baza de date
- ✅ Sistem de roluri și permisiuni granulare

---

## 🛠️ Tehnologii

### Frontend
- **React 18** - Framework UI
- **React Router 6** - Navigare
- **Tailwind CSS** - Styling modern
- **Axios** - HTTP client
- **React Hot Toast** - Notificări
- **Lucide React** - Iconițe

### Backend
- **Node.js + Express** - Server API
- **PostgreSQL 10.23** - Baza de date
- **PostGIS** - Extensie geospațială
- **JWT** - Autentificare
- **bcryptjs** - Hash-uire parole
- **ssh2** - SSH tunnel pentru DB

### DevOps
- **Docker** - Containerizare
- **Azure** - Cloud hosting (opțional)

---

## 📦 Instalare

### Prerequisite
- Node.js 16+ 
- PostgreSQL 10+
- npm sau yarn

### Pași

```powershell
# 1. Clonează repository-ul
git clone <repository-url>
cd frontend

# 2. Instalează dependințele backend
cd server
npm install
cd ..

# 3. Instalează dependințele frontend
npm install
```

---

## ⚙️ Configurare

### 1. Configurare Backend

Creează fișierul `.env` în root:

```properties
# Database Configuration
DB_HOST=194.102.35.244
DB_PORT=5432
DB_NAME=REDACTED_v2
DB_USER=REDACTED
DB_PASSWORD=REDACTED
DB_SSL=false

# SSH Tunnel Configuration
USE_SSH_TUNNEL=true
SSH_HOST=194.102.35.244
SSH_PORT=32122
SSH_USER=padure
SSH_PASSWORD=your_ssh_password

# Backend Configuration
PORT=3001
BACKEND_PORT=3002
JWT_SECRET=your_jwt_secret_here

# Frontend URL pentru CORS
FRONTEND_URL=http://localhost:3001

# API Configuration
REACT_APP_API_URL=http://localhost:3002/api
```

### 2. Configurare Bază de Date

Asigură-te că ai următoarele tabele create:
- `__production` - Producții teatrale
- `__person` - Persoane (artişti, tehnicieni)
- `__institution` - Instituții culturale
- `__work` - Opere literare/muzicale
- `__users` - Utilizatori aplicație
- `__roles` - Roluri utilizatori

**Important**: Tabelele principale au sequence-uri auto-increment configurate pentru coloanele `id`.

---

## 🚀 Rulare

### Development Mode

```powershell
# Terminal 1 - Backend
cd server
node index.js

# Terminal 2 - Frontend  
npm start
```

Aplicația va fi disponibilă la:
- Frontend: `http://localhost:3001`
- Backend API: `http://localhost:3002`

### Production Build

```powershell
# Build frontend
npm run build

# Servește build-ul
# (folosește un server static sau configurația Azure)
```

---

## 📁 Structura proiectului

```
frontend/
├── src/                      # Cod sursă frontend
│   ├── components/          # Componente React reutilizabile
│   ├── contexts/            # Context providers (Auth, etc.)
│   ├── pages/               # Pagini aplicație
│   ├── services/            # API services
│   └── App.js               # Componenta principală
│
├── server/                   # Backend Node.js
│   ├── config/              # Configurări (DB, SSH tunnel)
│   ├── routes/              # API routes
│   ├── middleware/          # Express middleware
│   └── index.js             # Entry point backend
│
├── public/                   # Fișiere statice
├── docs/                     # Documentație
│   ├── archive/             # Documentație veche/sesiuni
│   └── resources/           # Resurse (PDF-uri, etc.)
│
├── .env                      # Configurare environment
├── package.json              # Dependințe npm
└── README.md                 # Acest fișier
```

---

## ✨ Funcționalități

### 👤 Autentificare & Autorizare
- Login/logout securizat
- Roluri: **Admin**, **Editor**, **Viewer**
- Link-uri de înregistrare cu token
- Resetare parolă

### 🎭 Gestionare Producții
- CRUD complet pentru producții teatrale
- Filtrare avansată (an, instituție, gen)
- Galerii foto asociate
- Detalii complete (descriere, distribuție, echipă tehnică)

### 👥 Gestionare Persoane
- Profil complet artişti/tehnicieni
- Biografii multilingve (RO/EN)
- Link-uri externe (Wikipedia, IMDb, Cinemagia)
- Roluri în producții

### 🏛️ Gestionare Instituții
- Teatre, opere, centre culturale
- Coordonate geografice (PostGIS)
- Istoric și realizări
- Producții asociate

### 📚 Gestionare Opere
- Piese teatrale, libretti, scenarii
- Autori și coautori
- Ediții și traduceri
- Producții asociate

### 🖼️ Galerii Foto
- Upload imagini (JPEG, PNG, TIFF)
- Conversie automată TIFF → PNG
- Sortare prin drag & drop
- Atribuire autor fotograf

---

## 📚 Documentație

### 📋 Documente Principale

#### ⭐ Rapoarte de Verificare (RECENTE)
- **📊 [docs/RAPORT-FINAL-VERIFICARE-TOATE-FORMULARELE.md](docs/RAPORT-FINAL-VERIFICARE-TOATE-FORMULARELE.md)** - ✅ **RAPORT FINAL COMPREHENSIV** - Toate formularele verificate și validate
- **✅ [CHECKLIST-TESTARE-TOATE-FORMULARELE.md](CHECKLIST-TESTARE-TOATE-FORMULARELE.md)** - Checklist testare manuală pentru toate formularele
- **[docs/FORM-SAVES-VERIFICATION-REPORT.md](docs/FORM-SAVES-VERIFICATION-REPORT.md)** - Raport anterior de verificare formulare
- **[docs/CLEANUP-REPORT.md](docs/CLEANUP-REPORT.md)** - Raport de organizare workspace

#### 📖 Ghiduri și Status
- **[docs/IMPLEMENTATION-STATUS.md](docs/IMPLEMENTATION-STATUS.md)** - Status implementare features
- **[docs/GHID-TESTARE-INTEGRARI.md](docs/GHID-TESTARE-INTEGRARI.md)** - Ghid testare integrări
- **[docs/FIXES-COMPLETED.md](docs/FIXES-COMPLETED.md)** - Lista completă de fix-uri aplicate

#### 📁 Arhivă
- **[docs/archive/](docs/archive/)** - Documentație sesiuni dezvoltare (93 fișiere arhivate)
- **[docs/resources/](docs/resources/)** - Resurse (Spectacole.pdf)

### 🔧 Scripturi de Verificare

#### Verificări Database (Auto-Increment ID)
```powershell
# Verifică sequences PostgreSQL pentru toate tabelele
node verify-id-sequences.js

# Verificare comprehensivă toate formularele
node verify-all-edit-forms.js
```

#### Fix-uri Database (DEJA APLICATE - nu mai trebuie rulate)
```powershell
# Fix pentru __production, __person, __institution
# node run-fix-id-columns.js  # ✅ APLICAT

# Fix pentru __users
# node run-fix-users-id.js  # ✅ APLICAT
```

**Status:** ✅ Toate fix-urile au fost aplicate. Database-ul este configurat corect pentru auto-generarea ID-urilor

---

## 🔐 Securitate

- **JWT tokens** pentru autentificare
- **bcrypt** pentru hash-uire parole (12 rounds)
- **SSH tunnel** pentru conexiune securizată la DB
- **Rate limiting** pe API endpoints
- **Input validation** pe toate formularele
- **CORS** configurat corect

---

## 🤝 Contribuție

Pentru contribuții sau raportare probleme, contactează echipa de dezvoltare.

---

## 📝 Licență

Proprietate privată - Toate drepturile rezervate.

---

**Dezvoltat cu ❤️ pentru domeniul artelor performative**
