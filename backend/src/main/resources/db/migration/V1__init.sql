-- Each Teaz user's customized portal (user_id: Keycloak "sub"). layout: the
-- frontend's layout JSON (tiles in order, with type and size). No row: the
-- user never customized, or reset, and gets the frontend's default layout.
CREATE TABLE portal_layout (
    user_id    varchar PRIMARY KEY,
    layout     varchar NOT NULL,
    updated_at timestamp with time zone NOT NULL
);
