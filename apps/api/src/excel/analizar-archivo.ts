import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { basename } from "node:path";
import JSZip from "jszip";
import { Workbook } from "exceljs-community";
import { extraerVersion } from "@estructura/shared";
import { analizarHoja } from "./analizar-hoja.js";
import { ErrorIngesta } from "./errores.js";
import type { ArchivoAnalizado, HojaAnalizada } from "./tipos.js";

export interface OpcionesAnalizarArchivo {
  nombreArchivo?: string;
  maxArchivoMb?: number;
}

function hojaOmitida(
  nombreHoja: string,
  ordenExcel: number,
  motivoOmision: "OCULTA" | "NO_EF"
): HojaAnalizada {
  return {
    nombreHoja,
    etiqueta: null,
    tipo: null,
    ordenExcel,
    estado: "omitida",
    motivoOmision,
    filaEncabezado: null,
    registros: [],
    notas: [],
    filas: [],
    totalSecciones: 0,
    advertencias: []
  };
}

export async function analizarArchivoExcel(
  rutaArchivo: string,
  opciones: OpcionesAnalizarArchivo = {}
): Promise<ArchivoAnalizado> {
  const nombreArchivo = opciones.nombreArchivo ?? basename(rutaArchivo);
  const maxArchivoMb = opciones.maxArchivoMb ?? 10;

  if (!nombreArchivo.toLowerCase().endsWith(".xlsx")) {
    throw new ErrorIngesta(
      "EXTENSION_NO_PERMITIDA",
      `Solo se permiten archivos .xlsx: ${nombreArchivo}`,
      { nombreArchivo }
    );
  }

  let infoArchivo;
  try {
    infoArchivo = await stat(rutaArchivo);
  } catch {
    throw new ErrorIngesta("ARCHIVO_INVALIDO", `No se pudo leer el archivo: ${nombreArchivo}`, {
      nombreArchivo
    });
  }

  if (infoArchivo.size > maxArchivoMb * 1024 * 1024) {
    throw new ErrorIngesta(
      "ARCHIVO_MUY_GRANDE",
      `El archivo supera el limite de ${maxArchivoMb} MB.`,
      { nombreArchivo, bytes: infoArchivo.size, maxBytes: maxArchivoMb * 1024 * 1024 }
    );
  }

  const version = extraerVersion(nombreArchivo);
  if (!version) {
    throw new ErrorIngesta(
      "VERSION_NO_DETECTADA",
      `El nombre no contiene una version V###### valida: ${nombreArchivo}`,
      { nombreArchivo }
    );
  }

  const buffer = await readFile(rutaArchivo);
  const hash = createHash("sha256").update(buffer).digest("hex");

  let zip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw new ErrorIngesta("ARCHIVO_INVALIDO", `El archivo no es un ZIP valido: ${nombreArchivo}`, {
      nombreArchivo
    });
  }

  if (!zip.file("xl/workbook.xml")) {
    throw new ErrorIngesta(
      "ARCHIVO_INVALIDO",
      `El archivo no contiene xl/workbook.xml: ${nombreArchivo}`,
      { nombreArchivo }
    );
  }

  const libro = new Workbook();
  try {
    const contenido = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength
    ) as ArrayBuffer;
    await libro.xlsx.load(contenido);
  } catch {
    throw new ErrorIngesta(
      "ARCHIVO_INVALIDO",
      `No se pudo leer el libro Excel: ${nombreArchivo}`,
      { nombreArchivo }
    );
  }

  const hojas: HojaAnalizada[] = [];
  let ordenExcel = 0;

  for (const hoja of libro.worksheets) {
    ordenExcel += 1;
    const nombreHoja = hoja.name.trim();

    if (/^Hoja\d+$/i.test(nombreHoja)) {
      const motivo = hoja.state === "hidden" || hoja.state === "veryHidden" ? "OCULTA" : "NO_EF";
      hojas.push(hojaOmitida(nombreHoja, ordenExcel, motivo));
      continue;
    }

    hojas.push(analizarHoja(hoja, nombreHoja, ordenExcel));
  }

  const hojasImportadas = hojas.filter((hoja) => hoja.estado === "importada");
  if (hojasImportadas.length === 0) {
    throw new ErrorIngesta(
      "SIN_HOJAS_VALIDAS",
      `El libro no tiene hojas EF - * visibles e importables: ${nombreArchivo}`,
      { nombreArchivo }
    );
  }

  const totalRegistros = hojasImportadas.reduce(
    (total, hoja) => total + hoja.registros.length,
    0
  );
  const advertencias = hojas.flatMap((hoja) => hoja.advertencias);

  return {
    nombreArchivo,
    rutaArchivo,
    bytes: infoArchivo.size,
    hash,
    version: version.version,
    versionNum: version.versionNum,
    hojas,
    totalRegistros,
    hojasImportadas: hojasImportadas.length,
    hojasOmitidas: hojas.length - hojasImportadas.length,
    advertencias
  };
}
