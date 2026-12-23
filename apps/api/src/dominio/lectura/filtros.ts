import { z } from "zod";
import { normalizarTextoBusqueda } from "@estructura/shared";
import { ErrorLectura } from "./errores.js";

export type ParametroSql = string | number | null;

export const esquemaParamsEmpresa = z.object({
  slug: z.string().trim().min(1)
});

export const esquemaParamsHoja = z.object({
  slug: z.string().trim().min(1),
  hoja: z.string().trim().min(1)
});

export const esquemaParamsRegistro = z.object({
  slug: z.string().trim().min(1),
  id: z.coerce.number().int().positive()
});

export const esquemaHistorialQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  estado: z.enum(["vigente", "reemplazada", "todas"]).default("todas")
});

const textoOpcional = z.string().trim().optional();
const numeroOpcional = z.coerce.number().min(0).max(1).optional();

export const esquemaRegistrosQuery = z
  .object({
    version: textoOpcional,
    q: textoOpcional,
    sucursal: textoOpcional,
    proyecto: textoOpcional,
    area: textoOpcional,
    centro: textoOpcional,
    regional: textoOpcional,
    zonal: textoOpcional,
    asegurador: textoOpcional,
    seccion: textoOpcional,
    porcentajeMin: numeroOpcional,
    porcentajeMax: numeroOpcional,
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(50),
    orden: z
      .enum(["fila_excel", "sucursal", "proyecto", "area", "porcentaje"])
      .default("fila_excel")
  })
  .refine(
    (datos) =>
      datos.porcentajeMin === undefined ||
      datos.porcentajeMax === undefined ||
      datos.porcentajeMin <= datos.porcentajeMax,
    {
      message: "porcentajeMin no puede ser mayor que porcentajeMax.",
      path: ["porcentajeMin"]
    }
  );

export type FiltrosRegistros = z.infer<typeof esquemaRegistrosQuery>;
export type HistorialQuery = z.infer<typeof esquemaHistorialQuery>;

export function validar<T extends z.ZodType>(
  esquema: T,
  datos: unknown
): z.infer<T> {
  const resultado = esquema.safeParse(datos);
  if (!resultado.success) {
    throw new ErrorLectura("SOLICITUD_INVALIDA", "Los parametros de la solicitud no son validos.", {
      errores: resultado.error.issues.map((issue) => ({
        campo: issue.path.join("."),
        mensaje: issue.message
      }))
    });
  }
  return resultado.data;
}

export function escaparLike(texto: string): string {
  return texto.replace(/[\\%_]/g, (caracter) => `\\${caracter}`);
}

export type FacetaRegistro =
  | "sucursal"
  | "proyecto"
  | "area"
  | "centro"
  | "regional"
  | "zonal"
  | "asegurador"
  | "seccion";

interface CondicionFiltro {
  parametro: keyof FiltrosRegistros;
  faceta: FacetaRegistro;
  columna: string;
}

const CONDICIONES_EXACTAS: CondicionFiltro[] = [
  { parametro: "sucursal", faceta: "sucursal", columna: "r.codigo_sucursal" },
  { parametro: "proyecto", faceta: "proyecto", columna: "r.codigo_proyecto" },
  { parametro: "area", faceta: "area", columna: "r.codigo_area" },
  { parametro: "centro", faceta: "centro", columna: "r.codigo_centro_costos" },
  { parametro: "regional", faceta: "regional", columna: "r.regional" },
  { parametro: "zonal", faceta: "zonal", columna: "r.zonal" },
  { parametro: "asegurador", faceta: "asegurador", columna: "r.asegurador" },
  { parametro: "seccion", faceta: "seccion", columna: "r.seccion" }
];

export interface WhereGenerado {
  sql: string;
  parametros: ParametroSql[];
}

export function construirWhere(
  idCarga: string,
  tipoHojaId: number,
  filtros: FiltrosRegistros,
  excluirFaceta?: FacetaRegistro
): WhereGenerado {
  const condiciones = ["r.id_carga = ?", "r.tipo_hoja_id = ?"];
  const parametros: ParametroSql[] = [idCarga, tipoHojaId];

  for (const condicion of CONDICIONES_EXACTAS) {
    if (excluirFaceta === condicion.faceta) continue;
    const valor = filtros[condicion.parametro];
    if (typeof valor === "string" && valor.length > 0) {
      condiciones.push(`${condicion.columna} = ?`);
      parametros.push(valor);
    }
  }

  if (filtros.q && filtros.q.length > 0) {
    const normalizado = normalizarTextoBusqueda(filtros.q);
    if (normalizado.length > 0) {
      condiciones.push("r.texto_busqueda LIKE ? ESCAPE '\\'");
      parametros.push(`%${escaparLike(normalizado)}%`);
    }
  }

  if (filtros.porcentajeMin !== undefined) {
    condiciones.push("r.porcentaje_estructura >= ?");
    parametros.push(filtros.porcentajeMin);
  }

  if (filtros.porcentajeMax !== undefined) {
    condiciones.push("r.porcentaje_estructura <= ?");
    parametros.push(filtros.porcentajeMax);
  }

  return {
    sql: condiciones.join(" AND "),
    parametros
  };
}

export const ORDEN_SQL: Record<FiltrosRegistros["orden"], string> = {
  fila_excel: "r.fila_excel ASC, r.id ASC",
  sucursal: "r.sucursal ASC, r.fila_excel ASC, r.id ASC",
  proyecto: "r.proyecto ASC, r.fila_excel ASC, r.id ASC",
  area: "r.area_negocio ASC, r.fila_excel ASC, r.id ASC",
  porcentaje: "r.porcentaje_estructura ASC, r.fila_excel ASC, r.id ASC"
};
