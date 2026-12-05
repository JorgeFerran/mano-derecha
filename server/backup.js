import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';

/**
 * Copia de seguridad consistente de la base de datos con VACUUM INTO (funciona con la app en marcha).
 * Guarda una copia por día y borra las más antiguas que `keep`.
 * @returns {string} ruta de la copia creada
 */
export function backupDb(db, dir, keep = 7, now = new Date()) {
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'mano-derecha-' + now.toISOString().slice(0, 10) + '.db');
  rmSync(file, { force: true }); // si ya había copia de hoy, se rehace
  db.exec('VACUUM INTO ' + "'" + file.replace(/'/g, "''") + "'");
  const old = readdirSync(dir).filter((f) => /^mano-derecha-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort().reverse().slice(keep);
  for (const f of old) rmSync(path.join(dir, f), { force: true });
  return file;
}
