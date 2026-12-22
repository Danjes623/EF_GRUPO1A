import { z } from "zod";

export const esquemaErrorApi = z.object({
  error: z.object({
    codigo: z.string(),
    mensaje: z.string(),
    detalles: z.record(z.string(), z.unknown()).default({})
  })
});

export const esquemaPaginacion = z.object({
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1).max(100),
  total: z.number().int().min(0),
  totalPaginas: z.number().int().min(0)
});

export const esquemaAdvertencia = z.object({
  codigo: z.string(),
  hoja: z.string(),
  fila: z.number().int().nullable().optional(),
  mensaje: z.string()
});

export const esquemaHojaPrevisualizacion = z.object({
  nombre: z.string(),
  etiqueta: z.string().optional(),
  estado: z.enum(["importada", "omitida"]),
  motivo: z.enum(["OCULTA", "NO_EF", "SIN_ENCABEZADO"]).optional(),
  filaEncabezado: z.number().int().nullable().optional(),
  registros: z.number().int().min(0).optional(),
  secciones: z.number().int().min(0).optional(),
  notas: z.number().int().min(0).optional()
});

export const esquemaPrevisualizacion = z.object({
  validacionId: z.string().optional(),
  empresa: z.object({ slug: z.string(), nombre: z.string() }),
  archivo: z.object({
    nombre: z.string(),
    bytes: z.number().int().min(0),
    hash: z.string()
  }),
  version: z.string(),
  versionNum: z.number().int(),
  existeVersion: z.boolean(),
  requiereReemplazo: z.boolean(),
  hojas: z.array(esquemaHojaPrevisualizacion),
  totales: z.object({
    registros: z.number().int().min(0),
    hojasImportadas: z.number().int().min(0),
    hojasOmitidas: z.number().int().min(0)
  }),
  advertencias: z.array(esquemaAdvertencia)
});

export type ErrorApi = z.infer<typeof esquemaErrorApi>;
export type Paginacion = z.infer<typeof esquemaPaginacion>;
export type Advertencia = z.infer<typeof esquemaAdvertencia>;
export type HojaPrevisualizacion = z.infer<typeof esquemaHojaPrevisualizacion>;
export type Previsualizacion = z.infer<typeof esquemaPrevisualizacion>;
