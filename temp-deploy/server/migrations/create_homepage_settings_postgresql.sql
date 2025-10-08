-- Migration pentru tabelul homepage_settings - PostgreSQL
-- Creați acest fișier pentru a gestiona setările paginii de start

CREATE TABLE IF NOT EXISTS homepage_settings (
  id SERIAL PRIMARY KEY,
  setting_key VARCHAR(100) UNIQUE NOT NULL,
  setting_value TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_by INTEGER REFERENCES __users(id)
);

-- Inserare valori default pentru setările homepage
INSERT INTO homepage_settings (setting_key, setting_value) VALUES
  ('hero_background_image', '/assets/images/production.png'),
  ('hero_background_opacity', '0.25'),
  ('hero_background_blend_mode', 'soft-light'),
  ('recent_section_title', 'Premiere recente')
ON CONFLICT (setting_key) DO NOTHING;

-- Index pentru performanță
CREATE INDEX IF NOT EXISTS idx_homepage_settings_key ON homepage_settings(setting_key);
