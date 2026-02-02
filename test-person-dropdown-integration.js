#!/usr/bin/env node

/**
 * Test script pentru funcționalitatea PersonDropdown în toate formularele
 * Verifică dacă componenta PersonDropdown este integrată corect în:
 * - WorkBasicInfoTab (autori)
 * - ProductionTeamTab (regizor, scenarist, distribuție, echipă)
 * - PersonForm (nu e necesar - este pentru managementul persoanelor)
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Testare implementare PersonDropdown în formulare...\n');

// Lista de fișiere și funcționalitățile de verificat
const testCases = [
  {
    file: 'src/components/works/WorkBasicInfoTab.js',
    description: 'WorkBasicInfoTab - Dropdown-uri pentru autori',
    checks: [
      'import PersonDropdown',
      'PersonDropdown.*author',
      'label="Autor principal"',
      'showCreateButton={true}',
      'createButtonText="Adaugă autor nou"'
    ]
  },
  {
    file: 'src/components/productions/ProductionTeamTab.js',
    description: 'ProductionTeamTab - Dropdown-uri pentru echipă',
    checks: [
      'import PersonDropdown',
      'import PersonDropdownMultiple',
      'PersonDropdown.*director',
      'PersonDropdown.*writer',
      'PersonDropdownMultiple.*cast_members',
      'PersonDropdownMultiple.*crew_members',
      'showRoles={true}'
    ]
  },
  {
    file: 'src/components/common/PersonDropdown.js',
    description: 'PersonDropdown - Componentă principală',
    checks: [
      'searchPersons',
      'showCreateButton',
      'createButtonText',
      'onPersonSelect',
      'navigate.*persons'
    ]
  },
  {
    file: 'src/components/common/PersonDropdownMultiple.js',
    description: 'PersonDropdownMultiple - Componentă pentru liste',
    checks: [
      'handlePersonSelect',
      'handlePersonRemove',
      'showRoles',
      'roles.*map',
      'maxItems'
    ]
  }
];

let allTestsPassed = true;
let totalChecks = 0;
let passedChecks = 0;

// Funcție pentru a verifica dacă un fișier conține un pattern
function checkFileContent(filePath, pattern) {
  try {
    const fullPath = path.join(process.cwd(), filePath);
    const content = fs.readFileSync(fullPath, 'utf8');
    const regex = new RegExp(pattern, 'i');
    return regex.test(content);
  } catch (error) {
    console.log(`   ❌ Eroare la citirea fișierului ${filePath}: ${error.message}`);
    return false;
  }
}

// Rulare teste
testCases.forEach((testCase, index) => {
  console.log(`${index + 1}. 📋 ${testCase.description}`);
  console.log(`   📁 Fișier: ${testCase.file}`);
  
  // Verifică dacă fișierul există
  const fullPath = path.join(process.cwd(), testCase.file);
  if (!fs.existsSync(fullPath)) {
    console.log(`   ❌ Fișierul nu există!`);
    allTestsPassed = false;
    console.log('');
    return;
  }

  let localPassed = 0;
  testCase.checks.forEach((check, checkIndex) => {
    totalChecks++;
    const passed = checkFileContent(testCase.file, check);
    if (passed) {
      console.log(`   ✅ ${check}`);
      passedChecks++;
      localPassed++;
    } else {
      console.log(`   ❌ ${check}`);
      allTestsPassed = false;
    }
  });
  
  console.log(`   📊 ${localPassed}/${testCase.checks.length} verificări trecute`);
  console.log('');
});

// Verificări suplimentare
console.log('🔧 Verificări suplimentare de integrare...\n');

// Verifică dacă apiAdapter are funcții pentru persoane
console.log('5. 📋 ApiAdapter - Funcții pentru persoane');
const apiChecks = [
  'searchPersons',
  'getPersons',
  'getPerson'
];

apiChecks.forEach(check => {
  totalChecks++;
  const passed = checkFileContent('src/services/apiAdapter.js', check);
  if (passed) {
    console.log(`   ✅ ${check}`);
    passedChecks++;
  } else {
    console.log(`   ❌ ${check}`);
    allTestsPassed = false;
  }
});

console.log('');

// Verifică CSS-ul pentru PersonDropdown
console.log('6. 📋 CSS PersonDropdown');
const cssChecks = [
  'person-dropdown-wrapper',
  'person-dropdown-menu',
  'person-dropdown-item',
  'add-person-btn'
];

cssChecks.forEach(check => {
  totalChecks++;
  const passed = checkFileContent('src/components/common/PersonDropdown.css', check);
  if (passed) {
    console.log(`   ✅ ${check}`);
    passedChecks++;
  } else {
    console.log(`   ❌ ${check}`);
    allTestsPassed = false;
  }
});

console.log('\n' + '='.repeat(60));
console.log('📊 REZULTATE FINALE');
console.log('='.repeat(60));

console.log(`📈 Verificări: ${passedChecks}/${totalChecks} (${Math.round(passedChecks/totalChecks*100)}%)`);

if (allTestsPassed) {
  console.log('🎉 TOATE TESTELE AU TRECUT!');
  console.log('✅ PersonDropdown este implementat corect în toate formularele');
  console.log('✅ Funcționalitățile de căutare și creare sunt disponibile');
  console.log('✅ CSS-ul este implementat pentru stilizare');
  process.exit(0);
} else {
  console.log('⚠️  UNELE TESTE AU EȘUAT');
  console.log('❗ Verifică erorile de mai sus și completează implementarea');
  process.exit(1);
}
