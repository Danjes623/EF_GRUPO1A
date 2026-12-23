import { createBrowserRouter } from "react-router-dom";
import { NoEncontradaPage } from "@/features/comun/rutas-pendientes";
import { CompanyPage } from "@/features/empresa/company-page";
import { InicioPage } from "@/features/inicio/inicio-page";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <InicioPage />
  },
  {
    path: "/empresa/:slugEmpresa",
    element: <CompanyPage />
  },
  {
    path: "*",
    element: <NoEncontradaPage />
  }
]);
