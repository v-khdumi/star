# Ghid Rapid - Migrare Imagini

## Comenzi Rapide

### 1. TEST (RECOMANDAT PRIMA DATA)

```powershell
cd C:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend
.\scripts\test-migrate-images.ps1
```

### 2. MIGRARE COMPLETA

```powershell
cd C:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend
.\scripts\migrate-images.ps1
```

## Ce Face

- Copiaza imagini din `/media/d/DATA/` (SSH server)
- Le salveaza in PostgreSQL `REDACTED_v2`
- Asociaza cu entitati (institutions, persons, productions, works)
- **Fisierele originale raman pe server!**

## Cerinte

- Parola SSH pentru `padure@194.102.35.244:32122`
- Node.js instalat
- Dependente: `ssh2`, `pg` (se instaleaza automat)

## Structura Fisiere pe Server

Fisierele trebuie sa contina ID-ul in nume:
```
/media/d/DATA/institutions/institution_123.jpg
/media/d/DATA/persons/person_456.png
/media/d/DATA/productions/production_789.jpg
/media/d/DATA/works/work_101.png
```

## Documentatie Completa

- `QUICK-START.md` - Ghid detaliat
- `MIGRATE-IMAGES-README.md` - Documentatie completa
- `README.md` - Index scripturi
