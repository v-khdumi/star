-- Drop table if exists (for idempotent setup)
DROP TABLE IF EXISTS __production_category CASCADE;

-- Create production categories table (matching old schema)
CREATE TABLE IF NOT EXISTS __production_category (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    name_en VARCHAR(255)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx___production_category_name ON __production_category(name);

-- Insert default production categories
INSERT INTO __production_category (name, name_en) VALUES
('Teatru Dramatic', 'Drama Theatre'),
('Teatru Muzical', 'Musical Theatre'),
('Operă', 'Opera'),
('Operetă', 'Operetta'),
('Balet', 'Ballet'),
('Dans Contemporan', 'Contemporary Dance'),
('Teatru pentru Copii', 'Children Theatre'),
('Teatru de Păpuși', 'Puppet Theatre'),
('Teatru Experimental', 'Experimental Theatre'),
('Monodramă', 'Monodrama'),
('Recital', 'Recital'),
('Concert', 'Concert')
ON CONFLICT DO NOTHING;

-- Comments on table
COMMENT ON TABLE __production_category IS 'Production categories (matching old schema)';
