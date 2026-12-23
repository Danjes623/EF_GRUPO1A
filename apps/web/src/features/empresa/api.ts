import { fetchJson } from "@/lib/api";

export interface EmpresaResumenDetalle {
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

export interface RespuestaHojasEmpresa {
  empresa: { slug: string; nombre: string };
  versionVigente: string | null;
  hojas: HojaCatalogo[];
}

export interface VersionHoja {
  version: string;
  versionNum: number;
  idCarga: string;
  fechaCarga: string;
  registros: number;
}

export interface RespuestaVersionesHoja {
  hoja: { slug: string; etiqueta: string; nombreHoja: string };
  versionVigente: string | null;
  versiones: VersionHoja[];
}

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

export interface FacetaCodigo {
  codigo: string;
  nombre: string;
  conteo: number;
}

export interface FacetaTexto {
  nombre: string;
  conteo: number;
}

export interface FacetasRegistros {
  sucursales: FacetaCodigo[];
  proyectos: FacetaCodigo[];
  areas: FacetaCodigo[];
  centros: FacetaCodigo[];
  regionales: FacetaTexto[];
  zonales: FacetaTexto[];
  aseguradores: FacetaTexto[];
  secciones: FacetaTexto[];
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
  facetas: FacetasRegistros;
}

export interface DetalleRegistro extends RegistroListado {
  idCarga: string;
  version: string;
  versionNum: number;
  fechaCarga: string;
  hoja: { slug: string; etiqueta: string; nombreHoja: string };
  textoBusqueda: string;
}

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

export interface FiltrosRegistrosQuery {
  version?: string;
  q?: string;
  sucursal?: string;
  proyecto?: string;
  area?: string;
  centro?: string;
  regional?: string;
  zonal?: string;
  asegurador?: string;
  seccion?: string;
  porcentajeMin?: string;
  porcentajeMax?: string;
  page?: number;
  pageSize?: number;
  orden?: string;
}

function agregarParametros(url: URLSearchParams, filtros: FiltrosRegistrosQuery): void {
  const entradas: Array<[string, string | number | undefined]> = [
    ["version", filtros.version],
    ["q", filtros.q],
    ["sucursal", filtros.sucursal],
    ["proyecto", filtros.proyecto],
    ["area", filtros.area],
    ["centro", filtros.centro],
    ["regional", filtros.regional],
    ["zonal", filtros.zonal],
    ["asegurador", filtros.asegurador],
    ["seccion", filtros.seccion],
    ["porcentajeMin", filtros.porcentajeMin],
    ["porcentajeMax", filtros.porcentajeMax],
    ["page", filtros.page],
    ["pageSize", filtros.pageSize],
    ["orden", filtros.orden]
  ];
  for (const [clave, valor] of entradas) {
    if (valor !== undefined && String(valor).length > 0) {
      url.set(clave, String(valor));
    }
  }
}

export function obtenerResumenEmpresa(slug: string): Promise<EmpresaResumenDetalle> {
  return fetchJson<EmpresaResumenDetalle>(`/api/empresas/${encodeURIComponent(slug)}/resumen`);
}

export function obtenerHojasEmpresa(slug: string): Promise<RespuestaHojasEmpresa> {
  return fetchJson<RespuestaHojasEmpresa>(`/api/empresas/${encodeURIComponent(slug)}/hojas`);
}

export function obtenerVersionesHoja(
  slug: string,
  hoja: string
): Promise<RespuestaVersionesHoja> {
  return fetchJson<RespuestaVersionesHoja>(
    `/api/empresas/${encodeURIComponent(slug)}/hojas/${encodeURIComponent(hoja)}/versiones`
  );
}

export function obtenerRegistros(
  slug: string,
  hoja: string,
  filtros: FiltrosRegistrosQuery
): Promise<RespuestaRegistros> {
  const url = new URLSearchParams();
  agregarParametros(url, filtros);
  const query = url.toString();
  return fetchJson<RespuestaRegistros>(
    `/api/empresas/${encodeURIComponent(slug)}/hojas/${encodeURIComponent(hoja)}/registros${query ? `?${query}` : ""}`
  );
}

export function obtenerDetalleRegistro(slug: string, id: number): Promise<DetalleRegistro> {
  return fetchJson<DetalleRegistro>(
    `/api/empresas/${encodeURIComponent(slug)}/registros/${id}`
  );
}

export function obtenerHistorial(
  slug: string,
  parametros: { page?: number; pageSize?: number; estado?: "todas" | "vigente" | "reemplazada" }
): Promise<RespuestaHistorial> {
  const url = new URLSearchParams();
  if (parametros.page) url.set("page", String(parametros.page));
  if (parametros.pageSize) url.set("pageSize", String(parametros.pageSize));
  if (parametros.estado) url.set("estado", parametros.estado);
  const query = url.toString();
  return fetchJson<RespuestaHistorial>(
    `/api/empresas/${encodeURIComponent(slug)}/historial${query ? `?${query}` : ""}`
  );
}
