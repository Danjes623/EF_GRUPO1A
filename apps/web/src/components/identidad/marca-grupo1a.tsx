import { cn } from "@/lib/utils";

interface MarcaGrupo1aProps {
  className?: string;
}

const LOGO_GRUPO_1A = "/logos/EF-Grupo1A.png";

/**
 * Marca del aplicativo: emblema contable EF sin wordmark.
 * La imagen es decorativa porque el título visible de la vista ya nombra la app.
 */
export function MarcaGrupo1a({ className }: MarcaGrupo1aProps) {
  return (
    <img
      data-testid="marca-aplicativo"
      src={LOGO_GRUPO_1A}
      alt=""
      aria-hidden="true"
      width={375}
      height={360}
      className={cn(
        "h-16 w-auto shrink-0 object-contain md:h-20",
        className
      )}
    />
  );
}
