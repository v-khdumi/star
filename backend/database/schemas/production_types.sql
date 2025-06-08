-- Drop table if exists (for idempotent setup)
DROP TABLE IF EXISTS __production_type CASCADE;

-- Create production types table (matching old schema)
CREATE TABLE IF NOT EXISTS __production_type (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50),
    name VARCHAR(255) NOT NULL,
    name_en VARCHAR(255)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx___production_type_code ON __production_type(code);
CREATE INDEX IF NOT EXISTS idx___production_type_name ON __production_type(name);

-- Insert default production types
INSERT INTO __production_type (code, name, name_en) VALUES
('PREMIERE', 'Premieră', 'Premiere'),
('REVIVAL', 'Reluare', 'Revival'),
('GUEST', 'Spectacol oaspete', 'Guest Performance'),
('FESTIVAL', 'Festival', 'Festival'),
('TOUR', 'Turneu', 'Tour'),
('GALA', 'Gală', 'Gala'),
('WORKSHOP', 'Workshop', 'Workshop'),
('READING', 'Lectură scenică', 'Staged Reading'),
('SCHOOL', 'Spectacol școlar', 'School Performance'),
('AMATEUR', 'Spectacol amator', 'Amateur Performance')
ON CONFLICT DO NOTHING;

-- Comments on table
COMMENT ON TABLE __production_type IS 'Production types (matching old schema)';
