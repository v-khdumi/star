-- Drop table if exists
DROP TABLE IF EXISTS __production_article CASCADE;

-- Create __production_article table (matching old schema)
CREATE TABLE IF NOT EXISTS __production_article (
    id SERIAL PRIMARY KEY,
    production_id INTEGER,
    article_id VARCHAR(255)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx___production_article_production_id ON __production_article(production_id);

-- Comments on table
COMMENT ON TABLE __production_article IS 'Production articles (matching old schema)';
