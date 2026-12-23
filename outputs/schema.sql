CREATE SCHEMA IF NOT EXISTS pine;
CREATE TABLE IF NOT EXISTS pine.settings(id int PRIMARY KEY CHECK(id=1),body jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS pine.reservations(id text PRIMARY KEY,body jsonb NOT NULL CHECK(body->>'id'=id));
CREATE UNIQUE INDEX IF NOT EXISTS pine_ref ON pine.reservations((body->>'ref'));
CREATE TABLE IF NOT EXISTS pine.history(revision integer PRIMARY KEY,stamp timestamptz NOT NULL,body jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS pine.photos(id text PRIMARY KEY,created timestamptz DEFAULT now(),jpeg bytea NOT NULL);
CREATE TABLE IF NOT EXISTS pine.sessions(token text PRIMARY KEY,expires timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS pine.limits(bucket text PRIMARY KEY,expires timestamptz NOT NULL,hits integer NOT NULL);
