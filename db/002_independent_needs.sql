-- Ownership is physically indexed and constrained in PostgreSQL, not merely hidden in the UI.
DROP INDEX IF EXISTS case_demand;
ALTER TABLE planning_record ADD COLUMN IF NOT EXISTS owner_case_id text GENERATED ALWAYS AS
  (CASE WHEN kind IN ('need','milestone') THEN nullif(data->>'case','') END) STORED;
ALTER TABLE planning_record ADD COLUMN IF NOT EXISTS assigned_milestone_id text GENERATED ALWAYS AS
  (CASE WHEN kind='need' THEN nullif(data->>'milestone','') END) STORED;
CREATE INDEX IF NOT EXISTS need_owner_case ON planning_record(owner_case_id) WHERE kind='need';
CREATE INDEX IF NOT EXISTS need_milestone ON planning_record(assigned_milestone_id) WHERE kind='need';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='need_case_fk') THEN
    ALTER TABLE planning_record ADD CONSTRAINT need_case_fk FOREIGN KEY(owner_case_id) REFERENCES planning_record(id) DEFERRABLE INITIALLY DEFERRED;
    ALTER TABLE planning_record ADD CONSTRAINT need_milestone_fk FOREIGN KEY(assigned_milestone_id) REFERENCES planning_record(id) DEFERRABLE INITIALLY DEFERRED;
    ALTER TABLE planning_record ADD CONSTRAINT no_legacy_need_records CHECK(kind NOT IN ('caseNeed','scope'));
    ALTER TABLE planning_record ADD CONSTRAINT need_case_scalar CHECK(kind<>'need' OR (jsonb_typeof(data->'case') IS NULL OR jsonb_typeof(data->'case')='string'));
    ALTER TABLE planning_record ADD CONSTRAINT need_milestone_scalar CHECK(kind<>'need' OR (jsonb_typeof(data->'milestone') IS NULL OR jsonb_typeof(data->'milestone')='string'));
  END IF;
END $$;
CREATE OR REPLACE FUNCTION check_need_ownership() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM planning_record n
    LEFT JOIN planning_record c ON c.id=n.owner_case_id
    LEFT JOIN planning_record m ON m.id=n.assigned_milestone_id
    WHERE n.kind IN ('need','milestone') AND (
      (n.owner_case_id IS NOT NULL AND c.kind IS DISTINCT FROM 'case') OR
      (n.assigned_milestone_id IS NOT NULL AND (m.kind IS DISTINCT FROM 'milestone' OR n.owner_case_id IS NULL OR m.owner_case_id IS DISTINCT FROM n.owner_case_id))
    )
  ) THEN RAISE EXCEPTION 'A Need milestone must belong to its Case'; END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS need_ownership ON planning_record;
CREATE CONSTRAINT TRIGGER need_ownership AFTER INSERT OR UPDATE OR DELETE ON planning_record
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_need_ownership();
