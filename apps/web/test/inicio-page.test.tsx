import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { InicioPage } from "@/features/inicio/inicio-page";
import { obtenerEmpresas, type RespuestaEmpresas } from "@/features/inicio/api";
import { renderConProveedores } from "./render";

vi.mock("@/features/inicio/api", () => ({
  obtenerEmpresas: vi.fn()
}));

const obtenerEmpresasMock = vi.mocked(obtenerEmpresas);

const EMPRESAS: RespuestaEmpresas = {
  empresas: [
    {
      slug: "viva1a",
      nombre: "Viva1A",
      logoArchivo: "/logos/viva1a.svg",
      logoAlt: "Logo de Viva1A",
      activa: true,
      orden: 1,
      proximamente: false,
      resumen: {
        versionVigente: "V872026",
        fechaUltimaCarga: "2026-12-22T15:20:00.000Z",
        totalRegistros: 669,
        totalVersiones: 19,
        totalHojas: 4
      }
    },
    ...[2, 3, 4, 5].map((numero) => ({
      slug: `empresa-${numero}`,
      nombre: `Empresa ${numero}`,
      logoArchivo: `/logos/empresa-${numero}.svg`,
      logoAlt: `Logo de Empresa ${numero}`,
      activa: false,
      orden: numero,
      proximamente: true,
      resumen: null
    }))
  ]
};

describe("InicioPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("muestra carga mientras consulta las empresas", () => {
    obtenerEmpresasMock.mockImplementation(() => new Promise(() => {}));
    renderConProveedores(<InicioPage />);

    expect(screen.getByRole("status", { name: "Cargando empresas" })).toBeInTheDocument();
  });

  it("muestra error y permite reintentar la carga", async () => {
    const user = userEvent.setup();
    obtenerEmpresasMock
      .mockRejectedValueOnce(new Error("Falla de red"))
      .mockResolvedValueOnce(EMPRESAS);

    renderConProveedores(<InicioPage />);

    expect(
      await screen.findByText("No se pudo cargar la información de empresas")
    ).toBeInTheDocument();
    expect(screen.getByText("Falla de red")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(
      await screen.findByRole("button", { name: "Viva1A, ver información" })
    ).toBeInTheDocument();
    expect(obtenerEmpresasMock).toHaveBeenCalledTimes(2);
  });

  it("muestra branding, cuatro empresas próximas y resumen expandible de Viva1A", async () => {
    const user = userEvent.setup();
    obtenerEmpresasMock.mockResolvedValue(EMPRESAS);

    renderConProveedores(<InicioPage />);

    expect(
      await screen.findByRole("heading", { name: "Estructura Financiera Grupo1A" })
    ).toBeInTheDocument();
    expect(screen.getByTestId("marca-aplicativo")).toHaveAttribute(
      "src",
      "/logos/EF-Grupo1A.png"
    );

    const botonViva = await screen.findByRole("button", {
      name: "Viva1A, ver información"
    });
    expect(botonViva).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Vigente")).not.toBeInTheDocument();
    expect(screen.queryByText("Ver resumen")).not.toBeInTheDocument();
    expect(screen.getByTestId("logo-viva")).toHaveAttribute(
      "src",
      "/logos/LogoViva1aIPS.png"
    );
    expect(screen.queryByRole("link", { name: "Explorar estructura" })).not.toBeInTheDocument();

    const botonesProximos = screen.getAllByRole("button", { name: /próximamente/i });
    expect(botonesProximos).toHaveLength(4);
    for (const boton of botonesProximos) {
      expect(boton).toBeDisabled();
    }

    await user.click(botonViva);

    expect(botonViva).toHaveAttribute("aria-expanded", "true");
    expect(screen.queryByTestId("logo-titulo-empresa")).not.toBeInTheDocument();
    expect(screen.getByText("Versión actual")).toBeInTheDocument();
    expect(screen.getByText("Versiones")).toBeInTheDocument();
    expect(screen.getByText("Hojas")).toBeInTheDocument();
    expect(screen.getByText("Registros")).toBeInTheDocument();
    expect(screen.getByText("V872026")).toBeInTheDocument();
    expect(screen.getByText("669")).toBeInTheDocument();
    expect(screen.getByText("19", { exact: true })).toBeInTheDocument();
    expect(screen.getByText("4", { exact: true })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Explorar estructura" })).toHaveAttribute(
      "href",
      "/empresa/viva1a"
    );

    await user.click(screen.getByRole("button", { name: "Cerrar resumen" }));

    expect(botonViva).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Explorar estructura" })).not.toBeInTheDocument();
  });
});
