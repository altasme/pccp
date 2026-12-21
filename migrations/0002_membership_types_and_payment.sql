-- Membership types (corporate, individual, institutional at one fee) and bank transfer payment tracking.
-- Rebuilds the table and keeps every existing application. Rows from form version 1 had no type and no payment
-- token: they become 'corporate' with a note, and their payment can be recorded by PCCP in the admin panel.
CREATE TABLE membership_applications_v2 (
  id TEXT PRIMARY KEY,                       -- random UUID
  reference TEXT NOT NULL UNIQUE,            -- PCCP-XXXXXXXX (first 8 hex digits of id), used on the bank transfer
  created_at TEXT NOT NULL,                  -- ISO 8601, UTC
  status TEXT NOT NULL DEFAULT 'new',        -- new | in_review | approved | declined | archived (set by the admin panel)
  locale TEXT NOT NULL,                      -- en | pl, the language the form was filled in
  membership_type TEXT NOT NULL,             -- corporate | individual | institutional
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  organization TEXT NOT NULL,                -- may be empty for individual members
  fee_centavos INTEGER NOT NULL,             -- the fee shown to the applicant when they applied
  data TEXT NOT NULL,                        -- the full application as JSON (all form fields)
  form_version INTEGER NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'awaiting', -- awaiting | reported (by the applicant) | confirmed | refunded (admin)
  payment_token_hash TEXT,                   -- SHA-256 of the one-time token that lets the applicant report a payment
  payment_reported_at TEXT,
  payment_date TEXT,                         -- YYYY-MM-DD, as reported by the applicant
  payment_reference TEXT,                    -- the bank's transaction reference, as reported by the applicant
  payment_payer TEXT,                        -- name on the paying account, if different
  ip_hash TEXT,                              -- SHA-256 of IP + day, only for rate limiting; never the IP itself
  user_agent TEXT,
  notes TEXT,                                -- reserved for the admin panel
  reviewed_at TEXT,
  reviewed_by TEXT
);
INSERT INTO membership_applications_v2 (id, reference, created_at, status, locale, membership_type, full_name, email, organization,
  fee_centavos, data, form_version, payment_status, payment_token_hash, ip_hash, user_agent, notes, reviewed_at, reviewed_by)
SELECT id, 'PCCP-' || upper(substr(replace(id, '-', ''), 1, 8)), created_at, status, locale, 'corporate', full_name, email, organization,
  3000000, data, form_version, 'awaiting', NULL, ip_hash, user_agent,
  trim(coalesce(notes, '') || ' Submitted with form version 1, which had no membership type and no payment screen.'), reviewed_at, reviewed_by
FROM membership_applications;
DROP TABLE membership_applications;
ALTER TABLE membership_applications_v2 RENAME TO membership_applications;
CREATE INDEX IF NOT EXISTS idx_applications_status ON membership_applications (status, created_at);
CREATE INDEX IF NOT EXISTS idx_applications_payment ON membership_applications (payment_status, created_at);
CREATE INDEX IF NOT EXISTS idx_applications_rate ON membership_applications (ip_hash, created_at);
