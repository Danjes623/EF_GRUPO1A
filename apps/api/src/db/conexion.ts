import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { env } from "../config/env.js";

export function crearConexion(ruta: string = env.dbPath): DatabaseSync {
  if (ruta !== ":memory:") {
    mkdirSync(dirname(ruta), { recursive: true });
  }

  const db = new DatabaseSync(ruta);
  db.exec("PRAGMA foreign_keys = ON;");

  if (ruta !== ":memory:") {
    db.exec("PRAGMA journal_mode = WAL;");
  }

  return db;
}
