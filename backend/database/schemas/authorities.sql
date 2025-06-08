-- Drop table if exists
DROP TABLE IF EXISTS __authority CASCADE;

-- Create __authority table (matching old schema)
CREATE TABLE IF NOT EXISTS __authority (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    description VARCHAR(255)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx___authority_name ON __authority(name);

-- Insert default authorities
INSERT INTO __authority (name, description) VALUES 
    ('ADMIN', 'Full system administrator with all permissions'),
    ('MODERATOR', 'Content moderator with edit and approve permissions'),
    ('EDITOR', 'Content editor with create and edit permissions'),
    ('USER', 'Regular user with basic permissions'),
    ('CONTRIBUTOR', 'Contributor with limited content creation permissions'),
    ('VIEWER', 'Read-only access to content')
ON CONFLICT DO NOTHING;

-- Comments on table
COMMENT ON TABLE __authority IS 'System authorities/roles for users (matching old schema)';
COMMENT ON COLUMN __authority.name IS 'Authority name (e.g., ADMIN, MODERATOR)';
COMMENT ON COLUMN __authority.description IS 'Human-readable description of the authority';
