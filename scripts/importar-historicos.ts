import { resolve } from "node:path";
import { env } from "../apps/api/src/config/env.js";
import { crearConexion } from "../apps/api/src/db/conexion.js";
import { aplicarMigraciones } from "../apps/api/src/db/migraciones.js";
import {
  importarHistoricos,
  type ResultadoImportacionVersion
} from "../apps/api/src/dominio/cargas/importar-historicos.js";

interface Argumentos {
  carpeta: string;
  reemplazar: boolean;
  ver: boolean;
}

function leerArgumentos(argumentos: string[]): Argumentos {
  let carpeta = env.carpetaExcelFuente;
  let reemplazar = false;
  let ver = false;

  for (let i = 0; i < argumentos.length; i += 1) {
    const actual = argumentos[i];
    if (actual === "--carpeta") {
      const valor = argumentos[i + 1];
      if (!valor) throw new Error("Falta valor para --carpeta.");
      carpeta = resolve(process.cwd(), valor);
      i += 1;
    } else if (actual === "--reemplazar") {
      reemplazar = true;
    } else if (actual === "--ver") {
      ver = true;
    } else if (actual) {
      throw new Error(`Argumento no reconocido: ${actual}`);
    }
  }

  return { carpeta, reemplazar, ver };
}

function imprimirResultado(resultado: ResultadoImportacionVersion, ver: boolean): void {
  const etiqueta = resultado.version ?? resultado.archivo;
  if (resultado.estado === "ERROR") {
    console.error(`ERROR ${resultado.archivo}: ${resultado.mensaje}`);
    return;
  }

  console.log(
    `${resultado.estado.padEnd(11)} ${etiqueta.padEnd(8)} ${String(resultado.idCarga ?? "-").padEnd(9)} ${String(resultado.totalRegistros).padStart(5)} reg.  ${resultado.mensaje}`
  );

  if (ver && resultado.advertencias > 0) {
    console.log(`  advertencias: ${resultado.advertencias}`);
  }
}

async function main(): Promise<void> {
  const { carpeta, reemplazar, ver } = leerArgumentos(process.argv.slice(2));
  const db = crearConexion();
  aplicarMigraciones(db);

  try {
    const resultado = await importarHistoricos(db, {
      carpeta,
      empresaSlug: "viva1a",
      reemplazar,
      alProcesar: (item) => imprimirResultado(item, ver)
    });

    console.log(
      `\nResumen: ${resultado.totalImportadas} importadas, ${resultado.totalReemplazadas} reemplazadas, ${resultado.totalOmitidas} omitidas, ${resultado.totalErrores} errores, ${resultado.totalRegistros} registros nuevos`
    );

    if (resultado.totalErrores > 0) {
      process.exitCode = 1;
    }
  } finally {
    db.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
