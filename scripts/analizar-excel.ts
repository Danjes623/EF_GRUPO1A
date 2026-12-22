import { readdir, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { extraerVersion } from "@estructura/shared";
import { env } from "../apps/api/src/config/env.js";
import { analizarArchivoExcel } from "../apps/api/src/excel/index.js";
import { ErrorIngesta } from "../apps/api/src/excel/errores.js";
import type { ArchivoAnalizado } from "../apps/api/src/excel/tipos.js";

interface Argumentos {
  carpeta: string;
}

function leerArgumentos(argumentos: string[]): Argumentos {
  let carpeta = env.carpetaExcelFuente;
  for (let i = 0; i < argumentos.length; i += 1) {
    const actual = argumentos[i];
    if (actual === "--carpeta") {
      const valor = argumentos[i + 1];
      if (!valor) throw new Error("Falta valor para --carpeta.");
      carpeta = resolve(process.cwd(), valor);
      i += 1;
    }
  }
  return { carpeta };
}

function imprimirArchivo(resultado: ArchivoAnalizado): void {
  console.log(
    `\n=== ${resultado.version} · ${resultado.nombreArchivo} ===`
  );
  console.log(
    `Hojas importadas: ${resultado.hojasImportadas} | Hojas omitidas: ${resultado.hojasOmitidas} | Registros: ${resultado.totalRegistros}`
  );

  for (const hoja of resultado.hojas) {
    if (hoja.estado === "omitida") {
      console.log(`  - ${hoja.nombreHoja}: omitida (${hoja.motivoOmision ?? "SIN_MOTIVO"})`);
      continue;
    }
    const etiqueta = hoja.etiqueta ? ` [${hoja.etiqueta}]` : "";
    console.log(
      `  - ${hoja.nombreHoja}${etiqueta} encabezado fila ${hoja.filaEncabezado}: ${hoja.registros.length} registros, ${hoja.filas.length} filas, ${hoja.totalSecciones} secciones, ${hoja.notas.length} notas`
    );
  }

  if (resultado.advertencias.length > 0) {
    console.log(`Advertencias (${resultado.advertencias.length}):`);
    for (const advertencia of resultado.advertencias) {
      const fila = advertencia.fila !== null ? ` fila ${advertencia.fila}` : "";
      console.log(
        `  - ${advertencia.codigo} ${advertencia.hoja}${fila}: ${advertencia.mensaje}`
      );
    }
  }
}

async function main(): Promise<void> {
  const { carpeta } = leerArgumentos(process.argv.slice(2));

  let entradas;
  try {
    entradas = await readdir(carpeta, { withFileTypes: true });
  } catch {
    throw new Error(`No se pudo leer la carpeta: ${carpeta}`);
  }

  const archivos = entradas
    .filter(
      (entrada) =>
        entrada.isFile() &&
        !entrada.name.startsWith("~$") &&
        entrada.name.toLowerCase().endsWith(".xlsx")
    )
    .map((entrada) => entrada.name)
    .sort((a, b) => {
      const versionA = extraerVersion(a)?.versionNum ?? Number.MAX_SAFE_INTEGER;
      const versionB = extraerVersion(b)?.versionNum ?? Number.MAX_SAFE_INTEGER;
      return versionA - versionB || a.localeCompare(b);
    });

  if (archivos.length === 0) {
    throw new Error(`No hay archivos .xlsx en: ${carpeta}`);
  }

  let totalRegistros = 0;
  let totalAdvertencias = 0;
  let errores = 0;
  let analizados = 0;

  for (const archivo of archivos) {
    const ruta = join(carpeta, archivo);
    try {
      const info = await stat(ruta);
      if (!info.isFile()) continue;
      const resultado = await analizarArchivoExcel(ruta);
      analizados += 1;
      totalRegistros += resultado.totalRegistros;
      totalAdvertencias += resultado.advertencias.length;
      imprimirArchivo(resultado);
    } catch (error) {
      errores += 1;
      if (error instanceof ErrorIngesta) {
        console.error(`\nERROR ${archivo}: ${error.codigo} - ${error.message}`);
      } else {
        console.error(`\nERROR ${archivo}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  console.log(
    `\nResumen: ${analizados}/${archivos.length} archivos analizados | ${totalRegistros} registros | ${totalAdvertencias} advertencias | ${errores} errores`
  );

  if (errores > 0 || analizados !== archivos.length) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
