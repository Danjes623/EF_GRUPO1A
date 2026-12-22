export { VERSION_API } from "./version-api.js";
export {
  normalizarEncabezado,
  normalizarTexto,
  normalizarTextoBusqueda,
  quitarTildes,
  colapsarEspacios
} from "./texto.js";
export { extraerVersion, versionNumero, type VersionExtraida } from "./version.js";
export {
  parsearPorcentaje,
  formatearPorcentaje,
  type ResultadoPorcentaje
} from "./porcentaje.js";
export {
  esquemaErrorApi,
  esquemaPaginacion,
  esquemaAdvertencia,
  esquemaHojaPrevisualizacion,
  esquemaPrevisualizacion
} from "./esquemas.js";
export type {
  ErrorApi,
  Paginacion,
  Advertencia,
  HojaPrevisualizacion,
  Previsualizacion
} from "./esquemas.js";
