import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "processes.db");

let _db: Database.Database | null = null;

function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(DB_PATH);
    _db.pragma("journal_mode = WAL");
    _db.exec(`
      CREATE TABLE IF NOT EXISTS processes (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        numero     TEXT UNIQUE NOT NULL,
        endpoint   TEXT NOT NULL,
        updated_at TEXT,
        data       TEXT
      )
    `);
  }
  return _db;
}

export interface ProcessRow {
  id: number;
  numero: string;
  endpoint: string;
  updated_at: string | null;
  data: string | null;
}

export function listProcesses(): ProcessRow[] {
  return getDb().prepare("SELECT * FROM processes ORDER BY id DESC").all() as ProcessRow[];
}

export function addProcess(numero: string, endpoint: string): ProcessRow {
  const db = getDb();
  const stmt = db.prepare(
    "INSERT INTO processes (numero, endpoint) VALUES (?, ?) RETURNING *"
  );
  return stmt.get(numero, endpoint) as ProcessRow;
}

export function updateProcess(
  id: number,
  data: string,
  updated_at: string
): void {
  getDb()
    .prepare("UPDATE processes SET data = ?, updated_at = ? WHERE id = ?")
    .run(data, updated_at, id);
}

export function deleteProcess(id: number): void {
  getDb().prepare("DELETE FROM processes WHERE id = ?").run(id);
}

export function getProcess(id: number): ProcessRow | undefined {
  return getDb()
    .prepare("SELECT * FROM processes WHERE id = ?")
    .get(id) as ProcessRow | undefined;
}
