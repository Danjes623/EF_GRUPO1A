import { cn } from "@/lib/utils";

interface TituloEmpresaProps {
  nombre: string;
  slug: string;
  className?: string;
}

const LOGO_VIVA_1A = "/logos/LogoViva1aIPS.png";

/**
 * Título de empresa: para Viva1A usa su logo oficial sin fondo;
 * el resto de empresas conserva el texto.
 */
export function TituloEmpresa({ nombre, slug, className }: TituloEmpresaProps) {
  if (slug === "viva1a") {
    return (
      <img
        data-testid="logo-titulo-empresa"
        src={LOGO_VIVA_1A}
        alt={nombre}
        width={236}
        height={62}
        className={cn("h-auto w-auto shrink-0 object-contain", className)}
      />
    );
  }

  return <>{nombre}</>;
}
