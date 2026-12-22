import type { Worksheet } from "exceljs-community";
import { columnaAIndice } from "./mapeo.js";

export type ValorCelda = string | number | null;

export interface HojaExpandida {
  matriz: ValorCelda[][];
  matrizCruda: ValorCelda[][];
  maxFila: number;
  maxColumna: number;
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null;
}

export function simplificarValorCelda(valor: unknown): ValorCelda {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : null;
  if (typeof valor === "string") {
    return valor.trim().length === 0 ? null : valor;
  }
  if (typeof valor === "boolean") return valor ? "VERDADERO" : "FALSO";
  if (valor instanceof Date) return valor.toISOString();

  if (esObjeto(valor)) {
    if ("result" in valor) return simplificarValorCelda(valor.result);
    if (Array.isArray(valor.richText)) {
      const texto = valor.richText
        .map((parte) => (esObjeto(parte) && typeof parte.text === "string" ? parte.text : ""))
        .join("");
      return texto.trim().length === 0 ? null : texto;
    }
    if (typeof valor.text === "string") return simplificarValorCelda(valor.text);
    if ("error" in valor && typeof valor.error === "string") return `#${valor.error}`;
  }

  const texto = String(valor);
  return texto.trim().length === 0 ? null : texto;
}

function asignar(matriz: ValorCelda[][], fila: number, columna: number, valor: ValorCelda): void {
  const filaActual = matriz[fila];
  if (!filaActual) return;
  if (columna >= 1 && columna < filaActual.length) filaActual[columna] = valor;
}

export function expandirHoja(hoja: Worksheet): HojaExpandida {
  const maxFila = Math.max(1, hoja.rowCount);
  const maxColumna = Math.max(1, hoja.columnCount);
  const matriz: ValorCelda[][] = Array.from({ length: maxFila + 1 }, () =>
    Array.from({ length: maxColumna + 1 }, () => null)
  );
  const matrizCruda: ValorCelda[][] = Array.from({ length: maxFila + 1 }, () =>
    Array.from({ length: maxColumna + 1 }, () => null)
  );

  for (let fila = 1; fila <= maxFila; fila += 1) {
    const row = hoja.getRow(fila);
    for (let columna = 1; columna <= maxColumna; columna += 1) {
      const valor = simplificarValorCelda(row.getCell(columna).value);
      asignar(matriz, fila, columna, valor);
      asignar(matrizCruda, fila, columna, valor);
    }
  }

  const merges = hoja.model.merges ?? [];
  for (const rango of merges) {
    const coincidencia = /^\$?([A-Z]+)\$?(\d+):\$?([A-Z]+)\$?(\d+)$/i.exec(rango);
    if (!coincidencia) continue;

    const colInicio = columnaAIndice(coincidencia[1] ?? "");
    const filaInicio = Number(coincidencia[2]);
    const colFin = columnaAIndice(coincidencia[3] ?? "");
    const filaFin = Number(coincidencia[4]);

    const valor = matriz[filaInicio]?.[colInicio] ?? null;
    if (valor === null) continue;

    for (let fila = filaInicio; fila <= filaFin; fila += 1) {
      for (let columna = colInicio; columna <= colFin; columna += 1) {
        asignar(matriz, fila, columna, valor);
      }
    }
  }

  return { matriz, matrizCruda, maxFila, maxColumna };
}
