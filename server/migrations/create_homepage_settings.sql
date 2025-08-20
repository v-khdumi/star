-- Migration pentru tabelul homepage_settings
-- Creați acest fișier pentru a gestiona setările paginii de start

CREATE TABLE IF NOT EXISTS homepage_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  setting_key TEXT UNIQUE NOT NULL,
  setting_value TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT
);

-- Inserare valori default pentru imaginea de fundal
INSERT OR IGNORE INTO homepage_settings (setting_key, setting_value) VALUES
  ('hero_background_image', '/assets/images/production.png'),
  ('hero_background_opacity', '0.25'),
  ('hero_background_blend_mode', 'soft-light');

-- Index pentru performanță
CREATE INDEX IF NOT EXISTS idx_homepage_settings_key ON homepage_settings(setting_key);
