import { describe, expect, it } from "vitest";
import {
  extraerVersion,
  formatearPorcentaje,
  normalizarEncabezado,
  normalizarTextoBusqueda,
  parsearPorcentaje,
  versionNumero
} from "../src/index.js";

describe("normalizarEncabezado", () => {
  it("quita tildes, pasa a mayusculas y colapsa espacios", () => {
    expect(normalizarEncabezado("  Códigos   de Sucursales ")).toBe("CODIGOS DE SUCURSALES");
    expect(normalizarEncabezado("%DE ESTRUCTURAS")).toBe("%DE ESTRUCTURAS");
  });
});

describe("normalizarTextoBusqueda", () => {
  it("quita tildes y minusculas", () => {
    expect(normalizarTextoBusqueda("  Imagenología   y   Más  ")).toBe("imagenologia y mas");
  });
});

describe("extraerVersion", () => {
  it("extrae version y numero del nombre", () => {
    expect(extraerVersion("Estructura Financiera V872026.xlsx")).toEqual({
      version: "V872026",
      versionNum: 872026
    });
    expect(extraerVersion("Estructura Finanicera V632025.xlsx")).toEqual({
      version: "V632025",
      versionNum: 632025
    });
    expect(extraerVersion("estructura v872026.xlsx")?.version).toBe("V872026");
  });

  it("rechaza nombres sin version valida", () => {
    expect(extraerVersion("Estructura Financiera.xlsx")).toBeNull();
    expect(extraerVersion("V12345.xlsx")).toBeNull();
    expect(extraerVersion("AV872026.xlsx")).toBeNull();
    expect(extraerVersion("V8720261.xlsx")).toBeNull();
  });

  it("convierte texto de version a numero", () => {
    expect(versionNumero("V872026")).toBe(872026);
    expect(versionNumero("X872026")).toBeNull();
  });
});

describe("porcentajes", () => {
  it("parsea numeros y textos con coma o porcentaje", () => {
    expect(parsearPorcentaje(0.45)).toEqual({ valor: 0.45, fueraDeRango: false });
    expect(parsearPorcentaje("0,45")).toEqual({ valor: 0.45, fueraDeRango: false });
    expect(parsearPorcentaje("45%")).toEqual({ valor: 0.45, fueraDeRango: false });
    expect(parsearPorcentaje("6,5 %")).toEqual({ valor: 0.065, fueraDeRango: false });
    expect(parsearPorcentaje("")).toEqual({ valor: null, fueraDeRango: false });
  });

  it("limita valores fuera de rango y avisa", () => {
    expect(parsearPorcentaje(1.5)).toEqual({ valor: 1, fueraDeRango: true });
    expect(parsearPorcentaje(-0.2)).toEqual({ valor: 0, fueraDeRango: true });
  });

  it("formatea porcentajes para mostrar", () => {
    expect(formatearPorcentaje(0.45)).toBe("45 %");
    expect(formatearPorcentaje(0.065)).toBe("6,5 %");
    expect(formatearPorcentaje(null)).toBe("—");
  });
});
