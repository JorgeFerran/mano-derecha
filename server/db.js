import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

// Migraciones en orden. Nunca edites una ya publicada: añade otra al final.
const MIGRATIONS = [
  `CREATE TABLE users (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     email TEXT NOT NULL UNIQUE COLLATE NOCASE,
     name TEXT NOT NULL,
     password_hash TEXT NOT NULL,
     role TEXT NOT NULL DEFAULT 'user',
     created_at TEXT NOT NULL DEFAULT (datetime('now')),
     updated_at TEXT NOT NULL DEFAULT (datetime('now')),
     last_login_at TEXT
   );
   CREATE TABLE sessions (
     id TEXT PRIMARY KEY,               -- sha256 del token de la cookie
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     created_at TEXT NOT NULL DEFAULT (datetime('now')),
     expires_at TEXT NOT NULL,
     user_agent TEXT,
     ip TEXT
   );
   CREATE INDEX sessions_user ON sessions(user_id);
   CREATE TABLE password_resets (
     id TEXT PRIMARY KEY,               -- sha256 del token enviado por correo
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     expires_at TEXT NOT NULL,
     used_at TEXT
   );
   CREATE TABLE favorites (
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     model_id TEXT NOT NULL,
     created_at TEXT NOT NULL DEFAULT (datetime('now')),
     PRIMARY KEY (user_id, model_id)
   );
   CREATE TABLE calculations (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     title TEXT NOT NULL,
     inputs TEXT NOT NULL,              -- JSON con las respuestas del asistente
     summary TEXT NOT NULL,             -- JSON con total, plan, coche…
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   );
   CREATE INDEX calculations_user ON calculations(user_id, created_at DESC);
   CREATE TABLE checklists (
     user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
     data TEXT NOT NULL,
     updated_at TEXT NOT NULL DEFAULT (datetime('now'))
   );
   CREATE TABLE price_snapshots (
     key TEXT NOT NULL,                 -- clave del supuesto (fx, p_fr_dsl…)
     provider TEXT NOT NULL,
     priority INTEGER NOT NULL,         -- 3 oficial en vivo, 2 boletín semanal
     value REAL NOT NULL,
     source TEXT NOT NULL,
     source_url TEXT,
     as_of TEXT NOT NULL,               -- fecha del dato según la fuente
     fetched_at TEXT NOT NULL DEFAULT (datetime('now')),
     detail TEXT,
     PRIMARY KEY (key, provider)
   );
   CREATE TABLE price_log (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     provider TEXT NOT NULL,
     ok INTEGER NOT NULL,
     message TEXT,
     at TEXT NOT NULL DEFAULT (datetime('now'))
   );`,
  `CREATE TABLE login_attempts (
     key TEXT NOT NULL,
     at INTEGER NOT NULL
   );
   CREATE INDEX login_attempts_key ON login_attempts(key, at);`,
  // 3: enlaces compartidos, avisos, caché de matrículas, uso del asistente y precios de referencia editables.
  `CREATE TABLE shares (
     token TEXT PRIMARY KEY,
     user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
     title TEXT NOT NULL,
     inputs TEXT NOT NULL,
     summary TEXT NOT NULL,
     views INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL DEFAULT (datetime('now')),
     expires_at TEXT NOT NULL
   );
   CREATE INDEX shares_user ON shares(user_id);
   CREATE TABLE alerts (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     kind TEXT NOT NULL,                -- fx_above | fx_below | reminder
     value REAL,
     date TEXT,
     note TEXT,
     active INTEGER NOT NULL DEFAULT 1,
     sent_at TEXT,
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   );
   CREATE INDEX alerts_user ON alerts(user_id);
   CREATE TABLE vehicle_cache (
     reg TEXT PRIMARY KEY,
     data TEXT NOT NULL,
     fetched_at TEXT NOT NULL DEFAULT (datetime('now'))
   );
   CREATE TABLE usage_log (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     kind TEXT NOT NULL,                -- vehicle | assistant | share
     user_id INTEGER,
     detail TEXT,
     at TEXT NOT NULL DEFAULT (datetime('now'))
   );
   CREATE INDEX usage_log_kind ON usage_log(kind, at);
   CREATE TABLE price_refs (
     key TEXT PRIMARY KEY,
     value REAL NOT NULL,
     note TEXT,
     updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
     updated_at TEXT NOT NULL DEFAULT (datetime('now'))
   );`,
  // 4: visitas sin cookies (resumen diario anónimo, ver server/visits.js).
  `CREATE TABLE visits (
     day TEXT NOT NULL,                 -- AAAA-MM-DD (UTC)
     visitor TEXT NOT NULL,             -- hash con clave diaria; no se guarda la IP
     page TEXT NOT NULL,
     device TEXT NOT NULL,
     n INTEGER NOT NULL DEFAULT 1,
     PRIMARY KEY (day, visitor, page)
   );
   CREATE TABLE visit_sources (
     day TEXT NOT NULL,
     source TEXT NOT NULL,
     n INTEGER NOT NULL DEFAULT 1,
     PRIMARY KEY (day, source)
   );`,
];

export function openDb(file) {
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  const version = db.prepare('PRAGMA user_version').get().user_version;
  for (let i = version; i < MIGRATIONS.length; i++) {
    db.exec('BEGIN');
    try {
      db.exec(MIGRATIONS[i]);
      db.exec(`PRAGMA user_version = ${i + 1}`);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
  return db;
}

/** Ejecuta fn dentro de una transacción. */
export function tx(db, fn) {
  db.exec('BEGIN');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
