# 🚀 Ghid de Deployment - STAR Performing Arts

## Informații Server

| Parametru | Valoare |
|---|---|
| **Server** | `194.102.35.244` |
| **Port SSH** | `32122` |
| **User SSH** | `padure` |
| **Aplicație URL** | `http://194.102.35.244:8081` |
| **App directory** | `/opt/performing-arts` |
| **Container name** | `performing-arts-app` |
| **Docker image** | `performing-arts-app:latest` |
| **DB (local pe server)** | `REDACTED_v2` pe `localhost:5432` |

---

## 🔄 Deploy Rapid (Re-deploy)

Dacă ai deja imaginea Docker construită și vrei doar să repornești cu cod nou:

### Pas 1: Conectare SSH
```bash
ssh -p 32122 padure@194.102.35.244
# Parola: REDACTED
```

### Pas 2: Oprește containerul vechi
```bash
docker stop performing-arts-app 2>/dev/null
docker rm performing-arts-app 2>/dev/null
```

### Pas 3: Pornește containerul nou
```bash
docker run -d \
  --name performing-arts-app \
  --network host \
  --restart unless-stopped \
  -e NODE_ENV=production \
  -e DB_HOST=localhost \
  -e DB_PORT=5432 \
  -e DB_NAME=REDACTED_v2 \
  -e DB_USER=REDACTED \
  -e DB_PASSWORD=REDACTED \
  -e DB_SSL=false \
  -e PORT=8081 \
  -e BACKEND_PORT=8081 \
  -e USE_SSH_TUNNEL=false \
  -e "JWT_SECRET=REDACTED" \
  -e DEFAULT_ADMIN_EMAIL=admin@star.cimec.ro \
  -e "DEFAULT_ADMIN_PASSWORD=REDACTED" \
  -e AZURE_OPENAI_DEPLOYMENT=gpt-4.1-nano \
  -e "AZURE_OPENAI_KEY=REDACTED" \
  -e AZURE_OPENAI_API_VERSION=2024-02-15-preview \
  -v /var/www/fotoNew:/var/www/fotoNew:ro \
  performing-arts-app:latest
```

### Pas 4: Verificare
```bash
docker ps --filter name=performing-arts-app
docker logs --tail 30 performing-arts-app
curl http://localhost:8081/health
```

---

## 🏗️ Deploy Complet (Build + Deploy)

Când ai modificări de cod și trebuie rebuild complet:

### Pas 1: Upload cod pe server (din Windows)
```powershell
# Din directorul proiectului local
cd "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend"

# Copiază tot codul pe server via SCP
scp -P 32122 -r . padure@194.102.35.244:/opt/performing-arts/
```

**SAU** folosește scriptul automat:
```powershell
cd "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend"
powershell -ExecutionPolicy Bypass -File deploy-docker-ssh.ps1
```

### Pas 2: Conectare SSH și rebuild
```bash
ssh -p 32122 padure@194.102.35.244
cd /opt/performing-arts
```

### Pas 3: Oprește containerul vechi
```bash
docker stop performing-arts-app 2>/dev/null
docker rm performing-arts-app 2>/dev/null
```

### Pas 4: Rebuild Docker image
```bash
docker build -t performing-arts-app:latest .
```
> ⏱️ Durează ~3-5 minute (npm install + React build)

### Pas 5: Pornește containerul (vezi comanda `docker run` de mai sus)

### Pas 6: Verificare
```bash
docker logs -f performing-arts-app
# Ctrl+C pentru a ieși din logs
```

---

## 🔍 Comenzi Utile de Diagnosticare

### Verificare status container
```bash
docker ps -a --filter name=performing-arts
```

### Vezi loguri live
```bash
docker logs -f performing-arts-app
```

### Vezi ultimele 50 de linii de log
```bash
docker logs --tail 50 performing-arts-app
```

### Health check
```bash
curl http://localhost:8081/health
```

### Testare API
```bash
curl http://localhost:8081/api/statistics
```

### Restart container (fără rebuild)
```bash
docker restart performing-arts-app
```

### Intrare în container (debugging)
```bash
docker exec -it performing-arts-app /bin/sh
```

### Vezi resurse consumate
```bash
docker stats performing-arts-app --no-stream
```

### Curățare imagini Docker vechi
```bash
docker image prune -f
```

---

## ⚙️ Variabile de Environment (Producție)

| Variabilă | Valoare | Descriere |
|---|---|---|
| `NODE_ENV` | `production` | Mod producție |
| `PORT` | `8081` | Port aplicație |
| `BACKEND_PORT` | `8081` | Port backend |
| `DB_HOST` | `localhost` | DB pe același server |
| `DB_PORT` | `5432` | Port PostgreSQL |
| `DB_NAME` | `REDACTED_v2` | Baza de date |
| `DB_USER` | `REDACTED` | User DB |
| `DB_PASSWORD` | `REDACTED` | Parola DB |
| `DB_SSL` | `false` | SSL dezactivat (local) |
| `USE_SSH_TUNNEL` | `false` | Fără tunnel (DB local) |
| `JWT_SECRET` | `REDACTED` | Secret JWT |

---

## 🐛 Troubleshooting

### Container nu pornește
```bash
# Verifică logurile
docker logs performing-arts-app

# Probleme comune:
# 1. Port 8081 ocupat → docker stop <alt-container>
# 2. DB connection refused → verifică PostgreSQL: sudo systemctl status postgresql
# 3. Permission denied → verifică user-ul în Dockerfile
```

### Aplicația nu răspunde la :8081
```bash
# Verifică dacă portul e deschis
ss -tlnp | grep 8081

# Verifică firewall
sudo ufw status
sudo ufw allow 8081/tcp
```

### Eroare la conectare DB
```bash
# Verifică PostgreSQL
sudo systemctl status postgresql
psql -U REDACTED -d REDACTED_v2 -c "SELECT 1"
```

### Rebuild forțat (cache Docker)
```bash
docker build --no-cache -t performing-arts-app:latest .
```

---

## 📁 Structura pe Server

```
/opt/performing-arts/          # Cod sursă + Dockerfile
├── Dockerfile                 # Multi-stage build
├── docker-compose.production.yml
├── package.json
├── server/                    # Backend Express.js
│   ├── index.js
│   ├── routes/
│   ├── services/
│   └── config/
├── src/                       # Frontend React (sursă)
├── build/                     # Frontend React (compilat)
└── uploads/                   # Fișiere uploadate

/var/www/fotoNew/              # Imagini externe (montat read-only)
```

---

## 🔐 Credențiale Admin

| Câmp | Valoare |
|---|---|
| **Email** | `test@admin.com` |
| **Parola** | `REDACTED` |
| **URL Admin** | `http://194.102.35.244:8081/admin` |

---

*Ultima actualizare: 30 Martie 2026*
