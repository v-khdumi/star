# STAR - Spectacole Teatru Archive Romania

Aplicație web pentru gestionarea și catalogarea spectacolelor de teatru din România.

## Descriere

STAR este o platformă digitală dedicată arhivării și gestionării informațiilor despre spectacolele de teatru din România. Aplicația permite utilizatorilor să explore, să caute și să administreze date despre producții teatrale, instituții, persoane și lucrări.

## Funcționalități

- **Gestionarea Producțiilor**: CRUD complet pentru spectacolele de teatru
- **Managementul Instituțiilor**: Administrarea teatrelor și organizațiilor culturale
- **Baza de Date Persoane**: Catalogarea actorilor, regizorilor și personalului artistic
- **Upload și Gestionare Imagini**: Suport pentru imagini și galerii foto
- **Căutare Avansată**: Filtrare și sortare complexă
- **Autentificare și Autorizare**: Sistem de utilizatori cu roluri diferite
- **API RESTful**: Backend complet cu endpoints pentru toate funcționalitățile

În cataloagele Spectacole, Persoane, Lucrări și Instituții, filtrele se combină înainte de paginare. Căutarea acceptă și termeni fără diacritice.

Administratorii salvează direct. Spectacolele, persoanele, lucrările și instituțiile trimise de editori apar în notificările administratorilor și intră în catalog după aprobare. Acest flux folosește tabelele PostgreSQL `content_approval_requests` și `admin_notifications`.

## Tehnologii Utilizate

### Frontend
- React.js
- Tailwind CSS
- Axios pentru comunicarea cu API-ul

### Backend
- Node.js
- Express.js
- PostgreSQL
- JWT pentru autentificare
- Multer pentru upload fișiere

### Infrastructure
- Azure Web App
- GitHub Actions pentru CI/CD
- Bicep pentru Infrastructure as Code

## Instalare și Rulare Locală

### Cerințe
- Node.js (v14 sau mai nou)
- PostgreSQL
- npm sau yarn

### Configurare Backend

```bash
cd server
npm install
cp .env.example .env
# Configurează variabilele de mediu în .env
npm start
```

### Configurare Frontend

```bash
npm install
npm start
```

## Deployment

Aplicația este configurată pentru deployment automat în Azure Web App folosind GitHub Actions.

### Variabile de Mediu Necesare

```env
DATABASE_URL=postgresql://username:password@host:port/database
JWT_SECRET=your_jwt_secret
AZURE_CLIENT_ID=your_azure_client_id
AZURE_CLIENT_SECRET=your_azure_client_secret
AZURE_TENANT_ID=your_azure_tenant_id
```

## Contribuție

1. Fork repository-ul
2. Creează un branch pentru feature-ul tău (`git checkout -b feature/AmazingFeature`)
3. Commit schimbările (`git commit -m 'Add some AmazingFeature'`)
4. Push la branch (`git push origin feature/AmazingFeature`)
5. Deschide un Pull Request

## Licență

Acest proiect este licențiat sub MIT License - vezi fișierul [LICENSE](LICENSE) pentru detalii.

## Contact

Pentru întrebări sau suport, te rugăm să deschizi un issue pe GitHub.
