import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route } from "react-router-dom";
import { CompanyPage } from "@/features/empresa/company-page";
import {
  obtenerDetalleRegistro,
  obtenerHistorial,
  obtenerHojasEmpresa,
  obtenerRegistros,
  obtenerResumenEmpresa,
  obtenerVersionesHoja,
  type EmpresaResumenDetalle,
  type FacetasRegistros,
  type ItemHistorial,
  type RespuestaHojasEmpresa,
  type RespuestaRegistros,
  type RespuestaVersionesHoja
} from "@/features/empresa/api";
import { renderConRutas } from "./render";

vi.mock("@/features/empresa/api", () => ({
  obtenerDetalleRegistro: vi.fn(),
  obtenerHistorial: vi.fn(),
  obtenerHojasEmpresa: vi.fn(),
  obtenerRegistros: vi.fn(),
  obtenerResumenEmpresa: vi.fn(),
  obtenerVersionesHoja: vi.fn()
}));

const obtenerResumenEmpresaMock = vi.mocked(obtenerResumenEmpresa);
const obtenerHojasEmpresaMock = vi.mocked(obtenerHojasEmpresa);
const obtenerHistorialMock = vi.mocked(obtenerHistorial);
const obtenerVersionesHojaMock = vi.mocked(obtenerVersionesHoja);
const obtenerRegistrosMock = vi.mocked(obtenerRegistros);
const obtenerDetalleRegistroMock = vi.mocked(obtenerDetalleRegistro);

const RESUMEN: EmpresaResumenDetalle = {
  empresa: { slug: "viva1a", nombre: "Viva1A" },
  versionVigente: "V872026",
  fechaUltimaCarga: "2026-12-22T15:20:00.000Z",
  ultimaCarga: {
    idCarga: "C-000019",
    version: "V872026",
    fechaCarga: "2026-12-22T15:20:00.000Z",
    usuarioNombre: "Sistema (carga inicial)"
  },
  totalVersiones: 19,
  totalRegistrosVersionVigente: 669,
  hojas: 4
};

const HOJAS: RespuestaHojasEmpresa = {
  empresa: { slug: "viva1a", nombre: "Viva1A" },
  versionVigente: "V872026",
  hojas: [
    {
      id: 1,
      slug: "regionales",
      nombreHoja: "EF - REGIONALES",
      etiqueta: "Regionales",
      orden: 1,
      existeEnVersionVigente: true,
      registrosVersionVigente: 139,
      ultimaVersion: "V872026",
      columnasFiltro: ["sucursal", "proyecto", "area_negocio", "porcentaje"]
    },
    {
      id: 2,
      slug: "proceso-especiales",
      nombreHoja: "EF - PROCESO ESPECIALES",
      etiqueta: "Proceso Especiales",
      orden: 2,
      existeEnVersionVigente: true,
      registrosVersionVigente: 138,
      ultimaVersion: "V872026",
      columnasFiltro: ["sucursal", "proyecto", "area_negocio", "centro_costos"]
    },
    {
      id: 3,
      slug: "proyectos-marcha",
      nombreHoja: "EF - PROYECTOS MARCHA",
      etiqueta: "Proyectos Marcha",
      orden: 3,
      existeEnVersionVigente: true,
      registrosVersionVigente: 3,
      ultimaVersion: "V872026",
      columnasFiltro: ["sucursal", "proyecto", "area_negocio", "porcentaje"]
    },
    {
      id: 4,
      slug: "cuentas-medicas",
      nombreHoja: "EF - CUENTAS MEDICAS",
      etiqueta: "Cuentas Médicas",
      orden: 4,
      existeEnVersionVigente: true,
      registrosVersionVigente: 389,
      ultimaVersion: "V872026",
      columnasFiltro: ["sucursal", "proyecto", "area_negocio", "regional"]
    }
  ]
};

const ITEM_HISTORIAL: ItemHistorial = {
  idCarga: "C-000019",
  version: "V872026",
  versionNum: 872026,
  fechaCarga: "2026-12-22T15:20:00.000Z",
  empresa: { slug: "viva1a", nombre: "Viva1A" },
  usuarioNombre: "Sistema (carga inicial)",
  usuarioCedula: "***123",
  usuarioCorreo: "s***@correo.com",
  origen: "inicial",
  estado: "vigente",
  reemplazaA: null,
  reemplazadaPor: null,
  totalRegistros: 669,
  totalHojasImportadas: 4,
  totalHojasOmitidas: 1
};

const FACETAS: FacetasRegistros = {
  sucursales: [],
  proyectos: [],
  areas: [],
  centros: [],
  regionales: [],
  zonales: [],
  aseguradores: [],
  secciones: []
};

const VERSIONES: RespuestaVersionesHoja = {
  hoja: { slug: "regionales", etiqueta: "Regionales", nombreHoja: "EF - REGIONALES" },
  versionVigente: "V872026",
  versiones: [
    {
      version: "V872026",
      versionNum: 872026,
      idCarga: "C-000019",
      fechaCarga: "2026-12-22T15:20:00.000Z",
      registros: 139
    }
  ]
};

const REGISTROS: RespuestaRegistros = {
  hoja: { slug: "regionales", etiqueta: "Regionales", nombreHoja: "EF - REGIONALES" },
  version: "V872026",
  registros: [],
  paginacion: { page: 1, pageSize: 50, total: 0, totalPaginas: 0 },
  facetas: FACETAS
};

describe("CompanyPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    obtenerResumenEmpresaMock.mockResolvedValue(RESUMEN);
    obtenerHojasEmpresaMock.mockResolvedValue(HOJAS);
    obtenerHistorialMock.mockResolvedValue({
      items: [ITEM_HISTORIAL],
      paginacion: { page: 1, pageSize: 5, total: 1, totalPaginas: 1 }
    });
    obtenerVersionesHojaMock.mockResolvedValue(VERSIONES);
    obtenerRegistrosMock.mockResolvedValue(REGISTROS);
    obtenerDetalleRegistroMock.mockRejectedValue(new Error("No usado"));
  });

  it("carga resumen y catálogo desde la API, actualiza el query y abre el historial", async () => {
    const user = userEvent.setup();
    renderConRutas(
      <>
        <Route path="/" element={<div>Inicio</div>} />
        <Route path="/empresa/:slugEmpresa" element={<CompanyPage />} />
      </>,
      { ruta: "/empresa/viva1a", mostrarUbicacion: true }
    );

    expect(await screen.findByRole("heading", { name: "Viva1A", level: 1 })).toBeInTheDocument();
    expect(screen.getByTestId("logo-titulo-empresa")).toHaveAttribute(
      "src",
      "/logos/LogoViva1aIPS.png"
    );
    expect(screen.getAllByText("V872026", { exact: true }).length).toBeGreaterThan(0);
    expect(screen.getByText("669", { exact: true })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cargar Excel, próximamente" })
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: /Regionales/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Proceso Especiales/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Proyectos Marcha/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Cuentas Médicas/ })).toBeInTheDocument();
    expect((await screen.findAllByText("C-000019")).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Ver todo" }));

    expect(await screen.findByText("Historial de cargas - Viva1A")).toBeInTheDocument();
    await waitFor(() => {
      expect(obtenerHistorialMock).toHaveBeenCalledWith(
        "viva1a",
        expect.objectContaining({ page: 1, pageSize: 10, estado: "todas" })
      );
    });
    await user.keyboard("{Escape}");

    await user.click(screen.getByRole("button", { name: /Regionales/ }));

    expect(screen.getByTestId("ubicacion")).toHaveTextContent(
      "/empresa/viva1a?hoja=regionales"
    );
    expect(
      await screen.findByRole("heading", { name: "Regionales", exact: true })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Volver a hojas" }));

    expect(screen.getByTestId("ubicacion")).toHaveTextContent("/empresa/viva1a");
    expect(
      screen.getByRole("heading", { name: "Hojas de la estructura" })
    ).toBeInTheDocument();
  });
});
