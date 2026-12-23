import { Link } from "react-router-dom";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";

export function NoEncontradaPage() {
  return (
    <AppShell>
      <section className="flex flex-col gap-3">
        <h1 className="text-4xl leading-[1.1] font-bold tracking-tight text-foreground md:text-5xl">
          Página no encontrada
        </h1>
        <p className="max-w-[60ch] text-base text-muted-foreground">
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
