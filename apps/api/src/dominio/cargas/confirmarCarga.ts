import { copyFileSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { normalizarTextoBusqueda } from "@estructura/shared";
import { env } from "../../config/env.js";
import { obtenerEtiquetaHoja } from "../../excel/mapeo.js";
import type { ArchivoAnalizado, HojaAnalizada, TipoHoja } from "../../excel/tipos.js";
import { obtenerCargaVigente, obtenerEmpresa } from "./consultas.js";
import { ErrorCarga } from "./errores.js";
import { fechaBogota, fechaUtcIso } from "./fechas.js";

export interface UsuarioCarga {
  cedula: string;
  nombre: string;
  correo: string;
}

export interface OpcionesConfirmarCarga {
  empresaSlug: string;
  origen: "web" | "inicial";
  usuario: UsuarioCarga;
  reemplazar?: boolean;
  archivosDir?: string;
  ahora?: Date;
}

export interface ResultadoConfirmarCarga {
  idCarga: string;
  empresaId: number;
  empresaSlug: string;
  version: string;
  versionNum: number;
  estado: "vigente";
  totalRegistros: number;
  totalHojasImportadas: number;
  totalHojasOmitidas: number;
  reemplazo: boolean;
  idCargaReemplazada: string | null;
  archivoRuta: string;
  fechaCarga: string;
  fechaCargaBogota: string;
}

const SLUG_POR_TIPO: Record<TipoHoja, string> = {
  REGIONALES: "regionales",
  PROCESO_ESPECIALES: "proceso-especiales",
  PROYECTOS_MARCHA: "proyectos-marcha",
  CUENTAS_MEDICAS: "cuentas-medicas",
  OTRA: ""
};

const ORDEN_POR_TIPO: Record<TipoHoja, number> = {
  REGIONALES: 1,
  PROCESO_ESPECIALES: 2,
  PROYECTOS_MARCHA: 3,
  CUENTAS_MEDICAS: 4,
  OTRA: 0
};

function esTipoCanonico(tipo: TipoHoja | null): boolean {
  return tipo !== null && tipo !== "OTRA";
}

function slugificar(texto: string): string {
  const slug = normalizarTextoBusqueda(texto)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug.length > 0 ? slug : "hoja";
}

function generarSlugUnico(
  db: DatabaseSync,
  empresaId: number,
  base: string,
  nombreHoja: string
): string {
  const existenteMismoNombre = db
    .prepare("SELECT slug FROM tipos_hoja WHERE empresa_id = ? AND nombre_hoja = ?")
    .get(empresaId, nombreHoja) as unknown as { slug: string } | undefined;
  if (existenteMismoNombre) return String(existenteMismoNombre.slug);

  let candidato = base;
  let sufijo = 2;
  while (true) {
    const ocupado = db
      .prepare("SELECT id FROM tipos_hoja WHERE empresa_id = ? AND slug = ?")
      .get(empresaId, candidato);
    if (!ocupado) return candidato;
    candidato = `${base}-${sufijo}`;
    sufijo += 1;
  }
}

function upsertTipoHoja(
  db: DatabaseSync,
  empresaId: number,
  hoja: HojaAnalizada,
  fechaCarga: string
): number {
  const existente = db
    .prepare("SELECT id FROM tipos_hoja WHERE empresa_id = ? AND nombre_hoja = ?")
    .get(empresaId, hoja.nombreHoja) as unknown as { id: number } | undefined;
  if (existente) return Number(existente.id);

  const tipo = hoja.tipo;
  const etiqueta = hoja.etiqueta ?? obtenerEtiquetaHoja(hoja.nombreHoja, tipo);
  const baseSlug = tipo && esTipoCanonico(tipo) ? SLUG_POR_TIPO[tipo] : slugificar(etiqueta);
  const slug = generarSlugUnico(db, empresaId, baseSlug, hoja.nombreHoja);

  const ordenFila = db
    .prepare("SELECT COALESCE(MAX(orden), 0) + 1 AS siguiente FROM tipos_hoja WHERE empresa_id = ?")
    .get(empresaId) as unknown as { siguiente: number };
  const activo = esTipoCanonico(tipo) ? 1 : 0;
  const orden =
    tipo && esTipoCanonico(tipo) ? ORDEN_POR_TIPO[tipo] : Number(ordenFila.siguiente);

  const resultado = db
    .prepare(
      `INSERT INTO tipos_hoja (empresa_id, nombre_hoja, etiqueta, slug, orden, activo, creado_en)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(empresaId, hoja.nombreHoja, etiqueta, slug, orden, activo, fechaCarga);

  return Number(resultado.lastInsertRowid);
}

function calcularSiguienteIdCarga(db: DatabaseSync): string {
  const fila = db
    .prepare(
      "SELECT id_carga FROM cargas ORDER BY CAST(SUBSTR(id_carga, 3) AS INTEGER) DESC LIMIT 1"
    )
    .get() as unknown as { id_carga: string } | undefined;
  const siguiente = fila ? Number(String(fila.id_carga).slice(2)) + 1 : 1;
  return `C-${String(siguiente).padStart(6, "0")}`;
}

function insertarEvento(
  db: DatabaseSync,
  datos: {
    fecha: string;
    evento: string;
    cedula: string | null;
    empresaId: number;
    idCarga: string;
    version: string;
    detalle: Record<string, unknown>;
  }
): void {
  db.prepare(
    `INSERT INTO eventos_auditoria
      (fecha, evento, cedula, empresa_id, id_carga, version, detalle_json)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    datos.fecha,
    datos.evento,
    datos.cedula,
    datos.empresaId,
    datos.idCarga,
    datos.version,
    JSON.stringify(datos.detalle)
  );
}

function resumenCarga(analisis: ArchivoAnalizado): string {
  return JSON.stringify({
    version: analisis.version,
    versionNum: analisis.versionNum,
    totalRegistros: analisis.totalRegistros,
    hojas: analisis.hojas.map((hoja) => ({
      nombreHoja: hoja.nombreHoja,
      estado: hoja.estado,
      motivoOmision: hoja.motivoOmision,
      filaEncabezado: hoja.filaEncabezado,
      registros: hoja.registros.length,
      filas: hoja.filas.length,
      secciones: hoja.totalSecciones,
      notas: hoja.notas.length,
      advertencias: hoja.advertencias.length
    })),
    advertencias: analisis.advertencias
  });
}

export function confirmarCarga(
  db: DatabaseSync,
  analisis: ArchivoAnalizado,
  opciones: OpcionesConfirmarCarga
): ResultadoConfirmarCarga {
  const empresa = obtenerEmpresa(db, opciones.empresaSlug);
  if (!empresa) {
    throw new ErrorCarga(
      "EMPRESA_NO_ENCONTRADA",
      `No existe la empresa ${opciones.empresaSlug}.`,
      { empresaSlug: opciones.empresaSlug }
    );
  }

  const ahora = opciones.ahora ?? new Date();
  const fechaCarga = fechaUtcIso(ahora);
  const fechaCargaBogota = fechaBogota(ahora);
  const archivosDir = opciones.archivosDir ?? env.archivosDir;
  const archivoRuta = `${analisis.hash}.xlsx`;
  const rutaArchivoDestino = join(archivosDir, archivoRuta);

  let archivoCreado = false;

  db.exec("BEGIN IMMEDIATE");
  try {
    const anterior = obtenerCargaVigente(db, empresa.id, analisis.version);

    if (anterior?.archivoHash === analisis.hash) {
      throw new ErrorCarga(
        "ARCHIVO_DUPLICADO",
        `El archivo ya esta vigente para ${empresa.nombre} en ${analisis.version}.`,
        { idCarga: anterior.idCarga, version: analisis.version }
      );
    }

    if (anterior && !opciones.reemplazar) {
      throw new ErrorCarga(
        "VERSION_EXISTENTE",
        `La version ${analisis.version} ya existe para ${empresa.nombre}.`,
        { idCarga: anterior.idCarga, version: analisis.version }
      );
    }

    const idCarga = calcularSiguienteIdCarga(db);
    const reemplazo = Boolean(anterior && opciones.reemplazar);

    if (reemplazo && anterior) {
      db.prepare(
        `UPDATE cargas
         SET estado = 'reemplazada',
             reemplazada_por = NULL,
             reemplazada_en = ?
         WHERE id_carga = ? AND estado = 'vigente'`
      ).run(fechaCarga, anterior.idCarga);
    }

    db.prepare(
      `INSERT INTO cargas (
        id_carga, empresa_id, version, version_num, fecha_carga, fecha_carga_bogota,
        archivo_nombre, archivo_hash, archivo_ruta, archivo_bytes,
        usuario_cedula, usuario_nombre, usuario_correo, origen, estado,
        reemplaza_a, reemplazada_por, reemplazada_en,
        total_registros, total_hojas_importadas, total_hojas_omitidas, resumen_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'vigente', ?, NULL, NULL, ?, ?, ?, ?)`
    ).run(
      idCarga,
      empresa.id,
      analisis.version,
      analisis.versionNum,
      fechaCarga,
      fechaCargaBogota,
      analisis.nombreArchivo,
      analisis.hash,
      archivoRuta,
      analisis.bytes,
      opciones.usuario.cedula,
      opciones.usuario.nombre,
      opciones.usuario.correo,
      opciones.origen,
      reemplazo && anterior ? anterior.idCarga : null,
      analisis.totalRegistros,
      analisis.hojasImportadas,
      analisis.hojasOmitidas,
      resumenCarga(analisis)
    );

    const tipoHojaIdPorNombre = new Map<string, number>();
    for (const hoja of analisis.hojas) {
      if (hoja.estado !== "importada") continue;
      const tipoHojaId = upsertTipoHoja(db, empresa.id, hoja, fechaCarga);
      tipoHojaIdPorNombre.set(hoja.nombreHoja, tipoHojaId);
    }

    const insertarHojaCarga = db.prepare(
      `INSERT INTO hojas_carga (
        id_carga, tipo_hoja_id, nombre_hoja, orden_excel, estado, motivo_omision,
        fila_encabezado, total_filas, total_secciones, total_notas, advertencias_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const hoja of analisis.hojas) {
      const tipoHojaId =
        hoja.estado === "importada" ? (tipoHojaIdPorNombre.get(hoja.nombreHoja) ?? null) : null;
      insertarHojaCarga.run(
        idCarga,
        tipoHojaId,
        hoja.nombreHoja,
        hoja.ordenExcel,
        hoja.estado,
        hoja.motivoOmision,
        hoja.filaEncabezado,
        hoja.registros.length,
        hoja.totalSecciones,
        hoja.notas.length,
        hoja.advertencias.length > 0 ? JSON.stringify(hoja.advertencias) : null
      );
    }

    const insertarRegistro = db.prepare(
      `INSERT INTO estructura_registros (
        id_carga, empresa_id, tipo_hoja_id, seccion,
        codigo_sucursal, sucursal, codigo_proyecto, proyecto, codigo_area, area_negocio,
        porcentaje_estructura, codigo_centro_costos, nombre_centro_costos,
        regional, zonal, asegurador, observaciones, nota_fila, fila_excel, texto_busqueda
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const insertarNota = db.prepare(
      `INSERT INTO notas_hoja (id_carga, tipo_hoja_id, seccion, fila_excel, texto)
       VALUES (?, ?, ?, ?, ?)`
    );

    const insertarFilaExcel = db.prepare(
      `INSERT INTO filas_excel (id_carga, tipo_hoja_id, fila_excel, tipo, seccion, valores_json)
       VALUES (?, ?, ?, ?, ?, ?)`
    );

    for (const hoja of analisis.hojas) {
      if (hoja.estado !== "importada") continue;
      const tipoHojaId = tipoHojaIdPorNombre.get(hoja.nombreHoja);
      if (tipoHojaId === undefined) {
        throw new Error(`No se pudo resolver el catalogo de la hoja ${hoja.nombreHoja}.`);
      }

      for (const registro of hoja.registros) {
        insertarRegistro.run(
          idCarga,
          empresa.id,
          tipoHojaId,
          registro.seccion,
          registro.codigoSucursal,
          registro.sucursal,
          registro.codigoProyecto,
          registro.proyecto,
          registro.codigoArea,
          registro.areaNegocio,
          registro.porcentajeEstructura,
          registro.codigoCentroCostos,
          registro.nombreCentroCostos,
          registro.regional,
          registro.zonal,
          registro.asegurador,
          registro.observaciones,
          registro.notaFila,
          registro.filaExcel,
          registro.textoBusqueda
        );
      }

      for (const nota of hoja.notas) {
        insertarNota.run(idCarga, tipoHojaId, nota.seccion, nota.filaExcel, nota.texto);
      }

      for (const fila of hoja.filas) {
        insertarFilaExcel.run(
          idCarga,
          tipoHojaId,
          fila.filaExcel,
          fila.tipo,
          fila.seccion,
          JSON.stringify(fila.valores)
        );
      }
    }

    const cedulaEvento = opciones.usuario.cedula === "SISTEMA" ? null : opciones.usuario.cedula;
    insertarEvento(db, {
      fecha: fechaCarga,
      evento: "CARGA_CONFIRMADA",
      cedula: cedulaEvento,
      empresaId: empresa.id,
      idCarga,
      version: analisis.version,
      detalle: {
        origen: opciones.origen,
        archivoHash: analisis.hash,
        totalRegistros: analisis.totalRegistros,
        hojasImportadas: analisis.hojasImportadas,
        hojasOmitidas: analisis.hojasOmitidas,
        reemplazaA: reemplazo && anterior ? anterior.idCarga : null
      }
    });

    if (reemplazo && anterior) {
      db.prepare(
        "UPDATE cargas SET reemplazada_por = ? WHERE id_carga = ?"
      ).run(idCarga, anterior.idCarga);

      insertarEvento(db, {
        fecha: fechaCarga,
        evento: "REEMPLAZO_CONFIRMADO",
        cedula: cedulaEvento,
        empresaId: empresa.id,
        idCarga,
        version: analisis.version,
        detalle: {
          idCargaAnterior: anterior.idCarga,
          idCargaNueva: idCarga
        }
      });
    }

    mkdirSync(archivosDir, { recursive: true });
    if (!existsSync(rutaArchivoDestino)) {
      archivoCreado = true;
      copyFileSync(analisis.rutaArchivo, rutaArchivoDestino);
    }

    db.exec("COMMIT");

    return {
      idCarga,
      empresaId: empresa.id,
      empresaSlug: empresa.slug,
      version: analisis.version,
      versionNum: analisis.versionNum,
      estado: "vigente",
      totalRegistros: analisis.totalRegistros,
      totalHojasImportadas: analisis.hojasImportadas,
      totalHojasOmitidas: analisis.hojasOmitidas,
      reemplazo,
      idCargaReemplazada: reemplazo && anterior ? anterior.idCarga : null,
      archivoRuta,
      fechaCarga,
      fechaCargaBogota
    };
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // La transaccion ya pudo haber sido cerrada por SQLite.
    }
    if (archivoCreado) {
      rmSync(rutaArchivoDestino, { force: true });
    }
    throw error;
  }
}
