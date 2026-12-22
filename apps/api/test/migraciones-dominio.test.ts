import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { DatabaseSync } from "node:sqlite";
import { crearConexion } from "../src/db/conexion.js";
import { aplicarMigraciones } from "../src/db/migraciones.js";

describe("migraciones de dominio", () => {
  let db: DatabaseSync;

  beforeEach(() => {
    db = crearConexion(":memory:");
    aplicarMigraciones(db);
  });

  afterEach(() => {
    db.close();
  });

  it("crea las tablas de dominio, OTP y auditoria", () => {
    const tablas = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map((fila) => String(fila.name));

    for (const tabla of [
      "autorizaciones_carga",
      "cargas",
      "cargas_pendientes",
      "empresas",
      "estructura_registros",
      "eventos_auditoria",
      "filas_excel",
      "hojas_carga",
      "notas_hoja",
      "otp_codigos",
      "tipos_hoja"
    ]) {
      expect(tablas).toContain(tabla);
    }

    const vista = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'view' AND name = ?")
      .get("v_registros_vigentes");
    expect(vista).toBeDefined();
  });

  it("siembra 5 empresas con Viva1A activa", () => {
    const empresas = db
      .prepare("SELECT slug, nombre, activa, orden FROM empresas ORDER BY orden")
      .all();

    expect(empresas).toHaveLength(5);
    expect(empresas[0]).toMatchObject({
      slug: "viva1a",
      nombre: "Viva1A",
      activa: 1,
      orden: 1
    });
    expect(empresas.slice(1).every((empresa) => empresa.activa === 0)).toBe(true);
  });

  it("impide dos cargas vigentes para la misma empresa y version", () => {
    const insertar = db.prepare(`
      INSERT INTO cargas (
        id_carga, empresa_id, version, version_num, fecha_carga, fecha_carga_bogota,
        archivo_nombre, archivo_hash, archivo_ruta, archivo_bytes,
        usuario_cedula, usuario_nombre, usuario_correo, origen, estado, resumen_json
      ) VALUES (?, 1, 'V872026', 872026, '2026-12-22T00:00:00.000Z', '2026-12-21 19:00',
        'archivo.xlsx', 'hash', 'archivos/hash.xlsx', 10, 'SISTEMA', 'Sistema', 'sistema@local',
        'inicial', ?, '{}')
    `);

    insertar.run("C-000001", "vigente");
    expect(() => insertar.run("C-000002", "vigente")).toThrow();

    insertar.run("C-000003", "reemplazada");
    expect(
      db.prepare("SELECT COUNT(*) AS total FROM cargas WHERE version = 'V872026'").get()
    ).toMatchObject({ total: 2 });
  });
});
