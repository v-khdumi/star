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
- Node.js 22 (versiunea din `.nvmrc`)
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

Workflow-ul `CI and deploy to Azure Web App` rulează testele și buildul și publică pachetul verificat din `main`. Configurează mediul GitHub `Production` cu secretul `AZURE_CREDENTIALS`; variabila `AZURE_WEBAPP_NAME` poate indica alt App Service. Configurează runtime-ul Azure pe Node.js 22 și pornește aplicația cu `npm start` sau `node app.js`.

Înainte de deploy, aplică `server/migrations/003_create_content_approval_tables.sql` pe baza Directus/PostgreSQL existentă, cu un cont autorizat să creeze tabele și indexuri. Pentru o bază nouă, schema catalogului și a utilizatorilor Directus trebuie instalată înainte. Configurează App Service Health Check pe `/health`; workflow-ul verifică atât codul commitului servit, cât și API-urile cataloagelor.

### Variabile de Mediu Necesare

```env
DATABASE_URL=postgresql://username:password@host:port/database
JWT_SECRET=your_random_secret_of_at_least_32_characters
```

Poți folosi `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` și opțional `DB_PORT` în loc de `DATABASE_URL`. Conexiunile de producție folosesc TLS implicit. Contul administrator inițial se creează doar dacă sunt configurate explicit `DEFAULT_ADMIN_EMAIL` și `DEFAULT_ADMIN_PASSWORD`; elimină aceste setări după inițializare. Rotește credențialele și cheia JWT dacă au fost folosite valorile implicite din versiunile anterioare.

Scripturile de diagnostic al bazei de date folosesc aceeași configurație de mediu ca serverul, fără parole implicite. Pentru `test-production-auth-fix.js`, setează `TEST_USER_EMAIL` și `TEST_USER_PASSWORD` în mediul procesului, folosind un cont de test autorizat.

Testul `node src/services/test-azure.js` citește `AZURE_OPENAI_KEY`, `AZURE_OPENAI_ENDPOINT` și `AZURE_OPENAI_DEPLOYMENT` din configurația serverului; nu păstra cheia în codul frontendului.

Nu publica fișiere `.env` cu secrete, profiluri de publicare Azure sau copii IDE (`.vs/`). Completează local valorile goale din `.env.example` ori folosește setările App Service/GitHub Secrets. Orice parolă sau cheie publicată anterior trebuie revocată sau rotită: ștergerea din fișiere nu elimină istoricul Git, referințele pull requesturilor ori copiile descărcate.

După o curățare a istoricului, clonează din nou repository-ul și nu publica ramuri din clone vechi fără curățare, pentru a nu reintroduce secretele. Pentru eliminarea referințelor pull requesturilor și a copiilor din cache care conțin secrete, contactează GitHub Support.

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
