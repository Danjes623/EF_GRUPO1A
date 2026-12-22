import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { extraerVersion } from "@estructura/shared";
import { analizarArchivoExcel } from "../../excel/index.js";
import { ErrorIngesta } from "../../excel/errores.js";
import { confirmarCarga, type UsuarioCarga } from "./confirmarCarga.js";
import { obtenerCargaVigente, obtenerEmpresa } from "./consultas.js";
import { ErrorCarga } from "./errores.js";

export const USUARIO_SISTEMA: UsuarioCarga = {
  cedula: "SISTEMA",
  nombre: "Sistema (carga inicial)",
  correo: "sistema@grupo1a.local"
};

export type EstadoImportacionVersion =
  | "IMPORTADA"
  | "REEMPLAZADA"
  | "OMITIDA"
  | "ERROR";

export interface ResultadoImportacionVersion {
  archivo: string;
  version: string | null;
  estado: EstadoImportacionVersion;
  idCarga: string | null;
  hojasImportadas: number;
  hojasOmitidas: number;
  totalRegistros: number;
  advertencias: number;
  mensaje: string;
}

export interface OpcionesImportarHistoricos {
  carpeta: string;
  empresaSlug?: string;
  reemplazar?: boolean;
  archivosDir?: string;
  alProcesar?: (resultado: ResultadoImportacionVersion) => void;
}

export interface ResultadoImportarHistoricos {
  resultados: ResultadoImportacionVersion[];
  totalImportadas: number;
  totalReemplazadas: number;
  totalOmitidas: number;
  totalErrores: number;
  totalRegistros: number;
}

function leerDetalleCarga(
  db: DatabaseSync,
  idCarga: string
): { totalRegistros: number; hojasImportadas: number; hojasOmitidas: number } {
  const fila = db
    .prepare(
      `SELECT total_registros, total_hojas_importadas, total_hojas_omitidas
       FROM cargas WHERE id_carga = ?`
    )
    .get(idCarga) as unknown as
    | {
        total_registros: number;
        total_hojas_importadas: number;
        total_hojas_omitidas: number;
      }
    | undefined;

  return {
    totalRegistros: Number(fila?.total_registros ?? 0),
    hojasImportadas: Number(fila?.total_hojas_importadas ?? 0),
    hojasOmitidas: Number(fila?.total_hojas_omitidas ?? 0)
  };
}

export async function importarHistoricos(
  db: DatabaseSync,
  opciones: OpcionesImportarHistoricos
): Promise<ResultadoImportarHistoricos> {
  const empresaSlug = opciones.empresaSlug ?? "viva1a";
  const empresa = obtenerEmpresa(db, empresaSlug);
  if (!empresa) {
    throw new ErrorCarga(
      "EMPRESA_NO_ENCONTRADA",
      `No existe la empresa ${empresaSlug}.`,
      { empresaSlug }
    );
  }

  let entradas;
  try {
    entradas = await readdir(opciones.carpeta, { withFileTypes: true });
  } catch {
    throw new Error(`No se pudo leer la carpeta: ${opciones.carpeta}`);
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
    throw new Error(`No hay archivos .xlsx en: ${opciones.carpeta}`);
  }

  const resultados: ResultadoImportacionVersion[] = [];
  let totalImportadas = 0;
  let totalReemplazadas = 0;
  let totalOmitidas = 0;
  let totalErrores = 0;
  let totalRegistros = 0;

  for (const archivo of archivos) {
    const ruta = join(opciones.carpeta, archivo);
    const versionNombre = extraerVersion(archivo)?.version ?? null;
    let resultado: ResultadoImportacionVersion;

    try {
      const info = await stat(ruta);
      if (!info.isFile()) continue;

      const analisis = await analizarArchivoExcel(ruta);
      const vigente = obtenerCargaVigente(db, empresa.id, analisis.version);

      if (vigente && !opciones.reemplazar) {
        const detalle = leerDetalleCarga(db, vigente.idCarga);
        resultado = {
          archivo,
          version: analisis.version,
          estado: "OMITIDA",
          idCarga: vigente.idCarga,
          hojasImportadas: detalle.hojasImportadas,
          hojasOmitidas: detalle.hojasOmitidas,
          totalRegistros: detalle.totalRegistros,
          advertencias: 0,
          mensaje: `OMITIDA: ${analisis.version} ya existe (${vigente.idCarga})`
        };
        totalOmitidas += 1;
      } else {
        const carga = confirmarCarga(db, analisis, {
          empresaSlug,
          origen: "inicial",
          usuario: USUARIO_SISTEMA,
          reemplazar: opciones.reemplazar,
          archivosDir: opciones.archivosDir
        });
        resultado = {
          archivo,
          version: carga.version,
          estado: carga.reemplazo ? "REEMPLAZADA" : "IMPORTADA",
          idCarga: carga.idCarga,
          hojasImportadas: carga.totalHojasImportadas,
          hojasOmitidas: carga.totalHojasOmitidas,
          totalRegistros: carga.totalRegistros,
          advertencias: analisis.advertencias.length,
          mensaje: carga.reemplazo
            ? `${carga.version} reemplaza a ${carga.idCargaReemplazada ?? "carga anterior"}`
            : `${carga.version} importada`
        };
        totalRegistros += carga.totalRegistros;
        if (carga.reemplazo) totalReemplazadas += 1;
        else totalImportadas += 1;
      }
    } catch (error) {
      totalErrores += 1;
      let mensaje: string;
      if (error instanceof ErrorIngesta || error instanceof ErrorCarga) {
        mensaje = `${error.codigo} - ${error.message}`;
      } else {
        mensaje = error instanceof Error ? error.message : String(error);
      }
      resultado = {
        archivo,
        version: versionNombre,
        estado: "ERROR",
        idCarga: null,
        hojasImportadas: 0,
        hojasOmitidas: 0,
        totalRegistros: 0,
        advertencias: 0,
        mensaje
      };
    }

    resultados.push(resultado);
    opciones.alProcesar?.(resultado);
  }

  return {
    resultados,
    totalImportadas,
    totalReemplazadas,
    totalOmitidas,
    totalErrores,
    totalRegistros
  };
}
