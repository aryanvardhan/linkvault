import fs from "fs";
import path from "path";
import Database from "better-sqlite3";

const dbPath = process.env.DB_PATH || "./data/linkvault.db";
const absoluteDbPath = path.resolve(process.cwd(), dbPath);
fs.mkdirSync(path.dirname(absoluteDbPath), { recursive: true });

const db = new Database(absoluteDbPath);
db.pragma("journal_mode = WAL");

db.exec(`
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
`);

export default db;
