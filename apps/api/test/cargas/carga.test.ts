import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { RAIZ_REPO } from "../../src/config/env.js";
import { crearConexion } from "../../src/db/conexion.js";
import { aplicarMigraciones } from "../../src/db/migraciones.js";
import {
  confirmarCarga,
  ErrorCarga,
  importarHistoricos,
  USUARIO_SISTEMA
} from "../../src/dominio/cargas/index.js";
import { analizarArchivoExcel } from "../../src/excel/index.js";
import type { ArchivoAnalizado } from "../../src/excel/tipos.js";

interface Entorno {
  dir: string;
  db: DatabaseSync;
  archivosDir: string;
}

const entornos: Entorno[] = [];
let analisisBase: ArchivoAnalizado;

function crearEntorno(): Entorno {
  const dir = mkdtempSync(join(tmpdir(), "f2-cargas-"));
  const db = crearConexion(join(dir, "test.sqlite"));
  aplicarMigraciones(db);
  const archivosDir = join(dir, "archivos");
  mkdirSync(archivosDir, { recursive: true });
  const entorno = { dir, db, archivosDir };
  entornos.push(entorno);
  return entorno;
}

function capturarErrorCarga(fn: () => unknown): ErrorCarga {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(ErrorCarga);
    return error as ErrorCarga;
  }
  throw new Error("Se esperaba ErrorCarga.");
}

beforeAll(async () => {
  analisisBase = await analizarArchivoExcel(
    resolve(RAIZ_REPO, "ESTRUCTURA FINANCIERA", "Estructura Finanicera V872026.xlsx")
  );
}, 60_000);

afterEach(() => {
  for (const entorno of entornos.splice(0)) {
    entorno.db.close();
    rmSync(entorno.dir, { recursive: true, force: true });
  }
});

describe("confirmarCarga", () => {
  it("crea carga, hojas, registros, notas, filas y archivo", () => {
    const { db, archivosDir } = crearEntorno();
    const resultado = confirmarCarga(db, analisisBase, {
      empresaSlug: "viva1a",
      origen: "inicial",
      usuario: USUARIO_SISTEMA,
      archivosDir,
      ahora: new Date("2026-12-22T15:20:00.000Z")
    });

    expect(resultado.idCarga).toBe("C-000001");
    expect(resultado.version).toBe("V872026");
    expect(resultado.totalRegistros).toBe(669);
    expect(resultado.fechaCargaBogota).toBe("2026-12-22 10:20");

    const carga = db
      .prepare("SELECT * FROM cargas WHERE id_carga = ?")
      .get("C-000001") as unknown as Record<string, unknown>;
    expect(carga.estado).toBe("vigente");
    expect(carga.origen).toBe("inicial");
    expect(carga.usuario_cedula).toBe("SISTEMA");
    expect(carga.archivo_ruta).toBe(`${analisisBase.hash}.xlsx`);
    expect(existsSync(join(archivosDir, `${analisisBase.hash}.xlsx`))).toBe(true);

    const registros = db
      .prepare("SELECT COUNT(*) AS total FROM estructura_registros WHERE id_carga = ?")
      .get("C-000001") as unknown as { total: number };
    expect(registros.total).toBe(669);

    const hojas = db
      .prepare("SELECT nombre_hoja, estado, motivo_omision FROM hojas_carga WHERE id_carga = ?")
      .all("C-000001") as unknown as Array<{
      nombre_hoja: string;
      estado: string;
      motivo_omision: string | null;
    }>;
    expect(hojas).toHaveLength(5);
    const hoja1 = hojas.find((hoja) => hoja.nombre_hoja === "Hoja1");
    expect(hoja1?.estado).toBe("omitida");
    expect(hoja1?.motivo_omision).toBe("OCULTA");

    const catalogo = db
      .prepare(
        "SELECT slug FROM tipos_hoja WHERE activo = 1 ORDER BY orden"
      )
      .all() as unknown as Array<{ slug: string }>;
    expect(catalogo.map((fila) => fila.slug)).toEqual([
      "regionales",
      "proceso-especiales",
      "proyectos-marcha",
      "cuentas-medicas"
    ]);

    const filasEsperadas = analisisBase.hojas
      .filter((hoja) => hoja.estado === "importada")
      .reduce((total, hoja) => total + hoja.filas.length, 0);
    const filas = db
      .prepare("SELECT COUNT(*) AS total FROM filas_excel WHERE id_carga = ?")
      .get("C-000001") as unknown as { total: number };
    expect(filas.total).toBe(filasEsperadas);

    const eventos = db
      .prepare("SELECT evento FROM eventos_auditoria WHERE id_carga = ?")
      .all("C-000001") as unknown as Array<{ evento: string }>;
    expect(eventos.map((fila) => fila.evento)).toEqual(["CARGA_CONFIRMADA"]);
  });

  it("rechaza archivo duplicado y version existente sin reemplazo", () => {
    const { db, archivosDir } = crearEntorno();
    const opciones = {
      empresaSlug: "viva1a",
      origen: "inicial" as const,
      usuario: USUARIO_SISTEMA,
      archivosDir
    };
    confirmarCarga(db, analisisBase, opciones);

    const duplicado = capturarErrorCarga(() => confirmarCarga(db, analisisBase, opciones));
    expect(duplicado.codigo).toBe("ARCHIVO_DUPLICADO");

    const analisisDistinto = {
      ...analisisBase,
      hash: "b".repeat(64),
      nombreArchivo: "Estructura Finanicera V872026b.xlsx"
    };
    const existente = capturarErrorCarga(() =>
      confirmarCarga(db, analisisDistinto, opciones)
    );
    expect(existente.codigo).toBe("VERSION_EXISTENTE");

    const vigentes = db
      .prepare(
        "SELECT COUNT(*) AS total FROM cargas WHERE empresa_id = 1 AND version = 'V872026' AND estado = 'vigente'"
      )
      .get() as unknown as { total: number };
    expect(vigentes.total).toBe(1);
  });

  it("reemplaza version conservando carga anterior e historial", () => {
    const { db, archivosDir } = crearEntorno();
    const opciones = {
      empresaSlug: "viva1a",
      origen: "inicial" as const,
      usuario: USUARIO_SISTEMA,
      archivosDir
    };
    confirmarCarga(db, analisisBase, opciones);

    const analisisDistinto = {
      ...analisisBase,
      hash: "c".repeat(64),
      nombreArchivo: "Estructura Finanicera V872026c.xlsx"
    };
    const segunda = confirmarCarga(db, analisisDistinto, { ...opciones, reemplazar: true });
    expect(segunda.idCarga).toBe("C-000002");
    expect(segunda.reemplazo).toBe(true);
    expect(segunda.idCargaReemplazada).toBe("C-000001");

    const anterior = db
      .prepare("SELECT * FROM cargas WHERE id_carga = 'C-000001'")
      .get() as unknown as Record<string, unknown>;
    expect(anterior.estado).toBe("reemplazada");
    expect(anterior.reemplazada_por).toBe("C-000002");
    expect(anterior.reemplazada_en).not.toBeNull();

    const nueva = db
      .prepare("SELECT * FROM cargas WHERE id_carga = 'C-000002'")
      .get() as unknown as Record<string, unknown>;
    expect(nueva.estado).toBe("vigente");
    expect(nueva.reemplaza_a).toBe("C-000001");

    const registros = db
      .prepare("SELECT COUNT(*) AS total FROM estructura_registros")
      .get() as unknown as { total: number };
    expect(registros.total).toBe(669 * 2);

    const vigentes = db
      .prepare(
        "SELECT COUNT(*) AS total FROM cargas WHERE empresa_id = 1 AND version = 'V872026' AND estado = 'vigente'"
      )
      .get() as unknown as { total: number };
    expect(vigentes.total).toBe(1);

    const eventos = db
      .prepare("SELECT evento, COUNT(*) AS total FROM eventos_auditoria GROUP BY evento")
      .all() as unknown as Array<{ evento: string; total: number }>;
    expect(eventos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ evento: "CARGA_CONFIRMADA", total: 2 }),
        expect.objectContaining({ evento: "REEMPLAZO_CONFIRMADO", total: 1 })
      ])
    );

    const catalogo = db
      .prepare("SELECT COUNT(*) AS total FROM tipos_hoja WHERE activo = 1")
      .get() as unknown as { total: number };
    expect(catalogo.total).toBe(4);
  });

  it("hace rollback completo si falla una insercion", () => {
    const { db, archivosDir } = crearEntorno();
    const hojaRegionales = analisisBase.hojas.find(
      (hoja) => hoja.nombreHoja === "EF - REGIONALES"
    );
    const primeraFila = hojaRegionales?.filas[0];
    if (!hojaRegionales || !primeraFila) throw new Error("Falta fila de prueba.");

    const analisisRoto: ArchivoAnalizado = {
      ...analisisBase,
      hojas: analisisBase.hojas.map((hoja) =>
        hoja.nombreHoja === "EF - REGIONALES"
          ? { ...hoja, filas: [...hoja.filas, { ...primeraFila }] }
          : hoja
      )
    };

    expect(() =>
      confirmarCarga(db, analisisRoto, {
        empresaSlug: "viva1a",
        origen: "inicial",
        usuario: USUARIO_SISTEMA,
        archivosDir
      })
    ).toThrow();

    for (const tabla of [
      "cargas",
      "hojas_carga",
      "estructura_registros",
      "notas_hoja",
      "filas_excel",
      "tipos_hoja",
      "eventos_auditoria"
    ]) {
      const fila = db.prepare(`SELECT COUNT(*) AS total FROM ${tabla}`).get() as unknown as {
        total: number;
      };
      expect(fila.total, tabla).toBe(0);
    }
    expect(existsSync(join(archivosDir, `${analisisBase.hash}.xlsx`))).toBe(false);
  });

  it("re-ejecutar importacion inicial no duplica cargas", async () => {
    const { db, dir, archivosDir } = crearEntorno();
    const carpeta = join(dir, "excel");
    mkdirSync(carpeta, { recursive: true });
    copyFileSync(
      resolve(import.meta.dirname, "../fixtures/valido-minimo.xlsx"),
      join(carpeta, "Valido V990001.xlsx")
    );

    const primera = await importarHistoricos(db, { carpeta, archivosDir });
    expect(primera.totalImportadas).toBe(1);
    expect(primera.totalErrores).toBe(0);
    expect(primera.resultados[0]?.idCarga).toBe("C-000001");

    const segunda = await importarHistoricos(db, { carpeta, archivosDir });
    expect(segunda.totalImportadas).toBe(0);
    expect(segunda.totalOmitidas).toBe(1);
    expect(segunda.totalErrores).toBe(0);
    expect(segunda.resultados[0]?.mensaje).toContain("OMITIDA");

    const cargas = db.prepare("SELECT COUNT(*) AS total FROM cargas").get() as unknown as {
      total: number;
    };
    expect(cargas.total).toBe(1);
  });
});
