-- ICS-214 Activity Log schema

CREATE TABLE IF NOT EXISTS ics214_forms (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  description TEXT,
  deleted_at  TIMESTAMPTZ DEFAULT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ics214_entries (
  id          SERIAL PRIMARY KEY,
  form_id     INTEGER NOT NULL REFERENCES ics214_forms(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  deleted_at  TIMESTAMPTZ DEFAULT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ics214_forms_user_id        ON ics214_forms (user_id);
CREATE INDEX IF NOT EXISTS idx_ics214_forms_user_deleted    ON ics214_forms (user_id, deleted_at);
CREATE INDEX IF NOT EXISTS idx_ics214_entries_form_id       ON ics214_entries (form_id);
CREATE INDEX IF NOT EXISTS idx_ics214_entries_form_deleted  ON ics214_entries (form_id, deleted_at);

DROP TRIGGER IF EXISTS trg_ics214_forms_updated_at ON ics214_forms;
CREATE TRIGGER trg_ics214_forms_updated_at
  BEFORE UPDATE ON ics214_forms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
