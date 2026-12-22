import type { DatabaseSync } from "node:sqlite";

export interface EmpresaResumen {
  id: number;
  slug: string;
  nombre: string;
}

export interface CargaVigenteResumen {
  idCarga: string;
  version: string;
  versionNum: number;
  archivoHash: string;
  fechaCarga: string;
}

export function obtenerEmpresa(db: DatabaseSync, slug: string): EmpresaResumen | undefined {
  const fila = db
    .prepare("SELECT id, slug, nombre FROM empresas WHERE slug = ?")
    .get(slug) as unknown as
    | { id: number; slug: string; nombre: string }
    | undefined;
  if (!fila) return undefined;
  return { id: Number(fila.id), slug: String(fila.slug), nombre: String(fila.nombre) };
}

export function obtenerCargaVigente(
  db: DatabaseSync,
  empresaId: number,
  version: string
): CargaVigenteResumen | undefined {
  const fila = db
    .prepare(
      `SELECT id_carga, version, version_num, archivo_hash, fecha_carga
       FROM cargas
       WHERE empresa_id = ? AND version = ? AND estado = 'vigente'`
    )
    .get(empresaId, version) as unknown as
    | {
        id_carga: string;
        version: string;
        version_num: number;
        archivo_hash: string;
        fecha_carga: string;
      }
    | undefined;

  if (!fila) return undefined;
  return {
    idCarga: String(fila.id_carga),
    version: String(fila.version),
    versionNum: Number(fila.version_num),
    archivoHash: String(fila.archivo_hash),
    fechaCarga: String(fila.fecha_carga)
  };
}
