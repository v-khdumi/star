# Ghid de Pornire pentru Dezvoltare

## Configurare Porturi

Aplica?ia folose?te urm?toarele porturi în dezvoltare:

- **Frontend (React)**: `http://localhost:3000`
- **Backend (Express)**: `http://localhost:3001`

## Moduri de Pornire

### 1. Pornire Automat? (Recomandat)
```bash
npm run dev:auto
```
Detecteaz? automat sistemul de operare ?i porne?te ambele servere.

### 2. Pornire Manual?

#### Pentru Linux/macOS:
```bash
npm run dev
```

#### Pentru Windows:
```bash
npm run dev:win
```

### 3. Pornire Separat?

#### Doar Backend:
```bash
# Linux/macOS
npm run server

# Windows
npm run server:win
```

#### Doar Frontend:
```bash
npm start
```

## Verificare Configura?ie

Dac? aplica?ia nu func?ioneaz? corect, verifica?i:

1. **Porturile sunt libere:**
   - Port 3000 pentru frontend
   - Port 3001 pentru backend

2. **Variabilele de mediu sunt setate:**
   - `.env.development` con?ine configura?ia corect?

3. **Servicii pornite:**
   - Backend r?spunde la: `http://localhost:3001/health`
   - Frontend r?spunde la: `http://localhost:3000`

## Troubleshooting

### Eroare "Port already in use"
```bash
# G?se?te procesul care folose?te portul
netstat -ano | findstr :3000
netstat -ano | findstr :3001

# Opre?te procesul (înlocuie?te PID cu ID-ul procesului)
taskkill /PID <PID> /F
```

### Backend nu r?spunde
1. Verific? c? serverul backend porne?te pe portul 3001
2. Verific? logs-urile pentru erori de baz? de date
3. Asigur?-te c? PostgreSQL ruleaz?

### Frontend nu g?se?te API-ul
1. Verific? c? proxy-ul din package.json indic? c?tre `http://localhost:3001`
2. Verific? c? `REACT_APP_API_URL` din `.env.development` este corect
3. Verific? Network tab din DevTools pentru erorile API