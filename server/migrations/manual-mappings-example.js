/**
 * Exemplu de mapare manuală pentru imagini
 * 
 * Folosește acest fișier când pattern-urile automate nu funcționează
 * sau când vrei control complet asupra asocierilor.
 */

const { migrateSpecificImages } = require('./migrate-tomcat-images');

// Definește mapările manual
const mappings = [
  // PRODUCȚII (Productions)
  {
    filename: '000b530720c75f1edfb15be7c83bb944.tif',
    entityType: 'production',
    entityId: 1,  // ID-ul producției din baza de date
    metadata: {
      title: 'Poster principal',
      description: 'Posterul oficial al producției',
      is_main: true,
      display_order: 0
    }
  },
  {
    filename: '00a30253ed59969737df09b4322a726.tif',
    entityType: 'production',
    entityId: 1,
    metadata: {
      title: 'Scenă din spectacol',
      description: 'Fotografie din reprezentație',
      is_main: false,
      display_order: 1
    }
  },

  // PERSOANE (Persons)
  {
    filename: '00a5e0bb966749ff9638b576d11b85ca.tif',
    entityType: 'person',
    entityId: 42,  // ID-ul persoanei din baza de date
    metadata: {
      title: 'Portret oficial',
      description: 'Fotografie de profil',
      is_main: true,
      display_order: 0
    }
  },

  // LUCRĂRI (Works)
  {
    filename: '0ac4a86c14ac466498c0ee18b2708d8f.tif',
    entityType: 'work',
    entityId: 15,  // ID-ul lucrării din baza de date
    metadata: {
      title: 'Copertă carte',
      description: 'Coperta ediției originale',
      is_main: true,
      display_order: 0
    }
  },

  // INSTITUȚII (Institutions)
  {
    filename: '0ac4a86c14ac466498c0ee18b2708d8f_original.jpg',
    entityType: 'institution',
    entityId: 7,  // ID-ul instituției din baza de date
    metadata: {
      title: 'Logo instituție',
      description: 'Logo oficial',
      is_main: true,
      display_order: 0
    }
  },

  // ... Adaugă mai multe mapări aici
];

// Rulează migrarea
if (require.main === module) {
  console.log('🚀 Pornesc migrarea manuală...\n');
  console.log(`📋 Total mapări: ${mappings.length}\n`);

  migrateSpecificImages(mappings)
    .then(() => {
      console.log('\n✅ Migrare manuală completă!');
      process.exit(0);
    })
    .catch(error => {
      console.error('\n❌ Eroare la migrare:', error);
      process.exit(1);
    });
}

// Export pentru uz în alte scripturi
module.exports = mappings;
