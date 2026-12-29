CREATE SEQUENCE booking_reference_seq;

CREATE TABLE bookings (
    id               UUID         PRIMARY KEY,
    reference        VARCHAR(30)  NOT NULL CONSTRAINT bookings_reference_key UNIQUE,
    user_id          BIGINT       NOT NULL CONSTRAINT bookings_user_fk REFERENCES users (id),
    resource_id      UUID         NOT NULL CONSTRAINT bookings_resource_fk REFERENCES resources (id),
    start_time       TIMESTAMPTZ  NOT NULL,
    end_time         TIMESTAMPTZ  NOT NULL,
    purpose          VARCHAR(500) NOT NULL,
    status           VARCHAR(20)  NOT NULL CONSTRAINT bookings_status_check
                         CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'COMPLETED')),
    reviewed_by      BIGINT       CONSTRAINT bookings_reviewer_fk REFERENCES users (id),
    reviewed_at      TIMESTAMPTZ,
    rejection_reason VARCHAR(500),
    created_at       TIMESTAMPTZ  NOT NULL,
    updated_at       TIMESTAMPTZ  NOT NULL,
    CONSTRAINT bookings_time_check CHECK (end_time > start_time),
    CONSTRAINT bookings_review_check CHECK ((reviewed_by IS NULL) = (reviewed_at IS NULL)),
    CONSTRAINT bookings_rejection_check CHECK ((status = 'REJECTED') = (rejection_reason IS NOT NULL))
);

-- Serves the overlap check and resource filtering.
CREATE INDEX bookings_resource_idx ON bookings (resource_id, status, start_time);
CREATE INDEX bookings_user_idx ON bookings (user_id, start_time);
CREATE INDEX bookings_status_idx ON bookings (status);
CREATE INDEX bookings_time_idx ON bookings (start_time, end_time);
