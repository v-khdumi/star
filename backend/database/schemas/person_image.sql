-- Drop table if exists
DROP TABLE IF EXISTS __person_image CASCADE;

-- Create __person_image table (matching old schema)
CREATE TABLE IF NOT EXISTS __person_image (
    id SERIAL PRIMARY KEY,
    person_id INTEGER,
    image_id VARCHAR(255)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx___person_image_person_id ON __person_image(person_id);

-- Comments on table
COMMENT ON TABLE __person_image IS 'Person images (matching old schema)';
