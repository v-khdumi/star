-- Drop table if exists
DROP TABLE IF EXISTS __user_authority CASCADE;

-- Create __user_authority junction table (matching old schema)
CREATE TABLE IF NOT EXISTS __user_authority (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES __user(id) ON DELETE CASCADE,
    authority_id INTEGER NOT NULL REFERENCES __authority(id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx___user_authority_user_id ON __user_authority(user_id);
CREATE INDEX IF NOT EXISTS idx___user_authority_authority_id ON __user_authority(authority_id);

-- Add unique constraint to prevent duplicate user-authority combinations
CREATE UNIQUE INDEX IF NOT EXISTS idx___user_authority_unique ON __user_authority(user_id, authority_id);

-- Comments on table
COMMENT ON TABLE __user_authority IS 'Junction table linking users to their authorities (matching old schema)';
COMMENT ON COLUMN __user_authority.user_id IS 'Reference to user';
COMMENT ON COLUMN __user_authority.authority_id IS 'Reference to authority/role';
