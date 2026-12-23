import { Link } from "react-router-dom";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";

export function NoEncontradaPage() {
  return (
    <AppShell>
      <section className="flex flex-col gap-3">
        <h1 className="font-display text-[28px] leading-[34px] font-semibold tracking-[-0.3px] text-foreground md:text-4xl md:leading-[42px] md:tracking-[-0.5px]">
          Página no encontrada
        </h1>
        <p className="max-w-[60ch] text-sm text-muted-foreground">
          La dirección solicitada no existe en la aplicación.
        </p>
      </section>
      <div>
        <Button asChild variant="outline">
          <Link to="/">Volver al inicio</Link>
        </Button>
      </div>
    </AppShell>
  );
}
