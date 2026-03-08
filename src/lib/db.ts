import { Database } from "bun:sqlite";
import path from "path";
import fs from "fs";

const DB_PATH = path.join(process.cwd(), "data", "memory.db");

let _db: Database | null = null;

export function getDb(): Database {
  if (_db) return _db;

  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  _db = new Database(DB_PATH, { create: true });
  _db.exec("PRAGMA journal_mode = WAL");
  _db.exec("PRAGMA foreign_keys = ON");

  _db.exec(`
    CREATE TABLE IF NOT EXISTS persons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      company TEXT,
      title TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS episodes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp TEXT NOT NULL,
      location TEXT,
      raw_text TEXT NOT NULL,
      summary TEXT,
      topics TEXT,
      interests TEXT,
      next_action TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS episode_persons (
      episode_id INTEGER REFERENCES episodes(id) ON DELETE CASCADE,
      person_id INTEGER REFERENCES persons(id) ON DELETE CASCADE,
      PRIMARY KEY (episode_id, person_id)
    );
  `);

  // Migration: add next_action_done column if missing
  const cols = _db.query("PRAGMA table_info(episodes)").all() as { name: string }[];
  if (!cols.some((c) => c.name === "next_action_done")) {
    _db.exec("ALTER TABLE episodes ADD COLUMN next_action_done INTEGER DEFAULT 0");
  }

  // Auto-seed if empty
  const count = _db.query("SELECT COUNT(*) as c FROM persons").get() as { c: number };
  if (count.c === 0) {
    const { seedDatabase } = require("./seed");
    seedDatabase(_db);
  }

  return _db;
}
