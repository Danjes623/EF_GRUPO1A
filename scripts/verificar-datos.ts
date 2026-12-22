import { existsSync } from "node:fs";
import { env } from "../apps/api/src/config/env.js";
import { crearConexion } from "../apps/api/src/db/conexion.js";
import { aplicarMigraciones } from "../apps/api/src/db/migraciones.js";
import { obtenerEmpresa } from "../apps/api/src/dominio/cargas/consultas.js";

interface ConteosHistoricos {
  version: string;
  regionales: number;
  procesoEspeciales: number;
  proyectosMarcha: number;
  cuentasMedicas: number;
  total: number;
}

const CONTEOS_ESPERADOS: ConteosHistoricos[] = [
  { version: "V632025", regionales: 134, procesoEspeciales: 41, proyectosMarcha: 3, cuentasMedicas: 318, total: 496 },
  { version: "V642025", regionales: 134, procesoEspeciales: 53, proyectosMarcha: 3, cuentasMedicas: 318, total: 508 },
  { version: "V662025", regionales: 133, procesoEspeciales: 50, proyectosMarcha: 4, cuentasMedicas: 318, total: 505 },
  { version: "V672025", regionales: 133, procesoEspeciales: 55, proyectosMarcha: 3, cuentasMedicas: 318, total: 509 },
  { version: "V682025", regionales: 133, procesoEspeciales: 55, proyectosMarcha: 3, cuentasMedicas: 318, total: 509 },
  { version: "V692025", regionales: 128, procesoEspeciales: 55, proyectosMarcha: 3, cuentasMedicas: 318, total: 504 },
  { version: "V702025", regionales: 129, procesoEspeciales: 55, proyectosMarcha: 3, cuentasMedicas: 318, total: 505 },
  { version: "V712025", regionales: 129, procesoEspeciales: 56, proyectosMarcha: 3, cuentasMedicas: 318, total: 506 },
  { version: "V722025", regionales: 130, procesoEspeciales: 56, proyectosMarcha: 3, cuentasMedicas: 318, total: 507 },
  { version: "V732025", regionales: 130, procesoEspeciales: 63, proyectosMarcha: 2, cuentasMedicas: 318, total: 513 },
  { version: "V742025", regionales: 130, procesoEspeciales: 63, proyectosMarcha: 2, cuentasMedicas: 318, total: 513 },
  { version: "V752025", regionales: 130, procesoEspeciales: 69, proyectosMarcha: 2, cuentasMedicas: 318, total: 519 },
  { version: "V782026", regionales: 131, procesoEspeciales: 86, proyectosMarcha: 2, cuentasMedicas: 331, total: 550 },
  { version: "V802026", regionales: 132, procesoEspeciales: 133, proyectosMarcha: 2, cuentasMedicas: 383, total: 650 },
  { version: "V832026", regionales: 134, procesoEspeciales: 136, proyectosMarcha: 8, cuentasMedicas: 389, total: 667 },
  { version: "V842026", regionales: 134, procesoEspeciales: 137, proyectosMarcha: 8, cuentasMedicas: 389, total: 668 },
  { version: "V852026", regionales: 134, procesoEspeciales: 137, proyectosMarcha: 8, cuentasMedicas: 389, total: 668 },
  { version: "V862026", regionales: 139, procesoEspeciales: 137, proyectosMarcha: 3, cuentasMedicas: 389, total: 668 },
  { version: "V872026", regionales: 139, procesoEspeciales: 138, proyectosMarcha: 3, cuentasMedicas: 389, total: 669 }
];

const CATALOGO_ESPERADO = [
  { slug: "regionales", nombreHoja: "EF - REGIONALES" },
  { slug: "proceso-especiales", nombreHoja: "EF - PROCESO ESPECIALES" },
  { slug: "proyectos-marcha", nombreHoja: "EF - PROYECTOS MARCHA" },
  { slug: "cuentas-medicas", nombreHoja: "EF - CUENTAS MEDICAS" }
];

function main(): void {
  if (!existsSync(env.dbPath)) {
    console.error(`ERROR: no existe la base de datos ${env.dbPath}`);
    process.exitCode = 1;
    return;
  }

  const db = crearConexion();
  aplicarMigraciones(db);

  const fallos: string[] = [];
  const ok = (mensaje: string): void => {
    console.log(`OK: ${mensaje}`);
  };
  const fallar = (mensaje: string): void => {
    fallos.push(mensaje);
    console.error(`ERROR: ${mensaje}`);
  };

  try {
    const empresa = obtenerEmpresa(db, "viva1a");
    if (!empresa) {
      fallar("No existe la empresa viva1a.");
      process.exitCode = 1;
      return;
    }

    const duplicadas = db
      .prepare(
        `SELECT empresa_id, version, COUNT(*) AS total
         FROM cargas
         WHERE estado = 'vigente'
         GROUP BY empresa_id, version
         HAVING total > 1`
      )
      .all();
    if (duplicadas.length > 0) {
      fallar(`Hay ${duplicadas.length} combinaciones empresa/version con mas de una carga vigente.`);
    } else {
      ok("Cada empresa y version tiene una sola carga vigente.");
    }

    const cargasVigentes = db
      .prepare(
        `SELECT id_carga, version, version_num, total_registros
         FROM cargas
         WHERE empresa_id = ? AND estado = 'vigente'
         ORDER BY version_num`
      )
      .all(empresa.id) as unknown as Array<{
      id_carga: string;
      version: string;
      version_num: number;
      total_registros: number;
    }>;

    const versionesEsperadas = CONTEOS_ESPERADOS.map((item) => item.version);
    const versionesActuales = cargasVigentes.map((item) => String(item.version));
    if (
      versionesActuales.length !== versionesEsperadas.length ||
      versionesEsperadas.some((version, indice) => versionesActuales[indice] !== version)
    ) {
      fallar(
        `Versiones vigentes incorrectas. Esperadas: ${versionesEsperadas.join(", ")}. Actuales: ${versionesActuales.join(", ")}.`
      );
    } else {
      ok(`19 versiones vigentes de viva1a: ${versionesActuales[0]} a ${versionesActuales[versionesActuales.length - 1]}.`);
    }

    for (const carga of cargasVigentes) {
      const id = String(carga.id_carga);
      if (!/^C-\d{6}$/.test(id)) {
        fallar(`ID de carga invalido: ${id}`);
      }
      if (Number(carga.version_num) !== Number(String(carga.version).slice(1))) {
        fallar(`version_num inconsistente para ${carga.version}: ${carga.version_num}`);
      }
    }
    if (cargasVigentes.length > 0) {
      ok(`IDs de carga: ${cargasVigentes.map((item) => item.id_carga).join(", ")}`);
    }

    const catalogo = db
      .prepare(
        `SELECT slug, nombre_hoja, etiqueta, orden
         FROM tipos_hoja
         WHERE empresa_id = ? AND activo = 1
         ORDER BY orden`
      )
      .all(empresa.id) as unknown as Array<{
      slug: string;
      nombre_hoja: string;
      etiqueta: string;
      orden: number;
    }>;

    const catalogoValido =
      catalogo.length === CATALOGO_ESPERADO.length &&
      CATALOGO_ESPERADO.every(
        (esperado, indice) =>
          catalogo[indice]?.slug === esperado.slug &&
          catalogo[indice]?.nombre_hoja === esperado.nombreHoja
      );

    if (!catalogoValido) {
      fallar(
        `Catalogo activo de viva1a incorrecto. Actual: ${catalogo
          .map((item) => `${item.slug}:${item.nombre_hoja}`)
          .join(", ")}`
      );
    } else {
      ok("Catalogo activo de viva1a tiene las 4 hojas canonicas.");
    }

    for (const esperado of CONTEOS_ESPERADOS) {
      const carga = cargasVigentes.find((item) => String(item.version) === esperado.version);
      if (!carga) continue;

      const filas = db
        .prepare(
          `SELECT th.slug, hc.total_filas, hc.estado,
                  (SELECT COUNT(*) FROM estructura_registros r
                   WHERE r.id_carga = hc.id_carga AND r.tipo_hoja_id = hc.tipo_hoja_id) AS registros_reales
           FROM hojas_carga hc
           JOIN tipos_hoja th ON th.id = hc.tipo_hoja_id
           WHERE hc.id_carga = ?
           ORDER BY th.slug`
        )
        .all(carga.id_carga) as unknown as Array<{
        slug: string;
        total_filas: number;
        estado: string;
        registros_reales: number;
      }>;

      const porSlug = new Map(filas.map((fila) => [String(fila.slug), fila]));
      const esperadosSlug: Array<[string, number]> = [
        ["regionales", esperado.regionales],
        ["proceso-especiales", esperado.procesoEspeciales],
        ["proyectos-marcha", esperado.proyectosMarcha],
        ["cuentas-medicas", esperado.cuentasMedicas]
      ];

      let suma = 0;
      for (const [slug, cantidad] of esperadosSlug) {
        const fila = porSlug.get(slug);
        if (!fila) {
          fallar(`${esperado.version}: falta la hoja ${slug}.`);
          continue;
        }
        suma += Number(fila.total_filas);
        if (Number(fila.total_filas) !== cantidad) {
          fallar(
            `${esperado.version}/${slug}: total_filas=${fila.total_filas}, esperado=${cantidad}.`
          );
        }
        if (Number(fila.registros_reales) !== cantidad) {
          fallar(
            `${esperado.version}/${slug}: registros=${fila.registros_reales}, esperado=${cantidad}.`
          );
        }
      }

      if (suma !== esperado.total || Number(carga.total_registros) !== esperado.total) {
        fallar(
          `${esperado.version}: total registros=${carga.total_registros}, suma hojas=${suma}, esperado=${esperado.total}.`
        );
      }
    }
    if (fallos.length === 0) {
      ok("Totales por version y hoja coinciden con docs/04-ingesta-excel.md.");
    }

    const hojasSinFilas = db
      .prepare(
        `SELECT hc.nombre_hoja, c.version
         FROM hojas_carga hc
         JOIN cargas c ON c.id_carga = hc.id_carga
         LEFT JOIN filas_excel fe
           ON fe.id_carga = hc.id_carga AND fe.tipo_hoja_id = hc.tipo_hoja_id
         WHERE hc.estado = 'importada' AND fe.id IS NULL
         GROUP BY hc.id_carga, hc.tipo_hoja_id`
      )
      .all();
    if (hojasSinFilas.length > 0) {
      fallar(`Hay ${hojasSinFilas.length} hojas importadas sin filas_excel preservadas.`);
    } else {
      ok("Todas las hojas importadas tienen filas_excel preservadas.");
    }

    const huerfanos = [
      {
        nombre: "estructura_registros",
        sql: `SELECT COUNT(*) AS total FROM estructura_registros r
              LEFT JOIN cargas c ON c.id_carga = r.id_carga
              LEFT JOIN empresas e ON e.id = r.empresa_id
              LEFT JOIN tipos_hoja th ON th.id = r.tipo_hoja_id
              WHERE c.id_carga IS NULL OR e.id IS NULL OR th.id IS NULL`
      },
      {
        nombre: "hojas_carga",
        sql: `SELECT COUNT(*) AS total FROM hojas_carga hc
              LEFT JOIN cargas c ON c.id_carga = hc.id_carga
              LEFT JOIN tipos_hoja th ON th.id = hc.tipo_hoja_id
              WHERE c.id_carga IS NULL OR (hc.tipo_hoja_id IS NOT NULL AND th.id IS NULL)`
      },
      {
        nombre: "notas_hoja",
        sql: `SELECT COUNT(*) AS total FROM notas_hoja n
              LEFT JOIN cargas c ON c.id_carga = n.id_carga
              LEFT JOIN tipos_hoja th ON th.id = n.tipo_hoja_id
              WHERE c.id_carga IS NULL OR (n.tipo_hoja_id IS NOT NULL AND th.id IS NULL)`
      },
      {
        nombre: "filas_excel",
        sql: `SELECT COUNT(*) AS total FROM filas_excel fe
              LEFT JOIN cargas c ON c.id_carga = fe.id_carga
              LEFT JOIN tipos_hoja th ON th.id = fe.tipo_hoja_id
              WHERE c.id_carga IS NULL OR th.id IS NULL`
      },
      {
        nombre: "tipos_hoja",
        sql: `SELECT COUNT(*) AS total FROM tipos_hoja th
              LEFT JOIN empresas e ON e.id = th.empresa_id
              WHERE e.id IS NULL`
      }
    ];

    for (const consulta of huerfanos) {
      const fila = db.prepare(consulta.sql).get() as unknown as { total: number } | undefined;
      const total = Number(fila?.total ?? 0);
      if (total > 0) {
        fallar(`${consulta.nombre}: ${total} registros huerfanos.`);
      }
    }
    if (fallos.length === 0) {
      ok("No hay registros huerfanos.");
    }
  } finally {
    db.close();
  }

  if (fallos.length > 0) {
    console.error(`\nVerificacion fallida: ${fallos.length} problemas.`);
    process.exitCode = 1;
  } else {
    console.log("\nVerificacion OK.");
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
