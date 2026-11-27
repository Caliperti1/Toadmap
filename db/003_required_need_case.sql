-- Every Need has an owning Case; legacy standalone Needs are moved to queued intake before this runs.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='need_case_required') THEN
    ALTER TABLE planning_record ADD CONSTRAINT need_case_required CHECK(kind<>'need' OR owner_case_id IS NOT NULL);
  END IF;
END $$;
