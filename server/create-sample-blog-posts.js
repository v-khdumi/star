const pool = require('./config/database');

async function createSampleBlogPosts() {
  let client;
  try {
    client = await pool.connect();
    console.log('✅ Connected to database');
    
    // Get admin user ID
    const adminResult = await client.query(`
      SELECT id FROM directus_users WHERE email = 'test@admin.com'
    `);
    
    if (adminResult.rows.length === 0) {
      console.log('❌ Admin user not found');
      return;
    }
    
    const adminId = adminResult.rows[0].id;
    console.log('👤 Admin user ID:', adminId);
    
    // Get a category ID
    const categoryResult = await client.query(`
      SELECT id FROM blog_categories LIMIT 1
    `);
    
    let categoryId = null;
    if (categoryResult.rows.length > 0) {
      categoryId = categoryResult.rows[0].id;
      console.log('📁 Using category ID:', categoryId);
    }
    
    // Create sample blog posts
    const samplePosts = [
      {
        title: 'Bun venit în secțiunea de blog!',
        slug: 'bun-venit-in-sectiunea-de-blog',
        excerpt: 'Prima postare din blog-ul nostru dedicat teatrului și artelor spectacolului.',
        content: `Salutare și bun venit în noua secțiune de blog a platformei noastre!

Aici veți găsi:
• Ultimele știri din lumea teatrului românesc
• Recenzii și prezentări de spectacole
• Interviuri cu artiști și personalități din domeniu
• Articole de opinie și analize

Ne bucurăm să vă avem alături în această călătorie prin universul fascinant al artelor spectacolului. Rămâneți aproape pentru conținut nou și interesant!`,
        status: 'published',
        is_featured: true,
        tags: ['bun venit', 'știri', 'teatru'],
        category_id: categoryId,
        author_id: adminId
      },
      {
        title: 'Tendințe în teatrul contemporan românesc',
        slug: 'tendinte-in-teatrul-contemporan-romanesc',
        excerpt: 'O analiză a principalelor direcții artistice din teatrul românesc actual.',
        content: `Teatrul românesc contemporan se află într-o continuă evoluție, explorând noi forme de expresie și abordări artistice inovatoare.

Principalele tendințe observate:

**1. Teatrul documentary**
Multe producții moderne se bazează pe cercetare și documente reale, aducând pe scenă povești autentice din societatea românească.

**2. Teatrul participativ**
Spectatorii nu mai sunt doar observatori pasivi, ci devin parte integrantă din experiența teatrală.

**3. Tehnologia în teatru**
Folosirea proiecțiilor video, sunetului spațial și a realității augmentate pentru a crea experiențe immersive.

**4. Teme sociale actuale**
Abordarea problemelor contemporane: migrația, schimbările climatice, inegalitatea socială.

Aceste tendințe reflectă dorința teatrului românesc de a rămâne relevant și de a se conecta cu publicul modern.`,
        status: 'published',
        is_featured: false,
        tags: ['teatru contemporan', 'tendințe', 'analiză'],
        category_id: categoryId,
        author_id: adminId
      },
      {
        title: 'Interviu imaginar cu un regizor de teatru',
        slug: 'interviu-imaginar-cu-un-regizor-de-teatru',
        excerpt: 'Un dialog fictiv despre provocările și bucuriile meseriei de regizor în teatrul de azi.',
        content: `**Intervievator**: Ce vă motivează să continuați să faceți teatru în epoca digitală?

**Regizor**: Teatrul are ceva magic pe care tehnologia nu o poate replica complet - prezența fizică, energia care circulă între actori și spectatori. Este o experiență umană directă, fără filtre.

**I**: Care sunt principalele provocări cu care vă confruntați?

**R**: Bugetele limitate, găsirea actorilor potriviți, și mai ales menținerea interesului publicului tânăr. Trebuie să fim creativi în abordări, să nu rămânem în zona de confort.

**I**: Ce sfat ați da tinerilor care vor să se implice în teatru?

**R**: Să citească mult, să se uite la teatru din toate părțile lumii, să experimenteze. Teatrul este un limbaj universal, dar fiecare cultură îi aduce nuanțe particulare.

**I**: Cum vedeți viitorul teatrului românesc?

**R**: Optimist! Avem talente excepționale, tradiții puternice. Trebuie doar să găsim echilibrul între păstrarea valorilor clasice și inovația necesară pentru a atrage noi generații.`,
        status: 'draft',
        is_featured: false,
        tags: ['interviu', 'regizor', 'teatru românesc'],
        category_id: categoryId,
        author_id: adminId
      }
    ];
    
    console.log('📝 Creating sample blog posts...');
    
    for (const post of samplePosts) {
      await client.query(`
        INSERT INTO blog_posts 
        (title, slug, excerpt, content, status, is_featured, tags, category_id, author_id, published_at, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
      `, [
        post.title,
        post.slug,
        post.excerpt,
        post.content,
        post.status,
        post.is_featured,
        post.tags,
        post.category_id,
        post.author_id,
        post.status === 'published' ? 'NOW()' : null
      ]);
      
      console.log(`✅ Created post: ${post.title}`);
    }
    
    console.log('🎉 Sample blog posts created successfully!');
    
    // Show stats
    const stats = await client.query(`
      SELECT 
        COUNT(*) as total_posts,
        COUNT(CASE WHEN status = 'published' THEN 1 END) as published_posts,
        COUNT(CASE WHEN is_featured = true THEN 1 END) as featured_posts
      FROM blog_posts
    `);
    
    console.log('📊 Blog stats:', stats.rows[0]);
    
  } catch (error) {
    console.error('❌ Error creating sample posts:', error);
  } finally {
    if (client) {
      client.release();
    }
    await pool.end();
  }
}

createSampleBlogPosts();
