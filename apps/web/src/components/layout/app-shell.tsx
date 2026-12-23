import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface AppShellProps {
  children: ReactNode;
  bandaSuperior?: ReactNode;
  encabezadoIzquierda?: ReactNode;
  encabezadoDerecha?: ReactNode;
  className?: string;
  mainClassName?: string;
}

/**
 * Contenedor raíz accesible: skip link, banda de identidad opcional,
 * barra superior para vistas internas y región <main> con max-w 1280 px.
 */
export function AppShell({
  children,
  bandaSuperior,
  encabezadoIzquierda,
  encabezadoDerecha,
  className,
  mainClassName
}: AppShellProps) {
  const mostrarEncabezado = Boolean(encabezadoIzquierda || encabezadoDerecha);

  return (
    <div className={cn("min-h-screen bg-background text-foreground", className)}>
      <a href="#contenido-principal" className="skip-link">
        Saltar al contenido principal
      </a>

      {bandaSuperior}

      {mostrarEncabezado && (
        <header className="border-b border-border bg-card">
          <div className="mx-auto flex min-h-14 max-w-[1280px] flex-wrap items-center justify-between gap-3 px-5 py-2.5 md:px-10">
            <div className="min-w-0 flex-1">{encabezadoIzquierda}</div>
            {encabezadoDerecha && (
              <div className="flex shrink-0 items-center gap-2">{encabezadoDerecha}</div>
            )}
          </div>
        </header>
      )}

      <main
        id="contenido-principal"
        tabIndex={-1}
        className={cn(
          "mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-5 py-6 outline-none md:gap-8 md:px-10 md:py-10",
          mainClassName
        )}
      >
        {children}
      </main>
    </div>
  );
}
