import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import JSZip from "jszip";
import { Workbook } from "exceljs-community";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { analizarArchivoExcel } from "../../src/excel/index.js";
import { ErrorIngesta } from "../../src/excel/errores.js";

const FIXTURES = resolve(import.meta.dirname, "../fixtures");

async function codigoError(promesa: Promise<unknown>): Promise<string> {
  try {
    await promesa;
  } catch (error) {
    expect(error).toBeInstanceOf(ErrorIngesta);
    return (error as ErrorIngesta).codigo;
  }
  throw new Error("Se esperaba un error de ingesta.");
}

describe("parser Excel: archivo valido minimo", () => {
  it("lee hojas, expande combinadas y normaliza porcentaje", async () => {
    const resultado = await analizarArchivoExcel(resolve(FIXTURES, "valido-minimo.xlsx"), {
      nombreArchivo: "valido-minimo V990001.xlsx"
    });

    expect(resultado.version).toBe("V990001");
    expect(resultado.versionNum).toBe(990001);
    expect(resultado.hojasImportadas).toBe(1);
    expect(resultado.totalRegistros).toBe(2);

    const hoja = resultado.hojas[0];
    expect(hoja?.filaEncabezado).toBe(9);
    expect(hoja?.totalSecciones).toBe(1);
    expect(hoja?.registros).toHaveLength(2);

    const [fila11, fila12] = hoja?.registros ?? [];
    expect(fila11?.seccion).toBe("REGIONAL COSTA");
    expect(fila12?.seccion).toBe("REGIONAL COSTA");
    expect(fila11?.codigoSucursal).toBe("11010202");
    expect(fila12?.codigoSucursal).toBe("11010202");
    expect(fila11?.codigoProyecto).toBe("1106003");
    expect(fila12?.codigoProyecto).toBe("1106003");
    expect(fila11?.porcentajeEstructura).toBe(0.45);
    expect(fila12?.porcentajeEstructura).toBe(0.45);
    expect(fila11?.textoBusqueda).toContain("regional costa");
    expect(fila11?.textoBusqueda).toContain("pgp-subsidiado");
  });
});

describe("parser Excel: archivos invalidos", () => {
  let temporal: string;

  beforeAll(() => {
    temporal = mkdtempSync(join(tmpdir(), "f1-excel-"));
  });

  afterAll(() => {
    rmSync(temporal, { recursive: true, force: true });
  });

  it("rechaza extension distinta de .xlsx", async () => {
    expect(
      await codigoError(analizarArchivoExcel(resolve(FIXTURES, "formato-viejo.xls")))
    ).toBe("EXTENSION_NO_PERMITIDA");
  });

  it("rechaza nombre sin version", async () => {
    expect(await codigoError(analizarArchivoExcel(resolve(FIXTURES, "sin-version.xlsx")))).toBe(
      "VERSION_NO_DETECTADA"
    );
  });

  it("rechaza ZIP corrupto", async () => {
    expect(
      await codigoError(
        analizarArchivoExcel(resolve(FIXTURES, "corrupto.xlsx"), {
          nombreArchivo: "corrupto V990002.xlsx"
        })
      )
    ).toBe("ARCHIVO_INVALIDO");
  });

  it("rechaza ZIP sin xl/workbook.xml", async () => {
    const zip = new JSZip();
    zip.file("hola.txt", "sin libro");
    const contenido = await zip.generateAsync({ type: "nodebuffer" });
    const ruta = join(temporal, "sin-workbook V990003.xlsx");
    writeFileSync(ruta, contenido);

    expect(await codigoError(analizarArchivoExcel(ruta))).toBe("ARCHIVO_INVALIDO");
  });

  it("rechaza hoja EF visible sin encabezado", async () => {
    expect(
      await codigoError(
        analizarArchivoExcel(resolve(FIXTURES, "hoja-sin-encabezado.xlsx"), {
          nombreArchivo: "hoja-sin-encabezado V990004.xlsx"
        })
      )
    ).toBe("HOJA_INVALIDA");
  });

  it("rechaza hoja EF sin campos minimos", async () => {
    const libro = new Workbook();
    const hoja = libro.addWorksheet("EF - REGIONALES");
    hoja.getCell("B1").value = "CODIGOS DE SUCURSALES";
    hoja.getCell("C1").value = "SUCURSALES";
    const ruta = join(temporal, "sin-campos V990005.xlsx");
    writeFileSync(ruta, Buffer.from(await libro.xlsx.writeBuffer()));

    expect(await codigoError(analizarArchivoExcel(ruta))).toBe("HOJA_INVALIDA");
  });

  it("rechaza libro sin hojas EF validas", async () => {
    const libro = new Workbook();
    const hoja = libro.addWorksheet("Hoja1");
    hoja.getCell("A1").value = "CODIGOS DE SUCURSALES";
    const ruta = join(temporal, "sin-hojas V990006.xlsx");
    writeFileSync(ruta, Buffer.from(await libro.xlsx.writeBuffer()));

    expect(await codigoError(analizarArchivoExcel(ruta))).toBe("SIN_HOJAS_VALIDAS");
  });

  it("rechaza archivo mayor a 10 MB", async () => {
    const ruta = join(temporal, "muy-grande V990007.xlsx");
    writeFileSync(ruta, Buffer.alloc(10 * 1024 * 1024 + 1));

    expect(await codigoError(analizarArchivoExcel(ruta))).toBe("ARCHIVO_MUY_GRANDE");
  });
});
