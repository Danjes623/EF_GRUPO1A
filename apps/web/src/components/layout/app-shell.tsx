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
 * barra superior para vistas internas y región <main> con max-w 1360 px.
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
          <div className="mx-auto flex min-h-14 max-w-[1360px] flex-col gap-2 px-4 py-2.5 md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-3 md:px-8">
            <div className="min-w-0 md:flex-1">{encabezadoIzquierda}</div>
            {encabezadoDerecha && (
              <div className="flex w-full items-center gap-2 md:w-auto md:shrink-0">
                {encabezadoDerecha}
              </div>
            )}
          </div>
        </header>
      )}

      <main
        id="contenido-principal"
        tabIndex={-1}
        className={cn(
          "mx-auto flex w-full max-w-[1360px] flex-col gap-6 px-4 py-6 outline-none md:gap-8 md:px-8 md:py-8",
          mainClassName
        )}
      >
        {children}
      </main>
    </div>
  );
}
