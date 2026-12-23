import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { FastifyInstance } from "fastify";
import type { DatabaseSync } from "node:sqlite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { construirApp } from "../../src/app.js";
import { crearConexion } from "../../src/db/conexion.js";
import { aplicarMigraciones } from "../../src/db/migraciones.js";
import {
  confirmarCarga,
  USUARIO_SISTEMA
} from "../../src/dominio/cargas/index.js";
import { analizarArchivoExcel } from "../../src/excel/index.js";
import type { ArchivoAnalizado } from "../../src/excel/tipos.js";

let dir: string;
let db: DatabaseSync;
let app: FastifyInstance;
let archivosDir: string;
let analisis: ArchivoAnalizado;

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), "f3-sintetica-"));
  db = crearConexion(join(dir, "test.sqlite"));
  aplicarMigraciones(db);
  archivosDir = join(dir, "archivos");
  mkdirSync(archivosDir, { recursive: true });

  analisis = await analizarArchivoExcel(
    resolve(import.meta.dirname, "../fixtures/valido-minimo.xlsx"),
    { nombreArchivo: "valido-minimo V990001.xlsx" }
  );
  confirmarCarga(db, analisis, {
    empresaSlug: "viva1a",
    origen: "inicial",
    usuario: USUARIO_SISTEMA,
    archivosDir,
    ahora: new Date("2026-12-22T15:20:00.000Z")
  });

  const insertarTipo = db.prepare(
    `INSERT INTO tipos_hoja (empresa_id, nombre_hoja, etiqueta, slug, orden, activo, creado_en)
     VALUES (1, ?, ?, ?, ?, 1, ?)`
  );
  const creado = "2026-12-22T15:20:00.000Z";
  insertarTipo.run("EF - PROCESO ESPECIALES", "Proceso Especiales", "proceso-especiales", 2, creado);
  insertarTipo.run("EF - PROYECTOS MARCHA", "Proyectos Marcha", "proyectos-marcha", 3, creado);
  insertarTipo.run("EF - CUENTAS MEDICAS", "Cuentas Médicas", "cuentas-medicas", 4, creado);

  app = await construirApp(db);
}, 60_000);

afterAll(async () => {
  await app?.close();
  db?.close();
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe("API de lectura: casos sinteticos", () => {
  it("devuelve lista vacia si la version vigente no contiene la hoja", async () => {
    const respuesta = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/proceso-especiales/registros?version=V990001"
    });
    expect(respuesta.statusCode).toBe(200);
    expect(respuesta.json()).toEqual({
      hoja: {
        slug: "proceso-especiales",
        etiqueta: "Proceso Especiales",
        nombreHoja: "EF - PROCESO ESPECIALES"
      },
      version: "V990001",
      registros: [],
      paginacion: { page: 1, pageSize: 50, total: 0, totalPaginas: 0 },
      facetas: {
        sucursales: [],
        proyectos: [],
        areas: [],
        centros: [],
        regionales: [],
        zonales: [],
        aseguradores: [],
        secciones: []
      }
    });

    const sinVersion = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/proceso-especiales/registros"
    });
    expect(sinVersion.statusCode).toBe(200);
    expect(sinVersion.json().version).toBeNull();
    expect(sinVersion.json().registros).toEqual([]);
  });

  it("filtra por rango de porcentaje", async () => {
    const dentro = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/regionales/registros?porcentajeMin=0.4&porcentajeMax=0.5"
    });
    expect(dentro.statusCode).toBe(200);
    expect(dentro.json().paginacion.total).toBe(2);

    const fuera = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/regionales/registros?porcentajeMin=0.9"
    });
    expect(fuera.statusCode).toBe(200);
    expect(fuera.json().paginacion.total).toBe(0);

    const rangoInvalido = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/regionales/registros?porcentajeMin=0.8&porcentajeMax=0.2"
    });
    expect(rangoInvalido.statusCode).toBe(400);
    expect(rangoInvalido.json().error.codigo).toBe("SOLICITUD_INVALIDA");
  });

  it("oculta registros de carga reemplazada y enmascara usuario web", async () => {
    const lista = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/regionales/registros"
    });
    const idAnterior = lista.json().registros[0].id;

    const analisisDistinto: ArchivoAnalizado = {
      ...analisis,
      hash: "d".repeat(64),
      nombreArchivo: "valido-minimo V990001b.xlsx"
    };
    confirmarCarga(db, analisisDistinto, {
      empresaSlug: "viva1a",
      origen: "web",
      usuario: {
        cedula: "12345678",
        nombre: "Ana Perez",
        correo: "ana@grupo1a.com"
      },
      reemplazar: true,
      archivosDir,
      ahora: new Date("2026-12-22T16:00:00.000Z")
    });

    const detalleAnterior = await app.inject({
      method: "GET",
      url: `/api/empresas/viva1a/registros/${idAnterior}`
    });
    expect(detalleAnterior.statusCode).toBe(404);
    expect(detalleAnterior.json().error.codigo).toBe("REGISTRO_NO_ENCONTRADO");

    const listaNueva = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/regionales/registros"
    });
    expect(listaNueva.json().paginacion.total).toBe(2);
    const idNuevo = listaNueva.json().registros[0].id;
    expect(idNuevo).not.toBe(idAnterior);

    const detalleNuevo = await app.inject({
      method: "GET",
      url: `/api/empresas/viva1a/registros/${idNuevo}`
    });
    expect(detalleNuevo.statusCode).toBe(200);
    expect(detalleNuevo.json()).toMatchObject({
      idCarga: "C-000002",
      version: "V990001"
    });

    const historial = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/historial"
    });
    expect(historial.statusCode).toBe(200);
    const items = historial.json().items;
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      idCarga: "C-000002",
      estado: "vigente",
      origen: "web",
      usuarioCedula: "***5678",
      usuarioCorreo: "a***@grupo1a.com",
      reemplazaA: "C-000001",
      reemplazadaPor: null
    });
    expect(items[1]).toMatchObject({
      idCarga: "C-000001",
      estado: "reemplazada",
      usuarioCedula: "SISTEMA",
      usuarioCorreo: "sistema@grupo1a.local",
      reemplazaA: null,
      reemplazadaPor: "C-000002"
    });

    const reemplazadas = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/historial?estado=reemplazada"
    });
    expect(reemplazadas.statusCode).toBe(200);
    expect(reemplazadas.json().items).toHaveLength(1);
    expect(reemplazadas.json().items[0].idCarga).toBe("C-000001");
  });
});
