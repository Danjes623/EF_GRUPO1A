import type { Worksheet } from "exceljs-community";
import {
  normalizarEncabezado,
  normalizarTexto,
  normalizarTextoBusqueda,
  parsearPorcentaje
} from "@estructura/shared";
import { ErrorIngesta } from "./errores.js";
import { expandirHoja, type ValorCelda } from "./expansion.js";
import {
  ENCABEZADOS_CONOCIDOS,
  ENCABEZADOS_REPETIDOS,
  clasificarTipoHoja,
  indiceAColumna,
  obtenerEtiquetaHoja
} from "./mapeo.js";
import type {
  AdvertenciaParser,
  CampoRegistro,
  FilaExcelParseada,
  HojaAnalizada,
  NotaParseada,
  RegistroParseado
} from "./tipos.js";

const CAMPOS_CODIGO: CampoRegistro[] = [
  "codigoSucursal",
  "codigoProyecto",
  "codigoArea",
  "codigoCentroCostos"
];

const CAMPOS_TEXTO: CampoRegistro[] = [
  "codigoSucursal",
  "sucursal",
  "codigoProyecto",
  "proyecto",
  "codigoArea",
  "areaNegocio",
  "codigoCentroCostos",
  "nombreCentroCostos",
  "regional",
  "zonal",
  "asegurador",
  "observaciones"
];

function aTexto(valor: ValorCelda): string | null {
  if (valor === null) return null;
  return normalizarTexto(valor);
}

function normalizarCodigo(valor: ValorCelda): string | null {
  if (valor === null) return null;
  if (typeof valor === "number") {
    return Number.isInteger(valor) ? String(valor) : String(valor);
  }
  return normalizarTexto(valor);
}

function esCodigoNumerico(valor: ValorCelda): boolean {
  if (valor === null) return false;
  if (typeof valor === "number") {
    return Number.isInteger(valor) && Math.abs(valor).toString().length >= 2;
  }
  return /^\d{2,}$/.test(valor.trim());
}

function pareceNumero(valor: ValorCelda): boolean {
  if (valor === null) return false;
  if (typeof valor === "number") return true;
  const texto = valor.trim().replace(/\s+/g, "");
  return /^[+-]?\d+([.,]\d+)?%?$/.test(texto);
}

function esValorSeccion(valor: ValorCelda): boolean {
  if (valor === null) return false;
  return !pareceNumero(valor) && aTexto(valor) !== null;
}

function detectarSeccion(valoresMapeados: ValorCelda[]): string | null {
  const noVacios = valoresMapeados.filter((valor): valor is string | number => valor !== null);
  if (noVacios.length === 0) return null;

  const primero = noVacios[0];
  if (primero === undefined) return null;

  if (noVacios.length === 1) {
    return esValorSeccion(primero) ? aTexto(primero) : null;
  }

  if (!noVacios.every((valor) => esValorSeccion(valor))) return null;

  const clave = normalizarEncabezado(primero);
  const todosIguales = noVacios.every((valor) => normalizarEncabezado(valor) === clave);
  return todosIguales ? aTexto(primero) : null;
}

function detectarFilaEncabezado(
  matriz: ValorCelda[][],
  maxFila: number,
  maxColumna: number
): number | null {
  const limite = Math.min(20, maxFila);
  for (let fila = 1; fila <= limite; fila += 1) {
    const filaActual = matriz[fila];
    if (!filaActual) continue;
    for (let columna = 1; columna <= maxColumna; columna += 1) {
      if (normalizarEncabezado(filaActual[columna]) === "CODIGOS DE SUCURSALES") {
        return fila;
      }
    }
  }
  return null;
}

export function analizarHoja(
  hoja: Worksheet,
  nombreHoja: string,
  ordenExcel: number
): HojaAnalizada {
  const tipo = clasificarTipoHoja(nombreHoja);
  const etiqueta = obtenerEtiquetaHoja(nombreHoja, tipo);
  const { matriz, matrizCruda, maxFila, maxColumna } = expandirHoja(hoja);

  const filaEncabezado = detectarFilaEncabezado(matriz, maxFila, maxColumna);
  if (filaEncabezado === null) {
    throw new ErrorIngesta(
      "HOJA_INVALIDA",
      `La hoja ${nombreHoja} no tiene fila de encabezado valida.`,
      { hoja: nombreHoja }
    );
  }

  const filaEncabezadoValores = matriz[filaEncabezado] ?? [];
  const mapaColumnas = new Map<CampoRegistro, number>();
  const advertencias: AdvertenciaParser[] = [];

  for (let columna = 1; columna <= maxColumna; columna += 1) {
    const valor = filaEncabezadoValores[columna] ?? null;
    const normalizado = normalizarEncabezado(valor);
    if (!normalizado) continue;

    const campo = ENCABEZADOS_CONOCIDOS[normalizado];
    if (campo) {
      if (!mapaColumnas.has(campo)) mapaColumnas.set(campo, columna);
    } else {
      advertencias.push({
        codigo: "COLUMNA_DESCONOCIDA",
        hoja: nombreHoja,
        fila: filaEncabezado,
        mensaje: `Encabezado desconocido en columna ${indiceAColumna(columna)}: ${String(valor)}`
      });
    }
  }

  const camposFaltantes: string[] = [];
  if (!mapaColumnas.has("codigoSucursal")) camposFaltantes.push("codigoSucursal");
  if (!mapaColumnas.has("codigoProyecto")) camposFaltantes.push("codigoProyecto");

  if (camposFaltantes.length > 0) {
    throw new ErrorIngesta(
      "HOJA_INVALIDA",
      `La hoja ${nombreHoja} no tiene los campos minimos requeridos.`,
      { hoja: nombreHoja, camposFaltantes }
    );
  }

  const columnasMapeadas = new Set(mapaColumnas.values());
  const columnasAnotacion: number[] = [];
  for (let columna = 1; columna <= maxColumna; columna += 1) {
    if (!columnasMapeadas.has(columna)) columnasAnotacion.push(columna);
  }

  const entradasMapeadas = [...mapaColumnas.entries()];
  const registros: RegistroParseado[] = [];
  const notas: NotaParseada[] = [];
  const filas: FilaExcelParseada[] = [];
  const secciones = new Set<string>();
  let seccionVigente: string | null = null;

  for (let fila = filaEncabezado + 1; fila <= maxFila; fila += 1) {
    const filaValores = matriz[fila] ?? [];
    const filaCruda = matrizCruda[fila] ?? [];
    const valoresCrudos: Record<string, string | number | null> = {};

    for (let columna = 1; columna <= maxColumna; columna += 1) {
      const valor = filaCruda[columna] ?? null;
      if (valor !== null) valoresCrudos[indiceAColumna(columna)] = valor;
    }

    const valoresMapeados = entradasMapeadas.map(([, columna]) => filaValores[columna] ?? null);
    const noVacios = valoresMapeados.filter(
      (valor): valor is string | number => valor !== null
    );
    const anotaciones = columnasAnotacion
      .map((columna) => filaValores[columna] ?? null)
      .filter((valor): valor is string | number => valor !== null);

    const valorCampo = (campo: CampoRegistro): ValorCelda => {
      const columna = mapaColumnas.get(campo);
      if (columna === undefined) return null;
      return filaValores[columna] ?? null;
    };

    if (noVacios.length === 0 && anotaciones.length === 0) {
      filas.push({ filaExcel: fila, tipo: "VACIA", seccion: seccionVigente, valores: valoresCrudos });
      continue;
    }

    const todosValores = [...noVacios, ...anotaciones];
    if (
      todosValores.length > 0 &&
      todosValores.every((valor) => ENCABEZADOS_REPETIDOS.has(normalizarEncabezado(valor)))
    ) {
      filas.push({
        filaExcel: fila,
        tipo: "ENCABEZADO_REPETIDO",
        seccion: seccionVigente,
        valores: valoresCrudos
      });
      continue;
    }

    const nuevaSeccion = detectarSeccion(valoresMapeados);
    if (nuevaSeccion !== null) {
      seccionVigente = nuevaSeccion;
      secciones.add(nuevaSeccion);
      filas.push({ filaExcel: fila, tipo: "SECCION", seccion: nuevaSeccion, valores: valoresCrudos });
      continue;
    }

    const esDato = CAMPOS_CODIGO.some((campo) => esCodigoNumerico(valorCampo(campo)));

    if (!esDato) {
      const texto = todosValores
        .map((valor) => aTexto(valor))
        .filter((valor): valor is string => valor !== null)
        .join(" ");
      if (texto.length > 0) {
        notas.push({ filaExcel: fila, seccion: seccionVigente, texto });
        advertencias.push({
          codigo: "NOTA_SUELTA",
          hoja: nombreHoja,
          fila,
          mensaje: "Fila de nota sin codigo de registro."
        });
      }
      filas.push({
        filaExcel: fila,
        tipo: texto.length > 0 ? "NOTA" : "VACIA",
        seccion: seccionVigente,
        valores: valoresCrudos
      });
      continue;
    }

    const porcentaje = parsearPorcentaje(valorCampo("porcentajeEstructura"));
    if (porcentaje.fueraDeRango) {
      advertencias.push({
        codigo: "PORCENTAJE_FUERA_DE_RANGO",
        hoja: nombreHoja,
        fila,
        mensaje: "Porcentaje fuera de rango; se limito entre 0 y 1."
      });
    }

    const notaFilaTexto =
      anotaciones
        .map((valor) => aTexto(valor))
        .filter((valor): valor is string => valor !== null)
        .join(" ") || null;

    const registro: RegistroParseado = {
      filaExcel: fila,
      seccion: seccionVigente,
      codigoSucursal: normalizarCodigo(valorCampo("codigoSucursal")),
      sucursal: aTexto(valorCampo("sucursal")),
      codigoProyecto: normalizarCodigo(valorCampo("codigoProyecto")),
      proyecto: aTexto(valorCampo("proyecto")),
      codigoArea: normalizarCodigo(valorCampo("codigoArea")),
      areaNegocio: aTexto(valorCampo("areaNegocio")),
      porcentajeEstructura: porcentaje.valor,
      codigoCentroCostos: normalizarCodigo(valorCampo("codigoCentroCostos")),
      nombreCentroCostos: aTexto(valorCampo("nombreCentroCostos")),
      regional: aTexto(valorCampo("regional")),
      zonal: aTexto(valorCampo("zonal")),
      asegurador: aTexto(valorCampo("asegurador")),
      observaciones: aTexto(valorCampo("observaciones")),
      notaFila: notaFilaTexto,
      textoBusqueda: ""
    };

    const partesBusqueda = [
      registro.seccion,
      ...CAMPOS_TEXTO.map((campo) => {
        const valor = registro[campo as keyof RegistroParseado];
        return typeof valor === "string" ? valor : null;
      }),
      registro.notaFila
    ];

    registro.textoBusqueda = partesBusqueda
      .map((parte) => normalizarTextoBusqueda(parte))
      .filter((parte) => parte.length > 0)
      .join(" ");

    registros.push(registro);
    filas.push({
      filaExcel: fila,
      tipo: "DATO",
      seccion: seccionVigente,
      valores: valoresCrudos
    });
  }

  return {
    nombreHoja,
    etiqueta,
    tipo,
    ordenExcel,
    estado: "importada",
    motivoOmision: null,
    filaEncabezado,
    registros,
    notas,
    filas,
    totalSecciones: secciones.size,
    advertencias
  };
}
