import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SheetViewer } from "@/features/empresa/sheet-viewer";
import {
  obtenerDetalleRegistro,
  obtenerRegistros,
  obtenerVersionesHoja,
  type DetalleRegistro,
  type FacetasRegistros,
  type HojaCatalogo,
  type RegistroListado,
  type RespuestaRegistros,
  type RespuestaVersionesHoja
} from "@/features/empresa/api";
import { renderConProveedores } from "./render";

vi.mock("@/features/empresa/api", () => ({
  obtenerDetalleRegistro: vi.fn(),
  obtenerRegistros: vi.fn(),
  obtenerVersionesHoja: vi.fn()
}));

const obtenerDetalleRegistroMock = vi.mocked(obtenerDetalleRegistro);
const obtenerRegistrosMock = vi.mocked(obtenerRegistros);
const obtenerVersionesHojaMock = vi.mocked(obtenerVersionesHoja);

const HOJA: HojaCatalogo = {
  id: 1,
  slug: "regionales",
  nombreHoja: "EF - REGIONALES",
  etiqueta: "Regionales",
  orden: 1,
  existeEnVersionVigente: true,
  registrosVersionVigente: 139,
  ultimaVersion: "V872026",
  columnasFiltro: ["sucursal", "proyecto", "area_negocio", "porcentaje"]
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

const REGISTRO: RegistroListado = {
  id: 10,
  seccion: "REGIONAL COSTA",
  codigoSucursal: "11010202",
  sucursal: "SL - Calle 30",
  codigoProyecto: "1106003",
  proyecto: "Contrato Mutual Especialidades",
  codigoArea: "110201",
  areaNegocio: "Pgp-Subsidiado",
  porcentajeEstructura: 1,
  codigoCentroCostos: null,
  nombreCentroCostos: null,
  regional: null,
  zonal: null,
  asegurador: null,
  observaciones: null,
  notaFila: null,
  filaExcel: 13
};

const RESPUESTA_REGISTROS: RespuestaRegistros = {
  hoja: { slug: "regionales", etiqueta: "Regionales", nombreHoja: "EF - REGIONALES" },
  version: "V872026",
  registros: [REGISTRO],
  paginacion: { page: 1, pageSize: 50, total: 1, totalPaginas: 1 },
  facetas: FACETAS
};

const DETALLE: DetalleRegistro = {
  ...REGISTRO,
  idCarga: "C-000019",
  version: "V872026",
  versionNum: 872026,
  fechaCarga: "2026-12-22T15:20:00.000Z",
  hoja: { slug: "regionales", etiqueta: "Regionales", nombreHoja: "EF - REGIONALES" },
  textoBusqueda: "11010202 sl - calle 30"
};

describe("SheetViewer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    obtenerVersionesHojaMock.mockResolvedValue(VERSIONES);
    obtenerRegistrosMock.mockResolvedValue(RESPUESTA_REGISTROS);
    obtenerDetalleRegistroMock.mockResolvedValue(DETALLE);
  });

  it("renderiza registros, anuncia el total y abre el detalle con teclado", async () => {
    const user = userEvent.setup();
    const onCambiar = vi.fn();
    renderConProveedores(
      <SheetViewer
        slugEmpresa="viva1a"
        hoja={HOJA}
        filtros={{ hoja: "regionales" }}
        onCambiar={onCambiar}
      />
    );

    expect(
      await screen.findByRole("table", { name: "Tabla de Regionales" })
    ).toBeInTheDocument();
    expect(screen.getByText("1 registros encontrados")).toBeInTheDocument();

    const fila = screen.getByText("11010202").closest("tr");
    expect(fila).not.toBeNull();
    fila?.focus();
    await user.keyboard("{Enter}");

    expect(await screen.findByText("Detalle del registro")).toBeInTheDocument();
    expect(await screen.findByText(/Fila Excel 13/)).toBeInTheDocument();
  });

  it("muestra estado vacío de filtros y limpia los filtros activos", async () => {
    const user = userEvent.setup();
    const onCambiar = vi.fn();
    obtenerRegistrosMock.mockResolvedValue({
      ...RESPUESTA_REGISTROS,
      registros: [],
      paginacion: { page: 1, pageSize: 50, total: 0, totalPaginas: 0 },
      facetas: FACETAS
    });

    renderConProveedores(
      <SheetViewer
        slugEmpresa="viva1a"
        hoja={HOJA}
        filtros={{ hoja: "regionales", q: "ZZZ" }}
        onCambiar={onCambiar}
      />
    );

    expect(await screen.findByText("No hay registros con estos filtros")).toBeInTheDocument();
    expect(screen.getByText("0 registros encontrados")).toBeInTheDocument();

    const botonesLimpiar = screen.getAllByRole("button", { name: "Limpiar filtros" });
    await user.click(botonesLimpiar[botonesLimpiar.length - 1]!);

    expect(onCambiar).toHaveBeenCalledWith(
      expect.objectContaining({ q: undefined, page: undefined })
    );
  });

  it("permite limpiar la búsqueda desde el campo", async () => {
    const user = userEvent.setup();
    const onCambiar = vi.fn();
    renderConProveedores(
      <SheetViewer
        slugEmpresa="viva1a"
        hoja={HOJA}
        filtros={{ hoja: "regionales", q: "IMAGENOLOGIA" }}
        onCambiar={onCambiar}
      />
    );

    expect(await screen.findByDisplayValue("IMAGENOLOGIA")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Limpiar búsqueda" }));

    expect(onCambiar).toHaveBeenCalledWith({ q: undefined, page: undefined });
  });

  it("limpia filtros incompatibles al cambiar de versión", async () => {
    const onCambiar = vi.fn();
    obtenerRegistrosMock.mockResolvedValue({
      ...RESPUESTA_REGISTROS,
      version: "V632025",
      facetas: FACETAS
    });

    renderConProveedores(
      <SheetViewer
        slugEmpresa="viva1a"
        hoja={HOJA}
        filtros={{ hoja: "regionales", version: "V632025", sucursal: "999" }}
        onCambiar={onCambiar}
      />
    );

    expect(
      await screen.findByText(
        "Se limpiaron filtros que no existen en V632025: Sucursal."
      )
    ).toBeInTheDocument();
    expect(onCambiar).toHaveBeenCalledWith(
      expect.objectContaining({ sucursal: undefined, page: undefined }),
      false
    );
  });

  it("muestra versión sin hoja y permite volver a la versión disponible", async () => {
    const user = userEvent.setup();
    const onCambiar = vi.fn();
    obtenerRegistrosMock.mockResolvedValue({
      ...RESPUESTA_REGISTROS,
      version: "V632025",
      registros: [],
      paginacion: { page: 1, pageSize: 50, total: 0, totalPaginas: 0 }
    });

    renderConProveedores(
      <SheetViewer
        slugEmpresa="viva1a"
        hoja={HOJA}
        filtros={{ hoja: "regionales", version: "V632025" }}
        onCambiar={onCambiar}
      />
    );

    expect(
      await screen.findByText("Esta versión no incluye la hoja Regionales")
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ver versión V872026" }));

    expect(onCambiar).toHaveBeenCalledWith({ version: "V872026", page: undefined });
  });
});
