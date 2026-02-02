-- ============================================================================
-- Production Team Tables Migration
-- ============================================================================
-- Creates normalized relationship tables for production credits and roles
-- - __production_credit: Links productions to persons/institutions with credit types
-- - __production_role: Links productions to actors with role names
-- ============================================================================

-- Drop tables if they exist (for clean re-run)
DROP TABLE IF EXISTS __production_role CASCADE;
DROP TABLE IF EXISTS __production_credit CASCADE;

-- ============================================================================
-- Table: __production_credit
-- Purpose: Store production crew/creative team (Prestații)
-- Links: production → person OR institution with credit type
-- ============================================================================
CREATE TABLE __production_credit (
    id SERIAL PRIMARY KEY,
    production_id INTEGER NOT NULL REFERENCES __production(id) ON DELETE CASCADE,
    person_id INTEGER REFERENCES __person(id) ON DELETE SET NULL,
    institution_id INTEGER REFERENCES __institution(id) ON DELETE SET NULL,
    credit_type VARCHAR(255) NOT NULL,
    rank INTEGER DEFAULT 0,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Ensure either person OR institution is set, but not both
    CONSTRAINT check_person_or_institution CHECK (
        (person_id IS NOT NULL AND institution_id IS NULL) OR
        (person_id IS NULL AND institution_id IS NOT NULL)
    )
);

-- Indexes for performance
CREATE INDEX idx_production_credit_production ON __production_credit(production_id);
CREATE INDEX idx_production_credit_person ON __production_credit(person_id);
CREATE INDEX idx_production_credit_institution ON __production_credit(institution_id);
CREATE INDEX idx_production_credit_type ON __production_credit(credit_type);

-- ============================================================================
-- Table: __production_role
-- Purpose: Store production cast/distribution (Distribuție)
-- Links: production → actor with free-text role name
-- ============================================================================
CREATE TABLE __production_role (
    id SERIAL PRIMARY KEY,
    production_id INTEGER NOT NULL REFERENCES __production(id) ON DELETE CASCADE,
    person_id INTEGER NOT NULL REFERENCES __person(id) ON DELETE SET NULL,
    role_name VARCHAR(500) NOT NULL,
    rank INTEGER DEFAULT 0,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_production_role_production ON __production_role(production_id);
CREATE INDEX idx_production_role_person ON __production_role(person_id);

-- ============================================================================
-- Comments for documentation
-- ============================================================================
COMMENT ON TABLE __production_credit IS 'Production crew and creative team members (directors, designers, etc.)';
COMMENT ON TABLE __production_role IS 'Production cast members with their character roles';

COMMENT ON COLUMN __production_credit.credit_type IS 'Type of credit: Regizor, Scenograf, Costumier, etc.';
COMMENT ON COLUMN __production_credit.rank IS 'Sort order for display (lower = higher priority)';
COMMENT ON COLUMN __production_role.role_name IS 'Character or role name (free text): Trahanache, Zoe, etc.';
COMMENT ON COLUMN __production_role.rank IS 'Sort order for display (lower = higher priority)';

-- ============================================================================
-- Grant permissions to REDACTED user
-- ============================================================================
GRANT ALL PRIVILEGES ON TABLE __production_credit TO REDACTED;
GRANT ALL PRIVILEGES ON TABLE __production_role TO REDACTED;
GRANT USAGE, SELECT ON SEQUENCE __production_credit_id_seq TO REDACTED;
GRANT USAGE, SELECT ON SEQUENCE __production_role_id_seq TO REDACTED;

-- ============================================================================
-- Verification queries
-- ============================================================================
-- Uncomment to verify tables were created successfully:
-- SELECT table_name, column_name, data_type, is_nullable
-- FROM information_schema.columns
-- WHERE table_name IN ('__production_credit', '__production_role')
-- ORDER BY table_name, ordinal_position;
