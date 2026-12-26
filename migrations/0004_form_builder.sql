-- Membership form builder. Adds tables and columns only; no existing row is changed.
--
-- The application form is stored as a definition (src/lib/form-schema.ts). Each publish is a new row of form_versions,
-- so any earlier form can be restored; site_state.form_revision names the live one (0 = the built-in form). The
-- builder's unpublished work is one autosaved draft.
ALTER TABLE site_state ADD COLUMN form_revision INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS form_versions (
  version INTEGER PRIMARY KEY,
  definition TEXT NOT NULL,               -- JSON form definition, checked by sanitizeForm() before it is stored
  summary TEXT,
  published_at TEXT NOT NULL,
  published_by TEXT
);

CREATE TABLE IF NOT EXISTS form_draft (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  definition TEXT NOT NULL,
  base_revision INTEGER NOT NULL,         -- the live form the draft started from
  updated_at TEXT NOT NULL,
  updated_by TEXT
);

-- Each application keeps the questions it answered, so it still reads correctly after the form changes.
ALTER TABLE membership_applications ADD COLUMN form_revision INTEGER NOT NULL DEFAULT 0;
ALTER TABLE membership_applications ADD COLUMN form_snapshot TEXT;
ALTER TABLE membership_applications ADD COLUMN membership_type_label TEXT;
