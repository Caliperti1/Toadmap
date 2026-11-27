-- Additive workspace configuration. Business-record schema remains version 3.
-- Existing installations receive their original demo identity in the bootstrap transaction.
ALTER TABLE workspace ADD COLUMN IF NOT EXISTS info jsonb;
