-- Drop table if exists (for idempotent setup)
DROP TABLE IF EXISTS __production_genre CASCADE;

-- Create production genres table (matching old schema)
CREATE TABLE IF NOT EXISTS __production_genre (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50),
    name VARCHAR(255) NOT NULL,
    name_en VARCHAR(255)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx___production_genre_code ON __production_genre(code);
CREATE INDEX IF NOT EXISTS idx___production_genre_name ON __production_genre(name);

-- Insert default production genres
INSERT INTO __production_genre (code, name, name_en) VALUES
('DRAMA', 'Dramă', 'Drama'),
('COMEDY', 'Comedie', 'Comedy'),
('TRAGEDY', 'Tragedie', 'Tragedy'),
('MUSICAL', 'Musical', 'Musical'),
('OPERA', 'Operă', 'Opera'),
('OPERETTA', 'Operetă', 'Operetta'),
('BALLET', 'Balet', 'Ballet'),
('FOLKLORE', 'Folclor', 'Folklore'),
('CONTEMPORARY', 'Contemporan', 'Contemporary'),
('CLASSICAL', 'Clasic', 'Classical')
ON CONFLICT DO NOTHING;

-- Comments on table
COMMENT ON TABLE __production_genre IS 'Production genres (matching old schema)';
