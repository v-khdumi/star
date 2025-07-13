const pool = require('./config/database');

async function createSamplePublishedPost() {
  try {
    console.log('🚀 Creating sample published blog post...');
    
    // First, let's get a user to use as author
    const userResult = await pool.query(`
      SELECT id, first_name, last_name, email 
      FROM directus_users 
      WHERE role = 'Administrator' 
      LIMIT 1
    `);
    
    if (userResult.rows.length === 0) {
      console.error('❌ No administrator user found');
      return;
    }
    
    const author = userResult.rows[0];
    console.log('👤 Using author:', author.first_name, author.last_name);
    
    // Create a sample published blog post
    const blogPostData = {
      title: 'Bun venit pe blogul teatrului românesc!',
      slug: 'bun-venit-pe-blogul-teatrului-romanesc',
      excerpt: 'Primul nostru articol pe blogul dedicat teatrului românesc. Descoperă știri, interviuri și articole despre lumea teatrului din România.',
      content: `
<h2>Bun venit pe blogul nostru!</h2>

<p>Suntem bucuroși să vă prezentăm primul articol de pe blogul nostru dedicat teatrului românesc. Acest spațiu va fi casa tuturor celor pasionați de arta teatrală din România.</p>

<h3>Ce veți găsi aici:</h3>
<ul>
  <li><strong>Știri din lumea teatrului</strong> - Cele mai recente noutăți despre spectacole, premiere și evenimente teatrale</li>
  <li><strong>Interviuri exclusive</strong> - Conversații cu actorii, regizorii și personalitățile importante ale teatrului românesc</li>
  <li><strong>Recenzii de spectacole</strong> - Analize profesionale ale celor mai importante producții teatrale</li>
  <li><strong>Articole de fond</strong> - Materiale despre istoria și evoluția teatrului românesc</li>
</ul>

<h3>Misiunea noastră</h3>
<p>Scopul nostru este să promovăm și să păstrăm vie tradiția teatrală românească, să sprijinim artiștii contemporani și să educăm publicul despre importanța teatrului în cultura noastră.</p>

<p>Vă invităm să ne urmăriți pentru a fi la curent cu tot ce se întâmplă în lumea teatrului românesc!</p>

<blockquote>
  <p>"Teatrul este oglinda societății - ne arată cine suntem și cine putem deveni."</p>
</blockquote>

<p>Rămâneți aproape pentru mai multe articole interesante!</p>
      `,
      status: 'published',
      is_featured: true,
      author_id: author.id,
      published_at: new Date(),
      view_count: 0,
      tags: ['teatru', 'cultura', 'românia', 'bun-venit']
    };
    
    const result = await pool.query(`
      INSERT INTO blog_posts (
        title, slug, excerpt, content, status, is_featured, 
        author_id, published_at, view_count, tags
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `, [
      blogPostData.title,
      blogPostData.slug,
      blogPostData.excerpt,
      blogPostData.content,
      blogPostData.status,
      blogPostData.is_featured,
      blogPostData.author_id,
      blogPostData.published_at,
      blogPostData.view_count,
      blogPostData.tags
    ]);
    
    console.log('✅ Sample blog post created successfully!');
    console.log('📄 Post details:', {
      id: result.rows[0].id,
      title: result.rows[0].title,
      status: result.rows[0].status,
      published_at: result.rows[0].published_at,
      is_featured: result.rows[0].is_featured
    });
    
    // Let's also create a blog category if it doesn't exist
    const categoryResult = await pool.query(`
      INSERT INTO blog_categories (name, slug, description, color)
      VALUES ('Generale', 'generale', 'Articole generale despre teatrul românesc', '#3B82F6')
      ON CONFLICT (slug) DO NOTHING
      RETURNING *
    `);
    
    if (categoryResult.rows.length > 0) {
      console.log('✅ Blog category created:', categoryResult.rows[0].name);
    } else {
      console.log('ℹ️ Blog category already exists');
    }
    
    console.log('🎉 Sample content created successfully!');
    console.log('🌐 You can now visit the blog page to see the published post');
    
  } catch (error) {
    console.error('❌ Error creating sample blog post:', error);
  } finally {
    await pool.end();
  }
}

createSamplePublishedPost();
