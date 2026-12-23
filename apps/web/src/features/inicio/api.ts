import { fetchJson } from "@/lib/api";

export interface ResumenEmpresa {
  versionVigente: string | null;
  fechaUltimaCarga: string | null;
  totalRegistros: number;
  totalVersiones: number;
  totalHojas: number;
}

export interface Empresa {
  slug: string;
  nombre: string;
  logoArchivo: string;
  logoAlt: string;
  activa: boolean;
  orden: number;
  proximamente: boolean;
  resumen: ResumenEmpresa | null;
}

export interface RespuestaEmpresas {
  empresas: Empresa[];
}

export function obtenerEmpresas(): Promise<RespuestaEmpresas> {
  return fetchJson<RespuestaEmpresas>("/api/empresas");
}
