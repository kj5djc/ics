-- ICS-205 Incident Radio Communications Plan schema

CREATE TABLE IF NOT EXISTS ics205_forms (
  id                              SERIAL PRIMARY KEY,
  user_id                         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  incident_name                   TEXT NOT NULL,
  date_prepared                   DATE,
  time_prepared                   VARCHAR(10),
  operational_period_date_from    DATE,
  operational_period_date_to      DATE,
  operational_period_time_from    VARCHAR(10),
  operational_period_time_to      VARCHAR(10),
  special_instructions            TEXT,
  prepared_by_name                TEXT,
  prepared_by_position            TEXT,
  approved_by_name                TEXT,
  approved_by_datetime            TEXT,
  deleted_at                      TIMESTAMPTZ DEFAULT NULL,
  created_at                      TIMESTAMPTZ DEFAULT NOW(),
  updated_at                      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ics205_radio_channels (
  id              SERIAL PRIMARY KEY,
  form_id         INTEGER NOT NULL REFERENCES ics205_forms(id) ON DELETE CASCADE,
  zone            TEXT,
  channel_number  TEXT,
  function        TEXT,
  channel_name    TEXT,
  assignment      TEXT,
  rx_freq         TEXT,
  rx_tone         TEXT,
  tx_freq         TEXT,
  tx_tone         TEXT,
  mode            TEXT,
  remarks         TEXT,
  sort_order      INTEGER DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ics205_forms_user_id       ON ics205_forms (user_id);
CREATE INDEX IF NOT EXISTS idx_ics205_forms_user_deleted   ON ics205_forms (user_id, deleted_at);
CREATE INDEX IF NOT EXISTS idx_ics205_channels_form_id     ON ics205_radio_channels (form_id);

DROP TRIGGER IF EXISTS trg_ics205_forms_updated_at ON ics205_forms;
CREATE TRIGGER trg_ics205_forms_updated_at
  BEFORE UPDATE ON ics205_forms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
