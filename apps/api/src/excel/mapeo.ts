import { normalizarEncabezado } from "@estructura/shared";
import type { CampoRegistro, TipoHoja } from "./tipos.js";

export const ENCABEZADOS_CONOCIDOS: Record<string, CampoRegistro> = {
  "CODIGOS DE SUCURSALES": "codigoSucursal",
  SUCURSALES: "sucursal",
  "CODIGOS DE PROYECTOS": "codigoProyecto",
  PROYECTOS: "proyecto",
  "CODIGOS DE AREAS": "codigoArea",
  "AREAS DE NEGOCIOS": "areaNegocio",
  "% DE ESTRUCTURAS": "porcentajeEstructura",
  "%DE ESTRUCTURAS": "porcentajeEstructura",
  "CODIGO CENTRO DE COSTOS": "codigoCentroCostos",
  "NOMBRE CENTRO COSTOS": "nombreCentroCostos",
  REGIONAL: "regional",
  ZONAL: "zonal",
  ASEGURADOR: "asegurador",
  OBSERVACIONES: "observaciones"
};

export const ENCABEZADOS_REPETIDOS = new Set([
  ...Object.keys(ENCABEZADOS_CONOCIDOS),
  "PROYECTO",
  "CENTRO DE COSTO",
  "AREA NEGOCIO",
  "DISTRIBUCION",
  "DISTRIBUCCION"
]);

const TIPOS_CONOCIDOS: Record<string, TipoHoja> = {
  "EF - REGIONALES": "REGIONALES",
  "EF - PROCESO ESPECIALES": "PROCESO_ESPECIALES",
  "EF - PROYECTOS MARCHA": "PROYECTOS_MARCHA",
  "EF - CUENTAS MEDICAS": "CUENTAS_MEDICAS"
};

const ETIQUETAS_CONOCIDAS: Record<TipoHoja, string> = {
  REGIONALES: "Regionales",
  PROCESO_ESPECIALES: "Proceso Especiales",
  PROYECTOS_MARCHA: "Proyectos Marcha",
  CUENTAS_MEDICAS: "Cuentas Médicas",
  OTRA: ""
};

export function clasificarTipoHoja(nombreHoja: string): TipoHoja {
  const normalizado = normalizarEncabezado(nombreHoja);
  return TIPOS_CONOCIDOS[normalizado] ?? "OTRA";
}

export function obtenerEtiquetaHoja(nombreHoja: string, tipo?: TipoHoja | null): string {
  const tipoReal = tipo ?? clasificarTipoHoja(nombreHoja);
  if (tipoReal !== "OTRA") return ETIQUETAS_CONOCIDAS[tipoReal];

  const sinPrefijo = nombreHoja.replace(/^\s*EF\s*-\s*/i, "").trim();
  return sinPrefijo
    .toLowerCase()
    .replace(/(^|\s)(\p{L})/gu, (_match, espacio: string, letra: string) => {
      return `${espacio}${letra.toUpperCase()}`;
    });
}

export function columnaAIndice(letras: string): number {
  let indice = 0;
  for (const letra of letras.toUpperCase()) {
    indice = indice * 26 + (letra.charCodeAt(0) - 64);
  }
  return indice;
}

export function indiceAColumna(indice: number): string {
  let restante = indice;
  let resultado = "";
  while (restante > 0) {
    const modulo = (restante - 1) % 26;
    resultado = String.fromCharCode(65 + modulo) + resultado;
    restante = Math.floor((restante - 1) / 26);
  }
  return resultado;
}
