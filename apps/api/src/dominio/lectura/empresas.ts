import type { DatabaseSync } from "node:sqlite";
import { ErrorLectura } from "./errores.js";

export interface ResumenEmpresa {
  versionVigente: string | null;
  fechaUltimaCarga: string | null;
  totalRegistros: number;
  totalVersiones: number;
  totalHojas: number;
}

export interface EmpresaListado {
  slug: string;
  nombre: string;
  logoArchivo: string;
  logoAlt: string;
  activa: boolean;
  orden: number;
  proximamente: boolean;
  resumen: ResumenEmpresa | null;
}

export interface ResumenEmpresaDetalle {
  empresa: { slug: string; nombre: string };
  versionVigente: string | null;
  fechaUltimaCarga: string | null;
  ultimaCarga: {
    idCarga: string;
    version: string;
    fechaCarga: string;
    usuarioNombre: string;
  } | null;
  totalVersiones: number;
  totalRegistrosVersionVigente: number;
  hojas: number;
}

export interface HojaCatalogo {
  id: number;
  slug: string;
  nombreHoja: string;
  etiqueta: string;
  orden: number;
  existeEnVersionVigente: boolean;
  registrosVersionVigente: number;
  ultimaVersion: string | null;
  columnasFiltro: string[];
}

export interface HojasEmpresaRespuesta {
  empresa: { slug: string; nombre: string };
  versionVigente: string | null;
  hojas: HojaCatalogo[];
}

export interface VersionesHojaRespuesta {
  hoja: { slug: string; etiqueta: string; nombreHoja: string };
  versionVigente: string | null;
  versiones: Array<{
    version: string;
    versionNum: number;
    idCarga: string;
    fechaCarga: string;
    registros: number;
  }>;
}

interface EmpresaDb {
  id: number;
  slug: string;
  nombre: string;
  logoArchivo: string;
  logoAlt: string;
  activa: number;
  orden: number;
}

interface CargaResumenDb {
  idCarga: string;
  version: string;
  versionNum: number;
  fechaCarga: string;
  usuarioNombre: string;
  totalRegistros: number;
}

interface TipoHojaDb {
  id: number;
  slug: string;
  nombreHoja: string;
  etiqueta: string;
  orden: number;
}

const COLUMNAS_FILTRO: Record<string, string[]> = {
  regionales: ["sucursal", "proyecto", "area_negocio", "porcentaje"],
  "proceso-especiales": ["sucursal", "proyecto", "area_negocio", "centro_costos"],
  "proyectos-marcha": ["sucursal", "proyecto", "area_negocio", "porcentaje"],
  "cuentas-medicas": [
    "sucursal",
    "proyecto",
    "area_negocio",
    "regional",
    "zonal",
    "asegurador"
  ]
};

function obtenerEmpresaCompleta(db: DatabaseSync, slug: string): EmpresaDb | undefined {
  const fila = db
    .prepare(
      `SELECT id, slug, nombre, logo_archivo AS logoArchivo, logo_alt AS logoAlt, activa, orden
       FROM empresas WHERE slug = ?`
    )
    .get(slug) as unknown as EmpresaDb | undefined;
  if (!fila) return undefined;
  return {
    id: Number(fila.id),
    slug: String(fila.slug),
    nombre: String(fila.nombre),
    logoArchivo: String(fila.logoArchivo),
    logoAlt: String(fila.logoAlt),
    activa: Number(fila.activa),
    orden: Number(fila.orden)
  };
}

export function exigirEmpresaActiva(db: DatabaseSync, slug: string): EmpresaDb {
  const empresa = obtenerEmpresaCompleta(db, slug);
  if (!empresa) {
    throw new ErrorLectura("EMPRESA_NO_ENCONTRADA", `No existe la empresa ${slug}.`, {
      empresaSlug: slug
    });
  }
  if (empresa.activa !== 1) {
    throw new ErrorLectura(
      "EMPRESA_PROXIMAMENTE",
      `La empresa ${empresa.nombre} esta proximamente.`,
      { empresaSlug: slug }
    );
  }
  return empresa;
}

function obtenerUltimaCarga(db: DatabaseSync, empresaId: number): CargaResumenDb | undefined {
  const fila = db
    .prepare(
      `SELECT id_carga AS idCarga, version, version_num AS versionNum,
              fecha_carga AS fechaCarga, usuario_nombre AS usuarioNombre,
              total_registros AS totalRegistros
       FROM cargas
       WHERE empresa_id = ? AND estado = 'vigente'
       ORDER BY version_num DESC, fecha_carga DESC
       LIMIT 1`
    )
    .get(empresaId) as unknown as CargaResumenDb | undefined;
  if (!fila) return undefined;
  return {
    idCarga: String(fila.idCarga),
    version: String(fila.version),
    versionNum: Number(fila.versionNum),
    fechaCarga: String(fila.fechaCarga),
    usuarioNombre: String(fila.usuarioNombre),
    totalRegistros: Number(fila.totalRegistros)
  };
}

function contarVersionesVigentes(db: DatabaseSync, empresaId: number): number {
  const fila = db
    .prepare(
      "SELECT COUNT(*) AS total FROM cargas WHERE empresa_id = ? AND estado = 'vigente'"
    )
    .get(empresaId) as unknown as { total: number } | undefined;
  return Number(fila?.total ?? 0);
}

function contarHojasActivas(db: DatabaseSync, empresaId: number): number {
  const fila = db
    .prepare(
      "SELECT COUNT(*) AS total FROM tipos_hoja WHERE empresa_id = ? AND activo = 1"
    )
    .get(empresaId) as unknown as { total: number } | undefined;
  return Number(fila?.total ?? 0);
}

function construirResumenEmpresa(db: DatabaseSync, empresaId: number): {
  ultima: CargaResumenDb | undefined;
  resumen: ResumenEmpresa;
} {
  const ultima = obtenerUltimaCarga(db, empresaId);
  const totalVersiones = contarVersionesVigentes(db, empresaId);
  const totalHojas = contarHojasActivas(db, empresaId);

  return {
    ultima,
    resumen: {
      versionVigente: ultima?.version ?? null,
      fechaUltimaCarga: ultima?.fechaCarga ?? null,
      totalRegistros: ultima?.totalRegistros ?? 0,
      totalVersiones,
      totalHojas
    }
  };
}

export function listarEmpresas(db: DatabaseSync): { empresas: EmpresaListado[] } {
  const filas = db
    .prepare(
      `SELECT id, slug, nombre, logo_archivo AS logoArchivo, logo_alt AS logoAlt, activa, orden
       FROM empresas ORDER BY orden`
    )
    .all() as unknown as EmpresaDb[];

  const empresas = filas.map((fila) => {
    const activa = Number(fila.activa) === 1;
    return {
      slug: String(fila.slug),
      nombre: String(fila.nombre),
      logoArchivo: String(fila.logoArchivo),
      logoAlt: String(fila.logoAlt),
      activa,
      orden: Number(fila.orden),
      proximamente: !activa,
      resumen: activa ? construirResumenEmpresa(db, Number(fila.id)).resumen : null
    };
  });

  return { empresas };
}

export function obtenerResumenEmpresa(
  db: DatabaseSync,
  slug: string
): ResumenEmpresaDetalle {
  const empresa = exigirEmpresaActiva(db, slug);
  const { ultima, resumen } = construirResumenEmpresa(db, empresa.id);

  return {
    empresa: { slug: empresa.slug, nombre: empresa.nombre },
    versionVigente: resumen.versionVigente,
    fechaUltimaCarga: resumen.fechaUltimaCarga,
    ultimaCarga: ultima
      ? {
          idCarga: ultima.idCarga,
          version: ultima.version,
          fechaCarga: ultima.fechaCarga,
          usuarioNombre: ultima.usuarioNombre
        }
      : null,
    totalVersiones: resumen.totalVersiones,
    totalRegistrosVersionVigente: resumen.totalRegistros,
    hojas: resumen.totalHojas
  };
}

export function listarHojasEmpresa(db: DatabaseSync, slug: string): HojasEmpresaRespuesta {
  const empresa = exigirEmpresaActiva(db, slug);
  const ultima = obtenerUltimaCarga(db, empresa.id);
  const tipos = db
    .prepare(
      `SELECT id, slug, nombre_hoja AS nombreHoja, etiqueta, orden
       FROM tipos_hoja
       WHERE empresa_id = ? AND activo = 1
       ORDER BY orden`
    )
    .all(empresa.id) as unknown as TipoHojaDb[];

  const hojas = tipos.map((tipo) => {
    let existe = false;
    let registros = 0;

    if (ultima) {
      const hojaCarga = db
        .prepare(
          `SELECT total_filas FROM hojas_carga
           WHERE id_carga = ? AND tipo_hoja_id = ? AND estado = 'importada'`
        )
        .get(ultima.idCarga, Number(tipo.id)) as unknown as { total_filas: number } | undefined;

      if (hojaCarga) {
        existe = true;
        const conteo = db
          .prepare(
            `SELECT COUNT(*) AS total FROM estructura_registros
             WHERE id_carga = ? AND tipo_hoja_id = ?`
          )
          .get(ultima.idCarga, Number(tipo.id)) as unknown as { total: number } | undefined;
        registros = Number(conteo?.total ?? 0);
      }
    }

    const slugHoja = String(tipo.slug);
    return {
      id: Number(tipo.id),
      slug: slugHoja,
      nombreHoja: String(tipo.nombreHoja),
      etiqueta: String(tipo.etiqueta),
      orden: Number(tipo.orden),
      existeEnVersionVigente: existe,
      registrosVersionVigente: registros,
      ultimaVersion: ultima?.version ?? null,
      columnasFiltro: COLUMNAS_FILTRO[slugHoja] ?? []
    };
  });

  return {
    empresa: { slug: empresa.slug, nombre: empresa.nombre },
    versionVigente: ultima?.version ?? null,
    hojas
  };
}

export function listarVersionesHoja(
  db: DatabaseSync,
  slugEmpresa: string,
  slugHoja: string
): VersionesHojaRespuesta {
  const empresa = exigirEmpresaActiva(db, slugEmpresa);
  const tipo = db
    .prepare(
      `SELECT id, slug, nombre_hoja AS nombreHoja, etiqueta, orden
       FROM tipos_hoja
       WHERE empresa_id = ? AND slug = ? AND activo = 1`
    )
    .get(empresa.id, slugHoja) as unknown as TipoHojaDb | undefined;

  if (!tipo) {
    throw new ErrorLectura("HOJA_NO_ENCONTRADA", `No existe la hoja ${slugHoja}.`, {
      hojaSlug: slugHoja
    });
  }

  const ultima = obtenerUltimaCarga(db, empresa.id);
  const versiones = db
    .prepare(
      `SELECT c.version, c.version_num AS versionNum, c.id_carga AS idCarga,
              c.fecha_carga AS fechaCarga,
              (SELECT COUNT(*) FROM estructura_registros r
               WHERE r.id_carga = c.id_carga AND r.tipo_hoja_id = hc.tipo_hoja_id) AS registros
       FROM cargas c
       JOIN hojas_carga hc ON hc.id_carga = c.id_carga
       WHERE c.empresa_id = ?
         AND c.estado = 'vigente'
         AND hc.tipo_hoja_id = ?
         AND hc.estado = 'importada'
       ORDER BY c.version_num DESC`
    )
    .all(empresa.id, Number(tipo.id)) as unknown as Array<{
    version: string;
    versionNum: number;
    idCarga: string;
    fechaCarga: string;
    registros: number;
  }>;

  return {
    hoja: {
      slug: String(tipo.slug),
      etiqueta: String(tipo.etiqueta),
      nombreHoja: String(tipo.nombreHoja)
    },
    versionVigente: ultima?.version ?? null,
    versiones: versiones.map((fila) => ({
      version: String(fila.version),
      versionNum: Number(fila.versionNum),
      idCarga: String(fila.idCarga),
      fechaCarga: String(fila.fechaCarga),
      registros: Number(fila.registros)
    }))
  };
}
