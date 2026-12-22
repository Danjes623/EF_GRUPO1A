import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { RAIZ_REPO } from "../../src/config/env.js";
import { analizarArchivoExcel } from "../../src/excel/index.js";
import type { ArchivoAnalizado, HojaAnalizada } from "../../src/excel/tipos.js";

const CARPETA = resolve(RAIZ_REPO, "ESTRUCTURA FINANCIERA");

const CONTEOS_ESPERADOS: Array<{
  version: string;
  regionales: number;
  proceso: number;
  proyectos: number;
  cuentas: number;
  total: number;
}> = [
  { version: "V632025", regionales: 134, proceso: 41, proyectos: 3, cuentas: 318, total: 496 },
  { version: "V642025", regionales: 134, proceso: 53, proyectos: 3, cuentas: 318, total: 508 },
  { version: "V662025", regionales: 133, proceso: 50, proyectos: 4, cuentas: 318, total: 505 },
  { version: "V672025", regionales: 133, proceso: 55, proyectos: 3, cuentas: 318, total: 509 },
  { version: "V682025", regionales: 133, proceso: 55, proyectos: 3, cuentas: 318, total: 509 },
  { version: "V692025", regionales: 128, proceso: 55, proyectos: 3, cuentas: 318, total: 504 },
  { version: "V702025", regionales: 129, proceso: 55, proyectos: 3, cuentas: 318, total: 505 },
  { version: "V712025", regionales: 129, proceso: 56, proyectos: 3, cuentas: 318, total: 506 },
  { version: "V722025", regionales: 130, proceso: 56, proyectos: 3, cuentas: 318, total: 507 },
  { version: "V732025", regionales: 130, proceso: 63, proyectos: 2, cuentas: 318, total: 513 },
  { version: "V742025", regionales: 130, proceso: 63, proyectos: 2, cuentas: 318, total: 513 },
  { version: "V752025", regionales: 130, proceso: 69, proyectos: 2, cuentas: 318, total: 519 },
  { version: "V782026", regionales: 131, proceso: 86, proyectos: 2, cuentas: 331, total: 550 },
  { version: "V802026", regionales: 132, proceso: 133, proyectos: 2, cuentas: 383, total: 650 },
  { version: "V832026", regionales: 134, proceso: 136, proyectos: 8, cuentas: 389, total: 667 },
  { version: "V842026", regionales: 134, proceso: 137, proyectos: 8, cuentas: 389, total: 668 },
  { version: "V852026", regionales: 134, proceso: 137, proyectos: 8, cuentas: 389, total: 668 },
  { version: "V862026", regionales: 139, proceso: 137, proyectos: 3, cuentas: 389, total: 668 },
  { version: "V872026", regionales: 139, proceso: 138, proyectos: 3, cuentas: 389, total: 669 }
];

const analizados = new Map<string, ArchivoAnalizado>();

function hoja(archivo: ArchivoAnalizado, nombre: string): HojaAnalizada {
  const encontrada = archivo.hojas.find((item) => item.nombreHoja === nombre);
  if (!encontrada) throw new Error(`No se encontro la hoja ${nombre}`);
  return encontrada;
}

function contar(hojaAnalizada: HojaAnalizada): number {
  return hojaAnalizada.registros.length;
}

beforeAll(async () => {
  for (const esperado of CONTEOS_ESPERADOS) {
    const nombreArchivo = `Estructura Finanicera ${esperado.version}.xlsx`;
    const resultado = await analizarArchivoExcel(resolve(CARPETA, nombreArchivo));
    analizados.set(esperado.version, resultado);
  }
}, 120_000);

describe("parser Excel con los 19 archivos reales", () => {
  it("reproduce los conteos por hoja de docs/04-ingesta-excel.md", () => {
    expect(analizados.size).toBe(19);

    for (const esperado of CONTEOS_ESPERADOS) {
      const archivo = analizados.get(esperado.version);
      expect(archivo, esperado.version).toBeDefined();
      if (!archivo) continue;

      expect(archivo.version).toBe(esperado.version);
      expect(archivo.versionNum).toBe(Number(esperado.version.slice(1)));
      expect(archivo.hojasImportadas).toBe(4);
      expect(contar(hoja(archivo, "EF - REGIONALES"))).toBe(esperado.regionales);
      expect(contar(hoja(archivo, "EF - PROCESO ESPECIALES"))).toBe(esperado.proceso);
      expect(contar(hoja(archivo, "EF - PROYECTOS MARCHA"))).toBe(esperado.proyectos);
      expect(contar(hoja(archivo, "EF - CUENTAS MEDICAS"))).toBe(esperado.cuentas);
      expect(archivo.totalRegistros).toBe(esperado.total);
      expect(hoja(archivo, "EF - REGIONALES").etiqueta).toBe("Regionales");
      expect(hoja(archivo, "EF - PROCESO ESPECIALES").etiqueta).toBe("Proceso Especiales");
      expect(hoja(archivo, "EF - PROYECTOS MARCHA").etiqueta).toBe("Proyectos Marcha");
      expect(hoja(archivo, "EF - CUENTAS MEDICAS").etiqueta).toBe("Cuentas Médicas");
    }
  });

  it("omite Hoja1 con el motivo correcto", () => {
    const v752025 = analizados.get("V752025");
    const hoja1Visible = v752025?.hojas.find((item) => item.nombreHoja === "Hoja1");
    expect(hoja1Visible?.estado).toBe("omitida");
    expect(hoja1Visible?.motivoOmision).toBe("NO_EF");
    expect(v752025?.hojasOmitidas).toBe(1);

    for (const version of [
      "V782026",
      "V802026",
      "V832026",
      "V842026",
      "V852026",
      "V862026",
      "V872026"
    ]) {
      const archivo = analizados.get(version);
      const hoja1 = archivo?.hojas.find((item) => item.nombreHoja === "Hoja1");
      expect(hoja1?.estado, version).toBe("omitida");
      expect(hoja1?.motivoOmision, version).toBe("OCULTA");
      expect(archivo?.hojasOmitidas, version).toBe(1);
    }

    for (const version of ["V632025", "V642025", "V662025", "V672025", "V682025"]) {
      expect(analizados.get(version)?.hojasOmitidas, version).toBe(0);
    }
  });

  it("mapea Proceso Especiales: H es codigo de centro de costos", () => {
    const archivo = analizados.get("V872026");
    const proceso = hoja(archivo!, "EF - PROCESO ESPECIALES");
    const registro = proceso.registros.find((item) => item.filaExcel === 12);

    expect(registro?.codigoCentroCostos).toBe("120102");
    expect(registro?.nombreCentroCostos).toBe("Imagenologia");
    expect(registro?.porcentajeEstructura).toBeNull();
  });

  it("expande celdas combinadas en Regionales filas 13-14", () => {
    const regionales = hoja(analizados.get("V872026")!, "EF - REGIONALES");
    const fila13 = regionales.registros.find((item) => item.filaExcel === 13);
    const fila14 = regionales.registros.find((item) => item.filaExcel === 14);

    expect(fila13).toBeDefined();
    expect(fila14).toBeDefined();
    for (const campo of [
      "codigoSucursal",
      "sucursal",
      "codigoProyecto",
      "proyecto",
      "codigoArea",
      "areaNegocio",
      "porcentajeEstructura",
      "seccion"
    ] as const) {
      expect(fila14?.[campo], campo).toEqual(fila13?.[campo]);
    }
    expect(fila13?.codigoSucursal).toBe("11010202");
    expect(fila13?.seccion).toBe("REGIONAL COSTA");
  });

  it("expande rangos combinados en Proceso Especiales filas 183-206", () => {
    const proceso = hoja(analizados.get("V872026")!, "EF - PROCESO ESPECIALES");
    const fila183 = proceso.registros.find((item) => item.filaExcel === 183);
    const fila206 = proceso.registros.find((item) => item.filaExcel === 206);

    expect(fila183).toBeDefined();
    expect(fila206).toBeDefined();
    expect(fila183?.codigoProyecto).not.toBeNull();
    expect(fila206?.codigoProyecto).toBe(fila183?.codigoProyecto);
    expect(fila206?.proyecto).toBe(fila183?.proyecto);
    expect(fila206?.codigoArea).toBe(fila183?.codigoArea);
    expect(fila206?.areaNegocio).toBe(fila183?.areaNegocio);
    expect(fila206?.codigoCentroCostos).toBe(fila183?.codigoCentroCostos);
  });

  it("detecta secciones REGIONAL COSTA y PROCESO IMAGENOLOGIA", () => {
    const regionales = hoja(analizados.get("V872026")!, "EF - REGIONALES");
    expect(regionales.registros.find((item) => item.filaExcel === 13)?.seccion).toBe(
      "REGIONAL COSTA"
    );

    const proceso = hoja(analizados.get("V872026")!, "EF - PROCESO ESPECIALES");
    expect(proceso.registros.find((item) => item.filaExcel === 12)?.seccion).toBe(
      "PROCESO IMAGENOLOGIA"
    );
    expect(proceso.registros.find((item) => item.filaExcel === 25)?.seccion).toBe(
      "PROCESO IMAGENOLOGIA"
    );
  });

  it("preserva el encabezado repetido de la fila 211 en V872026", () => {
    const proceso = hoja(analizados.get("V872026")!, "EF - PROCESO ESPECIALES");

    const fila211 = proceso.filas.find((item) => item.filaExcel === 211);
    expect(fila211?.tipo).toBe("ENCABEZADO_REPETIDO");
    expect(fila211?.valores.B).toBe("PROYECTO");
    expect(fila211?.valores.H).toBe("DISTRIBUCCION");

    expect(proceso.registros.some((item) => item.filaExcel === 211)).toBe(false);
    expect(proceso.notas.some((item) => item.filaExcel === 211)).toBe(false);
    expect(
      proceso.advertencias.some(
        (item) => item.codigo === "NOTA_SUELTA" && item.fila === 211
      )
    ).toBe(false);
  });

  it("mapea y normaliza la fila 212 de Proceso Especiales", () => {
    const proceso = hoja(analizados.get("V872026")!, "EF - PROCESO ESPECIALES");
    const fila212 = proceso.registros.find((item) => item.filaExcel === 212);

    expect(fila212?.codigoSucursal).toBe("1208");
    expect(fila212?.sucursal).toBe("VACUNACION NACIONAL");
    expect(fila212?.codigoProyecto).toBe("120114");
    expect(fila212?.proyecto).toBe("SERVICIO DE VACUNACION");
    expect(fila212?.codigoCentroCostos).toBe("1");
    expect(fila212?.nombreCentroCostos).toBe(
      "Este es un proyecto que es asociado a las sedes correspondiente"
    );
  });

  it("preserva secciones parciales en Cuentas Medicas filas 276 y 372", () => {
    const cuentas = hoja(analizados.get("V872026")!, "EF - CUENTAS MEDICAS");

    const fila276 = cuentas.filas.find((item) => item.filaExcel === 276);
    const fila372 = cuentas.filas.find((item) => item.filaExcel === 372);
    expect(fila276?.tipo).toBe("SECCION");
    expect(fila276?.seccion).toBe("PROCESO IMAGENOLOGIA/CUENTAS MEDICAS");
    expect(fila372?.tipo).toBe("SECCION");
    expect(fila372?.seccion).toBe("PROYECTOS PARTICULARES");

    expect(cuentas.registros.some((item) => item.filaExcel === 276)).toBe(false);
    expect(cuentas.registros.some((item) => item.filaExcel === 372)).toBe(false);
    expect(cuentas.registros.find((item) => item.filaExcel === 373)?.seccion).toBe(
      "PROYECTOS PARTICULARES"
    );
  });

  it("no omite ninguna fila posterior al encabezado", () => {
    for (const archivo of analizados.values()) {
      for (const hojaAnalizada of archivo.hojas) {
        if (hojaAnalizada.estado !== "importada") continue;

        const encabezado = hojaAnalizada.filaEncabezado;
        expect(encabezado).not.toBeNull();
        const filasOrdenadas = hojaAnalizada.filas
          .map((item) => item.filaExcel)
          .sort((a, b) => a - b);
        expect(filasOrdenadas.length).toBeGreaterThan(0);

        const minimo = filasOrdenadas[0];
        const maximo = filasOrdenadas[filasOrdenadas.length - 1];
        expect(minimo).toBe((encabezado ?? 0) + 1);
        expect(filasOrdenadas).toHaveLength((maximo ?? 0) - (minimo ?? 0) + 1);
      }
    }
  });

  it("conserva nota_fila de Regionales fila 145", () => {
    const regionales = hoja(analizados.get("V872026")!, "EF - REGIONALES");
    const fila145 = regionales.registros.find((item) => item.filaExcel === 145);

    expect(fila145?.notaFila).toBe(
      "Se debe tener presente esta estructura si no identificamos a donde va el gasto"
    );
  });

  it("calcula texto_busqueda sin tildes ni mayusculas", () => {
    const cuentas = hoja(analizados.get("V872026")!, "EF - CUENTAS MEDICAS");
    const registro = cuentas.registros.find((item) =>
      item.proyecto?.toLowerCase().includes("imagenolog")
    );
    const conTilde = cuentas.registros.find((item) =>
      item.textoBusqueda.includes("imagenologia")
    );

    expect(registro).toBeDefined();
    expect(conTilde).toBeDefined();
    expect(conTilde?.textoBusqueda).not.toContain("Imagenología");
  });
});
