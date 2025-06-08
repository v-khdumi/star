-- Drop table if exists (for idempotent setup)
DROP TABLE IF EXISTS __institution_type CASCADE;

-- Create institution types table (matching old schema)
CREATE TABLE IF NOT EXISTS __institution_type (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50),
    name VARCHAR(255) NOT NULL,
    name_en VARCHAR(255)
);

-- Create index on code
CREATE INDEX IF NOT EXISTS idx___institution_type_code ON __institution_type(code);

-- Create index on name
CREATE INDEX IF NOT EXISTS idx___institution_type_name ON __institution_type(name);

-- Insert default institution types
INSERT INTO __institution_type (code, name, name_en) VALUES 
    ('THEATRE', 'Teatru', 'Theatre'),
    ('OPERA', 'Opera', 'Opera'),
    ('MUSIC', 'Muzica', 'Music'),
    ('DANCE', 'Dans', 'Dance'),
    ('CULTURAL', 'Centru Cultural', 'Cultural Center')
ON CONFLICT DO NOTHING;
