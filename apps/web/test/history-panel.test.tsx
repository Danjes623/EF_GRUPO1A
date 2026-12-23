import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HistoryPanel } from "@/features/empresa/history-panel";
import { obtenerHistorial, type ItemHistorial } from "@/features/empresa/api";
import { renderConProveedores } from "./render";

vi.mock("@/features/empresa/api", () => ({
  obtenerHistorial: vi.fn()
}));

const obtenerHistorialMock = vi.mocked(obtenerHistorial);

const ITEM_VIGENTE: ItemHistorial = {
  idCarga: "C-000020",
  version: "V872026",
  versionNum: 872026,
  fechaCarga: "2026-12-22T15:20:00.000Z",
  empresa: { slug: "viva1a", nombre: "Viva1A" },
  usuarioNombre: "Ana P.",
  usuarioCedula: "***123",
  usuarioCorreo: "a***@correo.com",
  origen: "web",
  estado: "vigente",
  reemplazaA: "C-000019",
  reemplazadaPor: null,
  totalRegistros: 669,
  totalHojasImportadas: 4,
  totalHojasOmitidas: 1
};

const ITEM_REEMPLAZADA: ItemHistorial = {
  ...ITEM_VIGENTE,
  idCarga: "C-000019",
  usuarioNombre: "Sistema (carga inicial)",
  estado: "reemplazada",
  reemplazaA: null,
  reemplazadaPor: "C-000020"
};

const ITEMS = [ITEM_VIGENTE, ITEM_REEMPLAZADA];

describe("HistoryPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    obtenerHistorialMock.mockImplementation((_slug, parametros) => {
      const items =
        parametros.estado === "reemplazada"
          ? ITEMS.filter((item) => item.estado === "reemplazada")
          : parametros.estado === "vigente"
            ? ITEMS.filter((item) => item.estado === "vigente")
            : ITEMS;
      return Promise.resolve({
        items,
        paginacion: {
          page: parametros.page ?? 1,
          pageSize: parametros.pageSize ?? 10,
          total: items.length,
          totalPaginas: 1
        }
      });
    });
  });

  it("muestra cargas actuales y reemplazadas con sus relaciones", async () => {
    renderConProveedores(
      <HistoryPanel
        abierto
        onOpenChange={vi.fn()}
        slug="viva1a"
        empresaNombre="Viva1A"
      />
    );

    expect(await screen.findByText("Historial de cargas - Viva1A")).toBeInTheDocument();
    const relacionesReemplazo = await screen.findAllByText(/Reemplaza a/);
    expect(relacionesReemplazo[0]).toHaveTextContent("Reemplaza a C-000019");
    const relacionesReemplazada = screen.getAllByText(/Reemplazada por/);
    expect(relacionesReemplazada[0]).toHaveTextContent("Reemplazada por C-000020");
    expect(screen.getAllByText("Actual").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Reemplazada").length).toBeGreaterThan(0);
  });

  it("filtra el historial por estado reemplazada", async () => {
    const user = userEvent.setup();
    renderConProveedores(
      <HistoryPanel
        abierto
        onOpenChange={vi.fn()}
        slug="viva1a"
        empresaNombre="Viva1A"
      />
    );

    expect(await screen.findByText("Historial de cargas - Viva1A")).toBeInTheDocument();
    await screen.findAllByText(/Reemplazada por/);

    await user.click(
      await screen.findByRole("combobox", { name: "Filtrar historial por estado" })
    );
    await user.click(await screen.findByRole("option", { name: "Reemplazadas" }));

    await waitFor(() => {
      expect(obtenerHistorialMock).toHaveBeenCalledWith(
        "viva1a",
        expect.objectContaining({ estado: "reemplazada", page: 1, pageSize: 10 })
      );
    });
    expect((await screen.findAllByText(/Reemplazada por/))[0]).toHaveTextContent(
      "Reemplazada por C-000020"
    );
    expect(screen.queryByText("Ana P.")).not.toBeInTheDocument();
  });

  it("muestra tarjetas en móvil", async () => {
    const matchMediaOriginal = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false
    }));

    try {
      renderConProveedores(
        <HistoryPanel
          abierto
          onOpenChange={vi.fn()}
          slug="viva1a"
          empresaNombre="Viva1A"
        />
      );

      expect(await screen.findByText("Historial de cargas - Viva1A")).toBeInTheDocument();
      expect((await screen.findAllByText("669 reg.")).length).toBeGreaterThan(0);
      expect((await screen.findAllByText(/Reemplazada por/))[0]).toHaveTextContent(
        "Reemplazada por C-000020"
      );
    } finally {
      window.matchMedia = matchMediaOriginal;
    }
  });
});
