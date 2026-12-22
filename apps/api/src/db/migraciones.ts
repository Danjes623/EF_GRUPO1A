import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { RAIZ_REPO } from "../config/env.js";

export const DIR_MIGRACIONES = resolve(RAIZ_REPO, "db/app");

export function aplicarMigraciones(
  db: DatabaseSync,
  directorio: string = DIR_MIGRACIONES
): string[] {
  db.exec(`
    CREATE TABLE IF NOT EXISTS migraciones_aplicadas (
      version TEXT PRIMARY KEY,
      aplicada_en TEXT NOT NULL
    );
  `);

  if (!existsSync(directorio)) return [];

  const archivos = readdirSync(directorio)
    .filter((archivo) => archivo.endsWith(".sql"))
    .sort();

  const aplicadas = new Set(
    db
      .prepare("SELECT version FROM migraciones_aplicadas")
      .all()
      .map((fila) => String(fila.version))
  );

  const registradas: string[] = [];

  for (const archivo of archivos) {
    if (aplicadas.has(archivo)) continue;

    const sql = readFileSync(resolve(directorio, archivo), "utf8");

    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(sql);
      db.prepare(
        "INSERT INTO migraciones_aplicadas (version, aplicada_en) VALUES (?, ?)"
      ).run(archivo, new Date().toISOString());
      db.exec("COMMIT");
      registradas.push(archivo);
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  return registradas;
}
