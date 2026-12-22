-- Admin panel: users and sessions, published website content, news posts, uploaded media and an audit log.
-- Additive only: new tables, and two nullable columns on membership_applications. No existing row is changed.

CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  display_name TEXT,
  password_hash TEXT NOT NULL,            -- PBKDF2-SHA256, base64
  password_salt TEXT NOT NULL,            -- base64
  password_iterations INTEGER NOT NULL,
  must_change_password INTEGER NOT NULL DEFAULT 1, -- set for a temporary password; cleared by the first change
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  password_changed_at TEXT,
  last_login_at TEXT,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,            -- SHA-256 of the session cookie; the cookie itself is never stored
  user_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  user_agent TEXT
);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_user ON admin_sessions (user_id);

CREATE TABLE IF NOT EXISTS admin_login_attempts (
  ip_hash TEXT NOT NULL,                  -- SHA-256 of IP + day, only for rate limiting
  at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_admin_login_attempts ON admin_login_attempts (ip_hash, at);

-- One row. version increases on every publish (content, news or media), which tells the Worker to re-render pages.
-- content_version names the site_content row that is live (0 = the built-in content).
CREATE TABLE IF NOT EXISTS site_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  version INTEGER NOT NULL,
  content_version INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
INSERT OR IGNORE INTO site_state (id, version, content_version, updated_at) VALUES (1, 0, 0, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

-- Every publish of website text and images is kept, so any earlier version can be restored.
CREATE TABLE IF NOT EXISTS site_content (
  version INTEGER PRIMARY KEY,
  content TEXT NOT NULL,                  -- JSON: { i18n, data, images } overrides of the built-in content
  summary TEXT,
  published_at TEXT NOT NULL,
  published_by TEXT
);

-- kind: post (written in the admin), edit (replaces a built-in article with the same slug), hide (removes a built-in article)
CREATE TABLE IF NOT EXISTS news_posts (
  slug TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('post', 'edit', 'hide')),
  status TEXT NOT NULL CHECK (status IN ('published', 'hidden')),
  data TEXT,                              -- JSON NewsItem (null for kind 'hide')
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  created_by TEXT,
  updated_by TEXT
);

-- Uploaded images. Files are in R2 as media/<id>-<width>.webp, served at /media/.
CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY,
  filename TEXT,
  alt TEXT,
  widths TEXT NOT NULL,                   -- JSON array of widths, ascending
  w INTEGER NOT NULL,
  h INTEGER NOT NULL,
  bytes INTEGER,
  created_at TEXT NOT NULL,
  created_by TEXT
);

CREATE TABLE IF NOT EXISTS admin_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  username TEXT,
  action TEXT NOT NULL,
  target TEXT,
  detail TEXT
);
CREATE INDEX IF NOT EXISTS idx_admin_audit_at ON admin_audit (at);

ALTER TABLE membership_applications ADD COLUMN status_changed_at TEXT;
ALTER TABLE membership_applications ADD COLUMN payment_confirmed_at TEXT;
