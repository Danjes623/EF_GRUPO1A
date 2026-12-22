import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { DatabaseSync } from "node:sqlite";
import { crearConexion } from "../src/db/conexion.js";
import { aplicarMigraciones } from "../src/db/migraciones.js";

describe("aplicarMigraciones", () => {
  let db: DatabaseSync | undefined;
  let directorio: string | undefined;

  afterEach(() => {
    db?.close();
    if (directorio) rmSync(directorio, { recursive: true, force: true });
  });

  it("aplica migraciones pendientes una sola vez", () => {
    db = crearConexion(":memory:");
    directorio = mkdtempSync(join(tmpdir(), "migraciones-"));
    writeFileSync(join(directorio, "001_inicial.sql"), "CREATE TABLE prueba (id INTEGER);");

    expect(aplicarMigraciones(db, directorio)).toEqual(["001_inicial.sql"]);
    expect(aplicarMigraciones(db, directorio)).toEqual([]);

    const filas = db.prepare("SELECT version FROM migraciones_aplicadas").all();
    expect(filas).toHaveLength(1);
  });

  it("hace rollback si falla una migracion", () => {
    db = crearConexion(":memory:");
    directorio = mkdtempSync(join(tmpdir(), "migraciones-"));
    writeFileSync(join(directorio, "001_rota.sql"), "CREATE TABLE rota (id INTEGER); SQL invalido;");

    expect(() => aplicarMigraciones(db!, directorio)).toThrow();
    const tablas = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'rota'")
      .all();
    expect(tablas).toHaveLength(0);
  });
});
