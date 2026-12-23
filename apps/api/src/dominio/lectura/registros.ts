import type { DatabaseSync } from "node:sqlite";
import { exigirEmpresaActiva } from "./empresas.js";
import { ErrorLectura } from "./errores.js";
import {
  ORDEN_SQL,
  construirWhere,
  type FacetaRegistro,
  type FiltrosRegistros,
  type ParametroSql
} from "./filtros.js";

export interface RegistroListado {
  id: number;
  seccion: string | null;
  codigoSucursal: string | null;
  sucursal: string | null;
  codigoProyecto: string | null;
  proyecto: string | null;
  codigoArea: string | null;
  areaNegocio: string | null;
  porcentajeEstructura: number | null;
  codigoCentroCostos: string | null;
  nombreCentroCostos: string | null;
  regional: string | null;
  zonal: string | null;
  asegurador: string | null;
  observaciones: string | null;
  notaFila: string | null;
  filaExcel: number;
}

export interface RespuestaRegistros {
  hoja: { slug: string; etiqueta: string; nombreHoja: string };
  version: string | null;
  registros: RegistroListado[];
  paginacion: {
    page: number;
    pageSize: number;
    total: number;
    totalPaginas: number;
  };
  facetas: {
    sucursales: Array<{ codigo: string; nombre: string; conteo: number }>;
    proyectos: Array<{ codigo: string; nombre: string; conteo: number }>;
    areas: Array<{ codigo: string; nombre: string; conteo: number }>;
    centros: Array<{ codigo: string; nombre: string; conteo: number }>;
    regionales: Array<{ nombre: string; conteo: number }>;
    zonales: Array<{ nombre: string; conteo: number }>;
    aseguradores: Array<{ nombre: string; conteo: number }>;
    secciones: Array<{ nombre: string; conteo: number }>;
  };
}

export interface DetalleRegistro extends RegistroListado {
  idCarga: string;
  version: string;
  versionNum: number;
  fechaCarga: string;
  hoja: { slug: string; etiqueta: string; nombreHoja: string };
  textoBusqueda: string;
}

interface TipoHojaDb {
  id: number;
  slug: string;
  etiqueta: string;
  nombreHoja: string;
}

interface CargaDb {
  idCarga: string;
  version: string;
  versionNum: number;
  fechaCarga: string;
}

interface ContextoConsulta {
  tipo: TipoHojaDb;
  carga: CargaDb | undefined;
  version: string | null;
  contieneHoja: boolean;
}

function obtenerTipoHoja(db: DatabaseSync, empresaId: number, slugHoja: string): TipoHojaDb {
  const fila = db
    .prepare(
      `SELECT id, slug, etiqueta, nombre_hoja AS nombreHoja
       FROM tipos_hoja
       WHERE empresa_id = ? AND slug = ? AND activo = 1`
    )
    .get(empresaId, slugHoja) as unknown as TipoHojaDb | undefined;

  if (!fila) {
    throw new ErrorLectura("HOJA_NO_ENCONTRADA", `No existe la hoja ${slugHoja}.`, {
      hojaSlug: slugHoja
    });
  }

  return {
    id: Number(fila.id),
    slug: String(fila.slug),
    etiqueta: String(fila.etiqueta),
    nombreHoja: String(fila.nombreHoja)
  };
}

function resolverContexto(
  db: DatabaseSync,
  empresaId: number,
  slugHoja: string,
  versionSolicitada?: string
): ContextoConsulta {
  const tipo = obtenerTipoHoja(db, empresaId, slugHoja);

  if (versionSolicitada) {
    const carga = db
      .prepare(
        `SELECT id_carga AS idCarga, version, version_num AS versionNum, fecha_carga AS fechaCarga
         FROM cargas
         WHERE empresa_id = ? AND version = ? AND estado = 'vigente'`
      )
      .get(empresaId, versionSolicitada) as unknown as CargaDb | undefined;

    if (!carga) {
      throw new ErrorLectura(
        "VERSION_NO_ENCONTRADA",
        `La version ${versionSolicitada} no existe o no esta vigente.`,
        { version: versionSolicitada }
      );
    }

    const hojaCarga = db
      .prepare(
        `SELECT id FROM hojas_carga
         WHERE id_carga = ? AND tipo_hoja_id = ? AND estado = 'importada'`
      )
      .get(carga.idCarga, tipo.id);

    return {
      tipo,
      carga,
      version: String(carga.version),
      contieneHoja: Boolean(hojaCarga)
    };
  }

  const carga = db
    .prepare(
      `SELECT c.id_carga AS idCarga, c.version, c.version_num AS versionNum, c.fecha_carga AS fechaCarga
       FROM cargas c
       JOIN hojas_carga hc ON hc.id_carga = c.id_carga
       WHERE c.empresa_id = ?
         AND c.estado = 'vigente'
         AND hc.tipo_hoja_id = ?
         AND hc.estado = 'importada'
       ORDER BY c.version_num DESC
       LIMIT 1`
    )
    .get(empresaId, tipo.id) as unknown as CargaDb | undefined;

  if (!carga) {
    return { tipo, carga: undefined, version: null, contieneHoja: false };
  }

  return {
    tipo,
    carga,
    version: String(carga.version),
    contieneHoja: true
  };
}

function facetasVacias(): RespuestaRegistros["facetas"] {
  return {
    sucursales: [],
    proyectos: [],
    areas: [],
    centros: [],
    regionales: [],
    zonales: [],
    aseguradores: [],
    secciones: []
  };
}

function registroDesdeFila(fila: Record<string, unknown>): RegistroListado {
  const porcentaje = fila.porcentaje_estructura;
  return {
    id: Number(fila.id),
    seccion: fila.seccion === null || fila.seccion === undefined ? null : String(fila.seccion),
    codigoSucursal:
      fila.codigo_sucursal === null || fila.codigo_sucursal === undefined
        ? null
        : String(fila.codigo_sucursal),
    sucursal: fila.sucursal === null || fila.sucursal === undefined ? null : String(fila.sucursal),
    codigoProyecto:
      fila.codigo_proyecto === null || fila.codigo_proyecto === undefined
        ? null
        : String(fila.codigo_proyecto),
    proyecto: fila.proyecto === null || fila.proyecto === undefined ? null : String(fila.proyecto),
    codigoArea:
      fila.codigo_area === null || fila.codigo_area === undefined ? null : String(fila.codigo_area),
    areaNegocio:
      fila.area_negocio === null || fila.area_negocio === undefined
        ? null
        : String(fila.area_negocio),
    porcentajeEstructura:
      porcentaje === null || porcentaje === undefined ? null : Number(porcentaje),
    codigoCentroCostos:
      fila.codigo_centro_costos === null || fila.codigo_centro_costos === undefined
        ? null
        : String(fila.codigo_centro_costos),
    nombreCentroCostos:
      fila.nombre_centro_costos === null || fila.nombre_centro_costos === undefined
        ? null
        : String(fila.nombre_centro_costos),
    regional: fila.regional === null || fila.regional === undefined ? null : String(fila.regional),
    zonal: fila.zonal === null || fila.zonal === undefined ? null : String(fila.zonal),
    asegurador:
      fila.asegurador === null || fila.asegurador === undefined ? null : String(fila.asegurador),
    observaciones:
      fila.observaciones === null || fila.observaciones === undefined
        ? null
        : String(fila.observaciones),
    notaFila:
      fila.nota_fila === null || fila.nota_fila === undefined ? null : String(fila.nota_fila),
    filaExcel: Number(fila.fila_excel)
  };
}

function consultarFacetaCodigo(
  db: DatabaseSync,
  idCarga: string,
  tipoHojaId: number,
  filtros: FiltrosRegistros,
  excluir: FacetaRegistro,
  columnaCodigo: string,
  columnaNombre: string
): Array<{ codigo: string; nombre: string; conteo: number }> {
  const where = construirWhere(idCarga, tipoHojaId, filtros, excluir);
  const sql = `
    SELECT ${columnaCodigo} AS codigo, MAX(${columnaNombre}) AS nombre, COUNT(*) AS conteo
    FROM estructura_registros r
    WHERE ${where.sql}
      AND ${columnaCodigo} IS NOT NULL
      AND TRIM(${columnaCodigo}) <> ''
    GROUP BY ${columnaCodigo}
    ORDER BY codigo ASC
  `;
  const filas = db.prepare(sql).all(...where.parametros) as unknown as Array<{
    codigo: string;
    nombre: string | null;
    conteo: number;
  }>;

  return filas.map((fila) => ({
    codigo: String(fila.codigo),
    nombre: fila.nombre === null || fila.nombre === undefined ? String(fila.codigo) : String(fila.nombre),
    conteo: Number(fila.conteo)
  }));
}

function consultarFacetaTexto(
  db: DatabaseSync,
  idCarga: string,
  tipoHojaId: number,
  filtros: FiltrosRegistros,
  excluir: FacetaRegistro,
  columna: string
): Array<{ nombre: string; conteo: number }> {
  const where = construirWhere(idCarga, tipoHojaId, filtros, excluir);
  const sql = `
    SELECT ${columna} AS nombre, COUNT(*) AS conteo
    FROM estructura_registros r
    WHERE ${where.sql}
      AND ${columna} IS NOT NULL
      AND TRIM(${columna}) <> ''
    GROUP BY ${columna}
    ORDER BY nombre ASC
  `;
  const filas = db.prepare(sql).all(...where.parametros) as unknown as Array<{
    nombre: string;
    conteo: number;
  }>;

  return filas.map((fila) => ({
    nombre: String(fila.nombre),
    conteo: Number(fila.conteo)
  }));
}

export function consultarRegistros(
  db: DatabaseSync,
  slugEmpresa: string,
  slugHoja: string,
  filtros: FiltrosRegistros
): RespuestaRegistros {
  const empresa = exigirEmpresaActiva(db, slugEmpresa);
  const contexto = resolverContexto(db, empresa.id, slugHoja, filtros.version);
  const hoja = {
    slug: contexto.tipo.slug,
    etiqueta: contexto.tipo.etiqueta,
    nombreHoja: contexto.tipo.nombreHoja
  };

  if (!contexto.carga || !contexto.contieneHoja) {
    return {
      hoja,
      version: contexto.version,
      registros: [],
      paginacion: {
        page: filtros.page,
        pageSize: filtros.pageSize,
        total: 0,
        totalPaginas: 0
      },
      facetas: facetasVacias()
    };
  }

  const idCarga = contexto.carga.idCarga;
  const tipoHojaId = contexto.tipo.id;
  const where = construirWhere(idCarga, tipoHojaId, filtros);

  const countFila = db
    .prepare(`SELECT COUNT(*) AS total FROM estructura_registros r WHERE ${where.sql}`)
    .get(...where.parametros) as unknown as { total: number } | undefined;
  const total = Number(countFila?.total ?? 0);

  const offset = (filtros.page - 1) * filtros.pageSize;
  const filas = db
    .prepare(
      `SELECT r.*
       FROM estructura_registros r
       WHERE ${where.sql}
       ORDER BY ${ORDEN_SQL[filtros.orden]}
       LIMIT ? OFFSET ?`
    )
    .all(...where.parametros, filtros.pageSize, offset) as unknown as Array<
    Record<string, unknown>
  >;

  const facetas = {
    sucursales: consultarFacetaCodigo(
      db,
      idCarga,
      tipoHojaId,
      filtros,
      "sucursal",
      "r.codigo_sucursal",
      "r.sucursal"
    ),
    proyectos: consultarFacetaCodigo(
      db,
      idCarga,
      tipoHojaId,
      filtros,
      "proyecto",
      "r.codigo_proyecto",
      "r.proyecto"
    ),
    areas: consultarFacetaCodigo(
      db,
      idCarga,
      tipoHojaId,
      filtros,
      "area",
      "r.codigo_area",
      "r.area_negocio"
    ),
    centros: consultarFacetaCodigo(
      db,
      idCarga,
      tipoHojaId,
      filtros,
      "centro",
      "r.codigo_centro_costos",
      "r.nombre_centro_costos"
    ),
    regionales: consultarFacetaTexto(
      db,
      idCarga,
      tipoHojaId,
      filtros,
      "regional",
      "r.regional"
    ),
    zonales: consultarFacetaTexto(db, idCarga, tipoHojaId, filtros, "zonal", "r.zonal"),
    aseguradores: consultarFacetaTexto(
      db,
      idCarga,
      tipoHojaId,
      filtros,
      "asegurador",
      "r.asegurador"
    ),
    secciones: consultarFacetaTexto(
      db,
      idCarga,
      tipoHojaId,
      filtros,
      "seccion",
      "r.seccion"
    )
  };

  return {
    hoja,
    version: contexto.version,
    registros: filas.map(registroDesdeFila),
    paginacion: {
      page: filtros.page,
      pageSize: filtros.pageSize,
      total,
      totalPaginas: Math.ceil(total / filtros.pageSize)
    },
    facetas
  };
}

export function obtenerDetalleRegistro(
  db: DatabaseSync,
  slugEmpresa: string,
  id: number
): DetalleRegistro {
  const empresa = exigirEmpresaActiva(db, slugEmpresa);
  const fila = db
    .prepare(
      `SELECT r.*, c.id_carga, c.version, c.version_num, c.fecha_carga,
              th.slug AS hoja_slug, th.etiqueta AS hoja_etiqueta, th.nombre_hoja AS hoja_nombre
       FROM estructura_registros r
       JOIN cargas c ON c.id_carga = r.id_carga
       JOIN tipos_hoja th ON th.id = r.tipo_hoja_id
       WHERE r.id = ?
         AND r.empresa_id = ?
         AND c.estado = 'vigente'
         AND th.empresa_id = ?`
    )
    .get(id, empresa.id, empresa.id) as unknown as Record<string, unknown> | undefined;

  if (!fila) {
    throw new ErrorLectura("REGISTRO_NO_ENCONTRADO", `No existe el registro ${id}.`, {
      registroId: id
    });
  }

  const base = registroDesdeFila(fila);
  return {
    ...base,
    idCarga: String(fila.id_carga),
    version: String(fila.version),
    versionNum: Number(fila.version_num),
    fechaCarga: String(fila.fecha_carga),
    hoja: {
      slug: String(fila.hoja_slug),
      etiqueta: String(fila.hoja_etiqueta),
      nombreHoja: String(fila.hoja_nombre)
    },
    textoBusqueda: String(fila.texto_busqueda ?? "")
  };
}

export type { ParametroSql };
