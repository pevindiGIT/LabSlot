CREATE TABLE resources (
    id          UUID          PRIMARY KEY,
    name        VARCHAR(100)  NOT NULL,
    description VARCHAR(1000),
    type        VARCHAR(20)   NOT NULL CONSTRAINT resources_type_check CHECK (type IN ('LAB', 'EQUIPMENT')),
    location    VARCHAR(150)  NOT NULL,
    capacity    INTEGER       CONSTRAINT resources_capacity_check CHECK (capacity > 0),
    quantity    INTEGER       NOT NULL CONSTRAINT resources_quantity_check CHECK (quantity > 0),
    status      VARCHAR(20)   NOT NULL CONSTRAINT resources_status_check CHECK (status IN ('ACTIVE', 'INACTIVE')),
    created_at  TIMESTAMPTZ   NOT NULL,
    updated_at  TIMESTAMPTZ   NOT NULL
);

CREATE INDEX resources_type_idx ON resources (type);
CREATE INDEX resources_status_idx ON resources (status);
-- The location filter ignores case.
CREATE INDEX resources_location_idx ON resources (lower(location));
