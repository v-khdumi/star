# INSTRUCȚIUNI DEPLOYMENT MANUAL

## Situația actuală:
- ✅ Fix aplicat în useDesignSettings hook
- ✅ Build generat cu success: main.5f035f53.js
- ✅ index.html actualizat să refere noul fișier
- ❌ SSH nu funcționează pentru transfer automat

## Pe server avem:
- Fișier actual: main.0c9760c5.js (VECHI - fără fix)
- Trebuie înlocuit cu: main.5f035f53.js (NOU - cu fix)

## SOLUȚII PENTRU DEPLOYMENT:

### Metoda 1: Copy-paste direct pe server
```bash
# Pe server, creați noul fișier:
cd /opt/performing-arts/static/js/
cat > main.5f035f53.js << 'EOF'
# Copiați tot conținutul din fișierul local main.5f035f53.js aici
EOF

# Apoi actualizați index.html:
cd /opt/performing-arts/
cp index.html index.html.backup
sed -i 's/main\.0c9760c5\.js/main.5f035f53.js/g' index.html
```

### Metoda 2: Prin wget/curl (dacă aveți server web temporar)
```bash
# Descarcă fișierul de pe un server temporar
wget -O /opt/performing-arts/static/js/main.5f035f53.js "URL_TEMPORAR"
```

### Metoda 3: Prin rsync local (dacă aveți acces local la server)
```powershell
# Din PowerShell local (dacă serverul are share)
Copy-Item "c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\build\static\js\main.5f035f53.js" "\\194.102.35.244\share\path\"
```

## VERIFICARE DUPĂ DEPLOYMENT:

Pe server, rulați:
```bash
# Verifică că noul fișier există
ls -la /opt/performing-arts/static/js/main.5f035f53.js

# Verifică că index.html refere fișierul corect  
grep "main\.5f035f53\.js" /opt/performing-arts/index.html

# Verifică că fix-ul este prezent în cod
grep -A 5 -B 5 "use_separate_pages.*false" /opt/performing-arts/static/js/main.5f035f53.js
```

## FIȘIERELE CARE TREBUIE COPIATE:

### 1. Fișierul principal JavaScript (OBLIGATORIU):
- Sursă: c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\build\static\js\main.5f035f53.js
- Destinație: /opt/performing-arts/static/js/main.5f035f53.js

### 2. Fișierul index.html actualizat (OBLIGATORIU):  
- Sursă: c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\build\index.html
- Destinație: /opt/performing-arts/index.html

### 3. Fișierul LICENSE (OPȚIONAL):
- Sursă: c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\build\static\js\main.5f035f53.js.LICENSE.txt
- Destinație: /opt/performing-arts/static/js/main.5f035f53.js.LICENSE.txt

## CE FACE FIX-UL:
Hook-ul useDesignSettings acum:
- ✅ Verifică dacă settings este null/undefined
- ✅ Returnează { use_separate_pages: false } ca fallback
- ✅ Folosește ?? operator pentru valoare default
- ✅ Previne crash-urile când API-ul nu returnează date

Acest fix rezolvă eroarea "Cannot read property 'use_separate_pages' of null/undefined".
