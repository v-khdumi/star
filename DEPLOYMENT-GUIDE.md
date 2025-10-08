# 🚀 Ghid Deployment Server 194.102.35.244

## 📋 Informatii Server

- **IP Server**: `194.102.35.244`
- **Port SSH**: `32122`
- **Utilizator**: `padure`
- **Director aplicatie**: `/opt/performing-arts`
- **URL aplicatie**: `http://194.102.35.244:8081`
- **Port aplicatie**: `8081`

## 🔧 Configurare Initiala

### 1. Conectare la Server
```bash
ssh -p 32122 padure@194.102.35.244
```

### 2. Navigare la Director Aplicatie
```bash
cd /opt/performing-arts
```

## 📦 Deployment Process

### Metoda 1: Full Redeploy (Recomandat)
```bash
# 1. Opreste containerul curent
docker-compose -f docker-compose.production.yml down

# 2. Sterge imaginea veche pentru rebuild complet
docker rmi performing-arts-app:latest

# 3. Rebuild cu force (fara cache)
docker-compose -f docker-compose.production.yml build --no-cache

# 4. Porneste aplicatia
docker-compose -f docker-compose.production.yml up -d

# 5. Verifica statusul
docker ps
```

### Metoda 2: Quick Redeploy
```bash
# Doar restart

```

### Metoda 3: Update cu noul cod
```bash
# 1. Opreste aplicatia
docker-compose -f docker-compose.production.yml down

# 2. Actualizeaza codul (prin git pull sau upload manual)
git pull origin main
# SAU upload manual prin SCP/WinSCP

# 3. Rebuild si restart
docker-compose -f docker-compose.production.yml build --no-cache
docker-compose -f docker-compose.production.yml up -d
```

## 🔍 Verificare Deployment

```bash
# Verifica containerul
docker ps

# Verifica logs
docker-compose -f docker-compose.production.yml logs -f

# Test aplicatie
curl -s http://localhost:8081/ | grep -i "main.*\.css"

# Verifica health check
curl -f http://localhost:8081/health
```

## 📁 Upload Cod Nou

### Via SCP (din Windows PowerShell)
```powershell
# Upload fisier specific
scp -P 32122 .\fisier.js padure@194.102.35.244:/opt/performing-arts/

# Upload director complet
scp -P 32122 -r .\src padure@194.102.35.244:/opt/performing-arts/
```

### Via WinSCP sau FileZilla
1. **Host**: `194.102.35.244`
2. **Port**: `32122`
3. **Protocol**: `SFTP`
4. **Utilizator**: `padure`
5. **Director remote**: `/opt/performing-arts`

## 🐛 Troubleshooting

### Container nu porneste
```bash
# Verifica logs pentru erori
docker-compose -f docker-compose.production.yml logs

# Verifica imaginea
docker images

# Rebuild fortat
docker-compose -f docker-compose.production.yml build --no-cache --pull
```

### Aplicatia nu raspunde
```bash
# Verifica daca portul 8081 este liber
netstat -tulpn | grep 8081

# Restart complet
docker-compose -f docker-compose.production.yml down
docker system prune -f
docker-compose -f docker-compose.production.yml up -d --build
```

### Probleme de permisiuni
```bash
# Verifica proprietarul fisierelor
ls -la /opt/performing-arts

# Corecteaza permisiunile (daca e necesar)
sudo chown -R padure:padure /opt/performing-arts
```

## 📊 Monitoring

### Verifica statusul aplicatiei
```bash
# Status containere
docker ps -a

# Utilizare resurse
docker stats

# Logs live
docker-compose -f docker-compose.production.yml logs -f --tail=50
```

### Health Check
```bash
# Verifica aplicatia
curl -I http://localhost:8081/

# Verifica endpoint de health
curl http://localhost:8081/health
```

## 🔄 Backup si Restore

### Backup
```bash
# Backup cod
tar -czf backup-$(date +%Y%m%d).tar.gz /opt/performing-arts

# Backup baza de date (daca e nevoie)
docker exec performing-arts-app pg_dump -U username database > backup.sql
```

### Restore
```bash
# Restore cod
tar -xzf backup-20241001.tar.gz -C /

# Redeploy dupa restore
docker-compose -f docker-compose.production.yml down
docker-compose -f docker-compose.production.yml up -d --build
```

## ⚡ Quick Commands

```bash
# Start
docker-compose -f docker-compose.production.yml up -d

# Stop  
docker-compose -f docker-compose.production.yml down

# Restart
docker-compose -f docker-compose.production.yml restart

# Rebuild
docker-compose -f docker-compose.production.yml build --no-cache

# Logs
docker-compose -f docker-compose.production.yml logs -f

# Status
docker ps && curl -I http://localhost:8081/
```

## 🎯 Checklist Deployment

- [ ] Conectat la server via SSH
- [ ] Navigat la `/opt/performing-arts`
- [ ] Oprit containerul vechi
- [ ] Actualizat codul (daca e cazul)
- [ ] Rulat rebuild cu `--no-cache`
- [ ] Pornit containerul nou
- [ ] Verificat `docker ps`
- [ ] Testat aplicatia cu `curl`
- [ ] Verificat logs pentru erori
- [ ] Testat prin browser la `http://194.102.35.244:8081`

---

## 📞 Contact si Suport

- **Server IP**: 194.102.35.244:32122
- **Aplicatie**: http://194.102.35.244:8081
- **Logs**: `docker-compose -f docker-compose.production.yml logs -f`
