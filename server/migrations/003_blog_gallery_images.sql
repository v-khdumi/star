-- SQL pentru adăugarea tabelei de imagini blog
CREATE TABLE IF NOT EXISTS blog_post_images (
    id SERIAL PRIMARY KEY,
    post_id INTEGER REFERENCES blog_posts(id) ON DELETE CASCADE,
    filename VARCHAR(255) NOT NULL,
    image_data TEXT NOT NULL, -- Base64 encoded image data
    content_type VARCHAR(100) NOT NULL,
    file_size INTEGER,
    position INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_blog_post_images_post_id ON blog_post_images(post_id);
CREATE INDEX IF NOT EXISTS idx_blog_post_images_position ON blog_post_images(post_id, position);

-- Make category_id nullable in blog_posts (pentru ca nu mai folosim categorii)
ALTER TABLE blog_posts ALTER COLUMN category_id DROP NOT NULL;
