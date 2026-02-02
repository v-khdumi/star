-- Migration: Create production_bibliography table
-- Date: 2025-11-24
-- Purpose: Add support for bibliography entries (articles, reviews, references)

-- Create production_bibliography table
CREATE TABLE IF NOT EXISTS __production_bibliography (
  id SERIAL PRIMARY KEY,
  production_id INTEGER NOT NULL,
  article_title VARCHAR(500),
  publication_title VARCHAR(500),
  author VARCHAR(255),
  publication_year INTEGER,
  publication_date VARCHAR(100),
  url TEXT,
  notes TEXT,
  rank INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (production_id) REFERENCES __production(id) ON DELETE CASCADE
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_production_bibliography_production_id 
  ON __production_bibliography(production_id);

CREATE INDEX IF NOT EXISTS idx_production_bibliography_rank 
  ON __production_bibliography(rank);

-- Comments
COMMENT ON TABLE __production_bibliography IS 'Bibliography entries (articles, reviews, references) for productions';
COMMENT ON COLUMN __production_bibliography.production_id IS 'Reference to production';
COMMENT ON COLUMN __production_bibliography.article_title IS 'Title of article/review';
COMMENT ON COLUMN __production_bibliography.publication_title IS 'Title of publication/journal';
COMMENT ON COLUMN __production_bibliography.author IS 'Author of article';
COMMENT ON COLUMN __production_bibliography.publication_year IS 'Year of publication';
COMMENT ON COLUMN __production_bibliography.url IS 'Link to article (if available)';
COMMENT ON COLUMN __production_bibliography.rank IS 'Display order';
