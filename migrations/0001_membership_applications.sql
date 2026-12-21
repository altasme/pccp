-- Membership applications from the website form. Read by the future PCCP admin panel (not built yet).
CREATE TABLE IF NOT EXISTS membership_applications (
  id TEXT PRIMARY KEY,                 -- random UUID
  created_at TEXT NOT NULL,            -- ISO 8601, UTC
  status TEXT NOT NULL DEFAULT 'new',  -- new | in_review | approved | declined | archived (set by the admin panel)
  locale TEXT NOT NULL,                -- en | pl, the language the form was filled in
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  organization TEXT NOT NULL,
  data TEXT NOT NULL,                  -- the full application as JSON (all form fields)
  form_version INTEGER NOT NULL,
  ip_hash TEXT,                        -- SHA-256 of IP + day, only for rate limiting; never the IP itself
  user_agent TEXT,
  notes TEXT,                          -- reserved for the admin panel
  reviewed_at TEXT,
  reviewed_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_applications_status ON membership_applications (status, created_at);
CREATE INDEX IF NOT EXISTS idx_applications_rate ON membership_applications (ip_hash, created_at);
