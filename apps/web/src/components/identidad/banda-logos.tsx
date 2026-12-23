import { cn } from "@/lib/utils";
import { LogoEmpresa } from "./logo-empresa";

export interface ItemLogoEmpresa {
  slug: string;
  nombre: string;
  logoArchivo: string;
  logoAlt: string;
  activa: boolean;
}

export const LOGOS_REFERENCIA_GRUPO1A: readonly ItemLogoEmpresa[] = [
  {
    slug: "viva1a",
    nombre: "Viva1A",
    logoArchivo: "/logos/viva1a.svg",
    logoAlt: "Logo de Viva1A",
    activa: true
  },
  {
    slug: "empresa-2",
    nombre: "Empresa 2",
    logoArchivo: "/logos/empresa-2.svg",
    logoAlt: "Logo de Empresa 2",
    activa: false
  },
  {
    slug: "empresa-3",
    nombre: "Empresa 3",
    logoArchivo: "/logos/empresa-3.svg",
    logoAlt: "Logo de Empresa 3",
    activa: false
  },
  {
    slug: "empresa-4",
    nombre: "Empresa 4",
    logoArchivo: "/logos/empresa-4.svg",
    logoAlt: "Logo de Empresa 4",
    activa: false
  },
  {
    slug: "empresa-5",
    nombre: "Empresa 5",
    logoArchivo: "/logos/empresa-5.svg",
    logoAlt: "Logo de Empresa 5",
    activa: false
  }
];

export interface BandaLogosProps {
  empresas?: readonly ItemLogoEmpresa[];
  animarEntrada?: boolean;
  className?: string;
}

/**
 * Banda horizontal de identidad con los 5 logos del Grupo1A
 * sobre fondo claro y línea de base petróleo de 2 px.
 */
export function BandaLogos({
  empresas = LOGOS_REFERENCIA_GRUPO1A,
  animarEntrada = false,
  className
}: BandaLogosProps) {
  return (
    <div
      className={cn(
        "border-b-2 border-primary bg-card",
        animarEntrada && "animar-identidad",
        className
      )}
    >
      <div className="mx-auto max-w-[1280px] px-5 py-4 md:px-10 md:py-5">
        <div className="flex flex-wrap items-center justify-center gap-4 lg:flex-nowrap lg:justify-between lg:gap-6">
          {empresas.map((empresa) => (
            <LogoEmpresa
              key={empresa.slug}
              nombre={empresa.nombre}
              archivo={empresa.logoArchivo}
              alt={empresa.logoAlt}
              activa={empresa.activa}
              className="h-10 sm:h-11 md:h-12"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
