# Configurare SSH pentru Deployment Automat

## Pași pentru configurarea SSH cu cheie:

### 1. Generare cheie SSH (pe mașina locală)
```powershell
ssh-keygen -t rsa -b 4096 -C "your-email@example.com"
```

### 2. Copiare cheie publică pe server
```powershell
type $env:USERPROFILE\.ssh\id_rsa.pub | ssh user@194.102.35.244 "cat >> ~/.ssh/authorized_keys"
```

### 3. Test conexiune
```powershell
ssh user@194.102.35.244
```

### 4. Actualizare script deployment
După configurarea SSH, puteți folosi din nou `deploy-manager.ps1`

## Alternative pentru deployment:

### Option A: FTP/SFTP
- Folosiți un client FTP ca WinSCP sau FileZilla
- Uploadați fișierele din folderul `build/`

### Option B: Git deployment
- Configurați un repository Git pe server
- Push changes și pull pe server

### Option C: Manual copy
- Accesați serverul direct
- Copiați fișierele manual din build/
