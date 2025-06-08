-- Drop table if exists
DROP TABLE IF EXISTS __institution_image CASCADE;

-- Create __institution_image table (matching old schema)
CREATE TABLE IF NOT EXISTS __institution_image (
    id SERIAL PRIMARY KEY,
    institution_id INTEGER,
    image_id VARCHAR(255),
    title VARCHAR(255),
    description TEXT,
    position VARCHAR(50),
    rank INTEGER
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx___institution_image_institution_id ON __institution_image(institution_id);
CREATE INDEX IF NOT EXISTS idx___institution_image_rank ON __institution_image(rank);

-- Comments on table
COMMENT ON TABLE __institution_image IS 'Institution images (matching old schema)';
