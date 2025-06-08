-- Drop table if exists (for idempotent setup)
DROP TABLE IF EXISTS __user CASCADE;

-- Create users table (using old application table name)
CREATE TABLE IF NOT EXISTS __user (  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(100) UNIQUE,
  password VARCHAR(100) NOT NULL,
  last_name VARCHAR(50),
  first_name VARCHAR(50),
  role VARCHAR(20) DEFAULT 'user',
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  account_expired BOOLEAN NOT NULL DEFAULT FALSE,
  account_locked BOOLEAN NOT NULL DEFAULT FALSE,
  credentials_expired BOOLEAN NOT NULL DEFAULT FALSE,  last_password_reset_date TIMESTAMP,
  last_admin_save_date TIMESTAMP,
  last_login TIMESTAMP,
  institution_id INTEGER,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create index on username
CREATE INDEX IF NOT EXISTS idx___user_username ON __user(username);

-- Create index on email
CREATE INDEX IF NOT EXISTS idx___user_email ON __user(email);

-- Comment on table
COMMENT ON TABLE __user IS 'User accounts for the Star CEMEC application (matching old schema)';

-- Comments on columns
COMMENT ON COLUMN __user.id IS 'Primary key';
COMMENT ON COLUMN __user.username IS 'Unique username for login';
COMMENT ON COLUMN __user.email IS 'User email address (optional, unique if provided)';
COMMENT ON COLUMN __user.password IS 'Hashed password';
COMMENT ON COLUMN __user.first_name IS 'User first name';
COMMENT ON COLUMN __user.last_name IS 'User last name';
COMMENT ON COLUMN __user.role IS 'User role (user, moderator, admin)';
COMMENT ON COLUMN __user.enabled IS 'Whether the user account is enabled';
COMMENT ON COLUMN __user.account_expired IS 'Whether the user account is expired';
COMMENT ON COLUMN __user.account_locked IS 'Whether the user account is locked';
COMMENT ON COLUMN __user.credentials_expired IS 'Whether the user credentials are expired';
COMMENT ON COLUMN __user.last_password_reset_date IS 'Timestamp of last password reset';
COMMENT ON COLUMN __user.last_admin_save_date IS 'Timestamp of last admin save';
COMMENT ON COLUMN __user.last_login IS 'Timestamp of last login';
COMMENT ON COLUMN __user.institution_id IS 'Reference to institution';