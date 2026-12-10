-- Existing PostgreSQL databases already have required quantity and unit columns.
ALTER TABLE IF EXISTS inventory_entries ALTER COLUMN quantity DROP NOT NULL;
ALTER TABLE IF EXISTS inventory_entries ALTER COLUMN unit DROP NOT NULL;
