import { useState } from "react";
import { cn } from "@/lib/utils";

export interface LogoEmpresaProps {
  nombre: string;
  archivo: string;
  alt: string;
  activa?: boolean;
  className?: string;
}

/**
 * Logo institucional o placeholder SVG con dimensiones explícitas (sin CLS).
 * No es interactivo por sí mismo; no recibe foco de teclado.
 */
export function LogoEmpresa({
  nombre,
  archivo,
  alt,
  activa = true,
  className
}: LogoEmpresaProps) {
  const [errorCarga, setErrorCarga] = useState(false);

  if (errorCarga) {
    const iniciales = nombre
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((parte) => parte[0]?.toUpperCase() ?? "")
      .join("");

    return (
      <div
        role="img"
        aria-label={alt}
        translate="no"
        className={cn(
          "flex h-12 w-[165px] shrink-0 items-center gap-2.5 rounded-md border px-3",
          activa
            ? "border-primary bg-card text-foreground"
            : "border-border bg-muted text-muted-foreground",
          className
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-sm font-display text-xs font-bold",
            activa ? "bg-primary text-primary-foreground" : "bg-muted-foreground text-card"
          )}
        >
          {iniciales || "G1"}
        </span>
        <span className="truncate font-display text-sm font-semibold">{nombre}</span>
      </div>
    );
  }

  return (
    <img
      src={archivo}
      alt={alt}
      width={220}
      height={64}
      loading="eager"
      decoding="async"
      translate="no"
      onError={() => setErrorCarga(true)}
      className={cn(
        "h-12 w-auto max-w-[168px] shrink-0 select-none object-contain",
        !activa && "opacity-75 grayscale",
        className
      )}
    />
  );
}
