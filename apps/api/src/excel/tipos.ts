export type TipoHoja =
  | "REGIONALES"
  | "PROCESO_ESPECIALES"
  | "PROYECTOS_MARCHA"
  | "CUENTAS_MEDICAS"
  | "OTRA";

export type MotivoOmision = "OCULTA" | "NO_EF" | "SIN_ENCABEZADO";

export type CampoRegistro =
  | "codigoSucursal"
  | "sucursal"
  | "codigoProyecto"
  | "proyecto"
  | "codigoArea"
  | "areaNegocio"
  | "porcentajeEstructura"
  | "codigoCentroCostos"
  | "nombreCentroCostos"
  | "regional"
  | "zonal"
  | "asegurador"
  | "observaciones";

export interface AdvertenciaParser {
  codigo: string;
  hoja: string;
  fila: number | null;
  mensaje: string;
}

export interface RegistroParseado {
  filaExcel: number;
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
  textoBusqueda: string;
}

export interface NotaParseada {
  filaExcel: number;
  seccion: string | null;
  texto: string;
}

export type TipoFila =
  | "VACIA"
  | "SECCION"
  | "ENCABEZADO_REPETIDO"
  | "DATO"
  | "NOTA";

export interface FilaExcelParseada {
  filaExcel: number;
  tipo: TipoFila;
  seccion: string | null;
  valores: Record<string, string | number | null>;
}

export interface HojaAnalizada {
  nombreHoja: string;
  etiqueta: string | null;
  tipo: TipoHoja | null;
  ordenExcel: number;
  estado: "importada" | "omitida";
  motivoOmision: MotivoOmision | null;
  filaEncabezado: number | null;
  registros: RegistroParseado[];
  notas: NotaParseada[];
  filas: FilaExcelParseada[];
  totalSecciones: number;
  advertencias: AdvertenciaParser[];
}

export interface ArchivoAnalizado {
  nombreArchivo: string;
  rutaArchivo: string;
  bytes: number;
  hash: string;
  version: string;
  versionNum: number;
  hojas: HojaAnalizada[];
  totalRegistros: number;
  hojasImportadas: number;
  hojasOmitidas: number;
  advertencias: AdvertenciaParser[];
}
