Database Schema:
 
Database Choice:
> Engine: SQLite

> Driver: `better-sqlite3`

Tables:

  1.) Table: `users`
    Stores authenticated user accounts.

    Columns
    > `id` `INTEGER PRIMARY KEY AUTOINCREMENT`
      - Internal user identifier.
    > `email` `TEXT NOT NULL UNIQUE`
      - Lowercased unique email used for login.
    > `password_hash` `TEXT NOT NULL`
      - Bcrypt hash of the password.
    > `created_at` `TEXT NOT NULL`
      - Account creation time in ISO-8601 format.

    Constraints
    > Unique constraint on `email`.
    > `NOT NULL` on all columns.

  2.) Table: `shares`
    Stores link-sharing metadata for both text and file shares.

    Columns
    > `id` `INTEGER PRIMARY KEY AUTOINCREMENT`
      - Internal share identifier.
    > `token` `TEXT NOT NULL UNIQUE`
      - Public share token embedded in share URL.
    > `delete_token` `TEXT NOT NULL UNIQUE`
      - Secret token for manual deletion without owner login.
    > `type` `TEXT NOT NULL CHECK(type IN ('text', 'file'))`
      - Share content type.
    > `text_content` `TEXT`
      - Raw text payload for text shares.
    > `file_name` `TEXT`
      - Original uploaded filename for file shares.
    > `file_path` `TEXT`
      - Server-side storage path for uploaded file.
    > `mime_type` `TEXT`
      - Uploaded file MIME type.
    > `file_size` `INTEGER`
      - Uploaded file size (bytes).
    > `password_hash` `TEXT`
      - Bcrypt hash when password-protected link is enabled.
    > `expires_at` `TEXT NOT NULL`
      - Expiry timestamp in ISO-8601 format.
    > `one_time_view` `INTEGER NOT NULL DEFAULT 0`
      - 1 if configured as one-time view link.
    > `max_views` `INTEGER`
      - Optional cap on view operations.
    > `view_count` `INTEGER NOT NULL DEFAULT 0`
      - Current number of view/resolve operations.
    > `max_downloads` `INTEGER`
      - Optional cap on file downloads.
    > `download_count` `INTEGER NOT NULL DEFAULT 0`
      - Current number of file download operations.
    > `owner_id` `INTEGER`
      - Optional owner reference to `users.id`.
    > `owner_only` `INTEGER NOT NULL DEFAULT 0`
      - 1 when access is restricted to owner account.
    > `is_deleted` `INTEGER NOT NULL DEFAULT 0`
      - Soft-delete flag before cleanup job hard-deletes record.
    > `created_at` `TEXT NOT NULL`
      - Creation time in ISO-8601 format.
    > `updated_at` `TEXT NOT NULL`
      - Last mutation time in ISO-8601 format.

    Constraints
    > Unique constraints on `token` and `delete_token`.
    > Check constraint on `type` to enforce only `text` or `file`.
    > Foreign key:
      - `FOREIGN KEY(owner_id) REFERENCES users(id)`

Indexes
  Defined in `backend/src/db/database.js`:
  
  > `idx_shares_token` on `shares(token)`
    - Speeds up link resolution and retrieval by token.

  > `idx_shares_expiry` on `shares(expires_at)`
    - Speeds up expiry-based cleanup queries.


SQL Definition (as implemented)
```sql
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS shares (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,
  delete_token TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK(type IN ('text', 'file')),
  text_content TEXT,
  file_name TEXT,
  file_path TEXT,
  mime_type TEXT,
  file_size INTEGER,
  password_hash TEXT,
  expires_at TEXT NOT NULL,
  one_time_view INTEGER NOT NULL DEFAULT 0,
  max_views INTEGER,
  view_count INTEGER NOT NULL DEFAULT 0,
  max_downloads INTEGER,
  download_count INTEGER NOT NULL DEFAULT 0,
  owner_id INTEGER,
  owner_only INTEGER NOT NULL DEFAULT 0,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY(owner_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_shares_token ON shares(token);
CREATE INDEX IF NOT EXISTS idx_shares_expiry ON shares(expires_at);
```

