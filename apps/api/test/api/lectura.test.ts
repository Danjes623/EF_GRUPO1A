import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { FastifyInstance } from "fastify";
import type { DatabaseSync } from "node:sqlite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { construirApp } from "../../src/app.js";
import { RAIZ_REPO } from "../../src/config/env.js";
import { crearConexion } from "../../src/db/conexion.js";
import { aplicarMigraciones } from "../../src/db/migraciones.js";
import { importarHistoricos } from "../../src/dominio/cargas/importar-historicos.js";

let dir: string;
let db: DatabaseSync;
let app: FastifyInstance;

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), "f3-api-"));
  db = crearConexion(join(dir, "test.sqlite"));
  aplicarMigraciones(db);
  const archivosDir = join(dir, "archivos");
  const resultado = await importarHistoricos(db, {
    carpeta: resolve(RAIZ_REPO, "ESTRUCTURA FINANCIERA"),
    archivosDir
  });
  expect(resultado.totalErrores).toBe(0);
  expect(resultado.totalImportadas).toBe(19);
  app = await construirApp(db);
}, 120_000);

afterAll(async () => {
  await app?.close();
  db?.close();
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe("API de lectura con los 19 archivos reales", () => {
  it("GET /api/empresas devuelve 5 empresas con Viva1A activa", async () => {
    const respuesta = await app.inject({ method: "GET", url: "/api/empresas" });
    expect(respuesta.statusCode).toBe(200);

    const body = respuesta.json();
    expect(body.empresas).toHaveLength(5);
    const viva = body.empresas.find((empresa: { slug: string }) => empresa.slug === "viva1a");
    expect(viva).toMatchObject({
      slug: "viva1a",
      nombre: "Viva1A",
      activa: true,
      proximamente: false,
      resumen: {
        versionVigente: "V872026",
        totalRegistros: 669,
        totalVersiones: 19,
        totalHojas: 4
      }
    });

    const inactiva = body.empresas.find(
      (empresa: { slug: string }) => empresa.slug === "empresa-2"
    );
    expect(inactiva).toMatchObject({
      activa: false,
      proximamente: true,
      resumen: null
    });
  });

  it("GET /api/empresas/viva1a/resumen devuelve totales vigentes", async () => {
    const respuesta = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/resumen"
    });
    expect(respuesta.statusCode).toBe(200);

    expect(respuesta.json()).toMatchObject({
      empresa: { slug: "viva1a", nombre: "Viva1A" },
      versionVigente: "V872026",
      ultimaCarga: {
        idCarga: "C-000019",
        version: "V872026",
        usuarioNombre: "Sistema (carga inicial)"
      },
      totalVersiones: 19,
      totalRegistrosVersionVigente: 669,
      hojas: 4
    });
  });

  it("GET /api/empresas/viva1a/hojas devuelve 4 hojas en orden canonico", async () => {
    const respuesta = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas"
    });
    expect(respuesta.statusCode).toBe(200);

    const body = respuesta.json();
    expect(body.versionVigente).toBe("V872026");
    expect(body.hojas.map((hoja: { slug: string }) => hoja.slug)).toEqual([
      "regionales",
      "proceso-especiales",
      "proyectos-marcha",
      "cuentas-medicas"
    ]);
    expect(
      body.hojas.map((hoja: { registrosVersionVigente: number }) => hoja.registrosVersionVigente)
    ).toEqual([139, 138, 3, 389]);
    expect(body.hojas[0]).toMatchObject({
      etiqueta: "Regionales",
      nombreHoja: "EF - REGIONALES",
      existeEnVersionVigente: true,
      ultimaVersion: "V872026",
      columnasFiltro: ["sucursal", "proyecto", "area_negocio", "porcentaje"]
    });
    expect(body.hojas[3].columnasFiltro).toEqual([
      "sucursal",
      "proyecto",
      "area_negocio",
      "regional",
      "zonal",
      "asegurador"
    ]);
  });

  it("GET versiones de una hoja devuelve 19 versiones descendentes", async () => {
    const respuesta = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/regionales/versiones"
    });
    expect(respuesta.statusCode).toBe(200);

    const body = respuesta.json();
    expect(body.hoja).toMatchObject({
      slug: "regionales",
      etiqueta: "Regionales",
      nombreHoja: "EF - REGIONALES"
    });
    expect(body.versionVigente).toBe("V872026");
    expect(body.versiones).toHaveLength(19);
    expect(body.versiones[0]).toMatchObject({
      version: "V872026",
      versionNum: 872026,
      idCarga: "C-000019",
      registros: 139
    });
    expect(body.versiones[18]).toMatchObject({
      version: "V632025",
      versionNum: 632025,
      idCarga: "C-000001",
      registros: 134
    });
  });

  it("GET registros usa ultima version vigente y pagina por defecto", async () => {
    const respuesta = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/regionales/registros"
    });
    expect(respuesta.statusCode).toBe(200);

    const body = respuesta.json();
    expect(body.version).toBe("V872026");
    expect(body.registros).toHaveLength(50);
    expect(body.paginacion).toEqual({
      page: 1,
      pageSize: 50,
      total: 139,
      totalPaginas: 3
    });
    expect(body.registros[0]).toMatchObject({
      seccion: "REGIONAL COSTA",
      codigoSucursal: "11010202",
      filaExcel: 13
    });
    expect(body.facetas.sucursales.length).toBeGreaterThan(0);
    expect(body.facetas.secciones.length).toBeGreaterThan(0);
  });

  it("GET registros acepta version anterior y filtros combinados", async () => {
    const anteriores = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/regionales/registros?version=V632025"
    });
    expect(anteriores.statusCode).toBe(200);
    expect(anteriores.json().paginacion.total).toBe(134);

    const base = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/regionales/registros"
    });
    const primero = base.json().registros[0];

    const filtrados = await app.inject({
      method: "GET",
      url: `/api/empresas/viva1a/hojas/regionales/registros?sucursal=${encodeURIComponent(primero.codigoSucursal)}&proyecto=${encodeURIComponent(primero.codigoProyecto)}&area=${encodeURIComponent(primero.codigoArea)}&pageSize=100`
    });
    expect(filtrados.statusCode).toBe(200);
    const body = filtrados.json();
    expect(body.paginacion.total).toBeGreaterThan(0);
    for (const registro of body.registros) {
      expect(registro.codigoSucursal).toBe(primero.codigoSucursal);
      expect(registro.codigoProyecto).toBe(primero.codigoProyecto);
      expect(registro.codigoArea).toBe(primero.codigoArea);
    }
  });

  it("GET registros busca texto sin tildes ni mayusculas", async () => {
    const respuesta = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/cuentas-medicas/registros?q=IMAGENOLOGIA&pageSize=100"
    });
    expect(respuesta.statusCode).toBe(200);
    const body = respuesta.json();
    expect(body.paginacion.total).toBeGreaterThan(0);
    expect(
      body.registros.some((registro: Record<string, unknown>) =>
        JSON.stringify(registro).toLowerCase().includes("imagenolog")
      )
    ).toBe(true);
  });

  it("GET detalle devuelve solo registros de cargas vigentes", async () => {
    const lista = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/regionales/registros"
    });
    const id = lista.json().registros[0].id;

    const detalle = await app.inject({
      method: "GET",
      url: `/api/empresas/viva1a/registros/${id}`
    });
    expect(detalle.statusCode).toBe(200);
    expect(detalle.json()).toMatchObject({
      id,
      idCarga: "C-000019",
      version: "V872026",
      hoja: {
        slug: "regionales",
        etiqueta: "Regionales",
        nombreHoja: "EF - REGIONALES"
      },
      filaExcel: 13,
      textoBusqueda: expect.any(String)
    });

    const inexistente = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/registros/999999"
    });
    expect(inexistente.statusCode).toBe(404);
    expect(inexistente.json().error.codigo).toBe("REGISTRO_NO_ENCONTRADO");
  });

  it("GET historial pagina, filtra y conserva usuario SISTEMA", async () => {
    const respuesta = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/historial"
    });
    expect(respuesta.statusCode).toBe(200);
    const body = respuesta.json();
    expect(body.items).toHaveLength(19);
    expect(body.paginacion).toEqual({
      page: 1,
      pageSize: 20,
      total: 19,
      totalPaginas: 1
    });
    expect(body.items[0]).toMatchObject({
      idCarga: "C-000019",
      version: "V872026",
      usuarioCedula: "SISTEMA",
      usuarioCorreo: "sistema@grupo1a.local",
      estado: "vigente"
    });

    const reemplazadas = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/historial?estado=reemplazada"
    });
    expect(reemplazadas.statusCode).toBe(200);
    expect(reemplazadas.json().items).toHaveLength(0);
    expect(reemplazadas.json().paginacion.total).toBe(0);
  });

  it("valida empresa, hoja, version y parametros", async () => {
    const inactiva = await app.inject({
      method: "GET",
      url: "/api/empresas/empresa-2/resumen"
    });
    expect(inactiva.statusCode).toBe(409);
    expect(inactiva.json().error.codigo).toBe("EMPRESA_PROXIMAMENTE");

    const inexistente = await app.inject({
      method: "GET",
      url: "/api/empresas/no-existe/resumen"
    });
    expect(inexistente.statusCode).toBe(404);
    expect(inexistente.json().error.codigo).toBe("EMPRESA_NO_ENCONTRADA");

    const hojaInexistente = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/no-existe/versiones"
    });
    expect(hojaInexistente.statusCode).toBe(404);
    expect(hojaInexistente.json().error.codigo).toBe("HOJA_NO_ENCONTRADA");

    const versionInexistente = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/regionales/registros?version=V000000"
    });
    expect(versionInexistente.statusCode).toBe(404);
    expect(versionInexistente.json().error.codigo).toBe("VERSION_NO_ENCONTRADA");

    const paginaInvalida = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/regionales/registros?pageSize=101"
    });
    expect(paginaInvalida.statusCode).toBe(400);
    expect(paginaInvalida.json().error.codigo).toBe("SOLICITUD_INVALIDA");

    const ordenInvalido = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/regionales/registros?orden=invalido"
    });
    expect(ordenInvalido.statusCode).toBe(400);
    expect(ordenInvalido.json().error.codigo).toBe("SOLICITUD_INVALIDA");
  });

  it("consulta paginada de Cuentas Medicas responde en menos de 200 ms", async () => {
    await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/cuentas-medicas/registros"
    });

    const inicio = performance.now();
    const respuesta = await app.inject({
      method: "GET",
      url: "/api/empresas/viva1a/hojas/cuentas-medicas/registros?pageSize=50"
    });
    const duracion = performance.now() - inicio;

    expect(respuesta.statusCode).toBe(200);
    expect(respuesta.json().paginacion.total).toBe(389);
    expect(duracion).toBeLessThan(200);
  });
});
