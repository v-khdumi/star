-- SQL Migration pentru crearea tabelelor de blog

-- Table: blog_categories
CREATE TABLE IF NOT EXISTS blog_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(50) DEFAULT '#3498db', -- added to match routes
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: blog_authors
CREATE TABLE IF NOT EXISTS blog_authors (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    avatar_url VARCHAR(255),
    bio TEXT,
    user_id INTEGER,  -- Link opțional către tabelul users existent
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: blog_posts
CREATE TABLE IF NOT EXISTS blog_posts (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    excerpt TEXT, -- renamed from summary to match routes
    content TEXT NOT NULL,
    featured_image VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'draft',  -- draft, published, archived
    author_id INTEGER,  -- changed to be compatible with directus_users
    category_id INTEGER REFERENCES blog_categories(id),
    view_count INTEGER DEFAULT 0, -- added to match routes
    is_featured BOOLEAN DEFAULT FALSE, -- added to match routes
    tags TEXT[], -- added to match routes
    published_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: blog_tags
CREATE TABLE IF NOT EXISTS blog_tags (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: blog_posts_tags (junction table for many-to-many relationship)
CREATE TABLE IF NOT EXISTS blog_posts_tags (
    post_id INTEGER REFERENCES blog_posts(id) ON DELETE CASCADE,
    tag_id INTEGER REFERENCES blog_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (post_id, tag_id)
);

-- Table: blog_post_images (for gallery images)
CREATE TABLE IF NOT EXISTS blog_post_images (
    id SERIAL PRIMARY KEY,
    blog_post_id INTEGER REFERENCES blog_posts(id) ON DELETE CASCADE,
    image_id VARCHAR(255) NOT NULL, -- references directus_files.id
    title VARCHAR(255),
    description TEXT,
    rank INTEGER DEFAULT 0, -- order of images in gallery
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: blog_comments (optional - for future implementation)
CREATE TABLE IF NOT EXISTS blog_comments (
    id SERIAL PRIMARY KEY,
    post_id INTEGER REFERENCES blog_posts(id) ON DELETE CASCADE,
    author_name VARCHAR(255) NOT NULL,
    author_email VARCHAR(255),
    content TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',  -- pending, approved, spam
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Insert default category
INSERT INTO blog_categories (name, slug, description)
VALUES ('General', 'general', 'Articole generale despre teatru și proiect')
ON CONFLICT (slug) DO NOTHING;

-- Insert default author
INSERT INTO blog_authors (name, email, bio)
VALUES ('Administrator', 'admin@example.com', 'Administrator al platformei')
ON CONFLICT DO NOTHING;

-- Create updated_at function and triggers
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = now(); 
   RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_blog_categories_modtime
    BEFORE UPDATE ON blog_categories
    FOR EACH ROW
    EXECUTE PROCEDURE update_modified_column();

CREATE TRIGGER update_blog_authors_modtime
    BEFORE UPDATE ON blog_authors
    FOR EACH ROW
    EXECUTE PROCEDURE update_modified_column();

CREATE TRIGGER update_blog_posts_modtime
    BEFORE UPDATE ON blog_posts
    FOR EACH ROW
    EXECUTE PROCEDURE update_modified_column();

CREATE TRIGGER update_blog_post_images_modtime
    BEFORE UPDATE ON blog_post_images
    FOR EACH ROW
    EXECUTE PROCEDURE update_modified_column();

CREATE TRIGGER update_blog_comments_modtime
    BEFORE UPDATE ON blog_comments
    FOR EACH ROW
    EXECUTE PROCEDURE update_modified_column();