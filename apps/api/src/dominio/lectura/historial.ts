import type { DatabaseSync } from "node:sqlite";
import { exigirEmpresaActiva } from "./empresas.js";
import type { HistorialQuery } from "./filtros.js";

export interface ItemHistorial {
  idCarga: string;
  version: string;
  versionNum: number;
  fechaCarga: string;
  empresa: { slug: string; nombre: string };
  usuarioNombre: string;
  usuarioCedula: string;
  usuarioCorreo: string;
  origen: string;
  estado: string;
  reemplazaA: string | null;
  reemplazadaPor: string | null;
  totalRegistros: number;
  totalHojasImportadas: number;
  totalHojasOmitidas: number;
}

export interface RespuestaHistorial {
  items: ItemHistorial[];
  paginacion: {
    page: number;
    pageSize: number;
    total: number;
    totalPaginas: number;
  };
}

export function enmascararCedula(cedula: string): string {
  if (cedula === "SISTEMA") return cedula;
  const digitos = cedula.replace(/\D/g, "");
  if (digitos.length === 0) return "***";
  return `***${digitos.slice(-4)}`;
}

export function enmascararCorreo(correo: string): string {
  if (correo === "sistema@grupo1a.local") return correo;
  const arroba = correo.indexOf("@");
  if (arroba <= 0 || arroba === correo.length - 1) return "***";
  const local = correo.slice(0, arroba);
  const dominio = correo.slice(arroba + 1);
  return `${local.slice(0, 1)}***@${dominio}`;
}

function textoONull(valor: unknown): string | null {
  return valor === null || valor === undefined ? null : String(valor);
}

export function consultarHistorial(
  db: DatabaseSync,
  slugEmpresa: string,
  query: HistorialQuery
): RespuestaHistorial {
  const empresa = exigirEmpresaActiva(db, slugEmpresa);
  const condiciones = ["c.empresa_id = ?"];
  const parametros: Array<string | number> = [empresa.id];

  if (query.estado !== "todas") {
    condiciones.push("c.estado = ?");
    parametros.push(query.estado);
  }

  const whereSql = condiciones.join(" AND ");
  const countFila = db
    .prepare(`SELECT COUNT(*) AS total FROM cargas c WHERE ${whereSql}`)
    .get(...parametros) as unknown as { total: number } | undefined;
  const total = Number(countFila?.total ?? 0);

  const offset = (query.page - 1) * query.pageSize;
  const filas = db
    .prepare(
      `SELECT c.id_carga, c.version, c.version_num, c.fecha_carga,
              e.slug AS empresa_slug, e.nombre AS empresa_nombre,
              c.usuario_nombre, c.usuario_cedula, c.usuario_correo,
              c.origen, c.estado, c.reemplaza_a, c.reemplazada_por,
              c.total_registros, c.total_hojas_importadas, c.total_hojas_omitidas
       FROM cargas c
       JOIN empresas e ON e.id = c.empresa_id
       WHERE ${whereSql}
       ORDER BY c.fecha_carga DESC, c.id_carga DESC
       LIMIT ? OFFSET ?`
    )
    .all(...parametros, query.pageSize, offset) as unknown as Array<
    Record<string, unknown>
  >;

  const items: ItemHistorial[] = filas.map((fila) => ({
    idCarga: String(fila.id_carga),
    version: String(fila.version),
    versionNum: Number(fila.version_num),
    fechaCarga: String(fila.fecha_carga),
    empresa: { slug: String(fila.empresa_slug), nombre: String(fila.empresa_nombre) },
    usuarioNombre: String(fila.usuario_nombre),
    usuarioCedula: enmascararCedula(String(fila.usuario_cedula)),
    usuarioCorreo: enmascararCorreo(String(fila.usuario_correo)),
    origen: String(fila.origen),
    estado: String(fila.estado),
    reemplazaA: textoONull(fila.reemplaza_a),
    reemplazadaPor: textoONull(fila.reemplazada_por),
    totalRegistros: Number(fila.total_registros),
    totalHojasImportadas: Number(fila.total_hojas_importadas),
    totalHojasOmitidas: Number(fila.total_hojas_omitidas)
  }));

  return {
    items,
    paginacion: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPaginas: Math.ceil(total / query.pageSize)
    }
  };
}
