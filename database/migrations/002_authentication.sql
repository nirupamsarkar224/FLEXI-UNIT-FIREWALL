BEGIN;

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY,
    email VARCHAR(254) NOT NULL,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    password_changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT users_email_format
        CHECK (email = LOWER(TRIM(email))),

    CONSTRAINT users_status_check
        CHECK (status IN ('pending', 'active', 'suspended', 'disabled')),

    CONSTRAINT users_password_hash_check
        CHECK (LENGTH(password_hash) BETWEEN 50 AND 500)
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique
ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS organization_memberships (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL
        REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    role VARCHAR(40) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT membership_role_check
        CHECK (
            role IN (
                'organization_admin',
                'security_admin',
                'operator',
                'viewer'
            )
        ),

    CONSTRAINT membership_status_check
        CHECK (
            status IN ('pending', 'active', 'suspended', 'revoked')
        ),

    CONSTRAINT unique_organization_membership
        UNIQUE (organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS membership_user_index
ON organization_memberships(user_id);

CREATE INDEX IF NOT EXISTS membership_organization_index
ON organization_memberships(organization_id);

CREATE TABLE IF NOT EXISTS revoked_access_tokens (
    token_id UUID PRIMARY KEY,
    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS revoked_tokens_expiry_index
ON revoked_access_tokens(expires_at);

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL
        REFERENCES organizations(id) ON DELETE CASCADE,

    token_hash BYTEA NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    revoked_at TIMESTAMPTZ,

    CONSTRAINT refresh_token_hash_length
        CHECK (OCTET_LENGTH(token_hash) = 32)
);

CREATE INDEX IF NOT EXISTS refresh_tokens_user_index
ON refresh_tokens(user_id);

CREATE INDEX IF NOT EXISTS refresh_tokens_expiry_index
ON refresh_tokens(expires_at);

COMMIT;
