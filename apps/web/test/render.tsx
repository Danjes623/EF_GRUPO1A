import type { ReactElement } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { MemoryRouter, Routes, useLocation } from "react-router-dom";

function UbicacionActual() {
  const location = useLocation();
  return <div data-testid="ubicacion">{`${location.pathname}${location.search}`}</div>;
}

export function crearQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: 0,
        refetchOnWindowFocus: false
      }
    }
  });
}

export function renderConProveedores(ui: ReactElement, opciones?: { ruta?: string }) {
  const queryClient = crearQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[opciones?.ruta ?? "/"]}>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

export function renderConRutas(
  rutas: ReactElement,
  opciones?: { ruta?: string; mostrarUbicacion?: boolean }
) {
  const queryClient = crearQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[opciones?.ruta ?? "/"]}>
        <Routes>{rutas}</Routes>
        {opciones?.mostrarUbicacion && <UbicacionActual />}
      </MemoryRouter>
    </QueryClientProvider>
  );
}
