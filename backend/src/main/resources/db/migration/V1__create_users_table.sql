CREATE TABLE users (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name  VARCHAR(100) NOT NULL,
    -- Stored trimmed and lower-cased by the application, so uniqueness ignores case.
    -- The unique constraint also provides the index for email lookups.
    email      VARCHAR(254) NOT NULL CONSTRAINT users_email_key UNIQUE,
    password   VARCHAR(100) NOT NULL,
    role       VARCHAR(20)  NOT NULL CONSTRAINT users_role_check CHECK (role IN ('STUDENT', 'LECTURER', 'ADMIN')),
    created_at TIMESTAMPTZ  NOT NULL,
    updated_at TIMESTAMPTZ  NOT NULL
);
