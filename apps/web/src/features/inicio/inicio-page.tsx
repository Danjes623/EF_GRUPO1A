import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { AlertTriangle, Building2, Lock } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { obtenerEmpresas, type Empresa, type ResumenEmpresa } from "./api";

function formatearFechaBogota(fechaIso: string | null): string {
  if (!fechaIso) return "Sin fecha";
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) return "Sin fecha";
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    day: "numeric",
    month: "short",
    year: "numeric"
  })
    .format(fecha)
    .replace(/\./g, "");
}

function DatoResumen({
  etiqueta,
  valor
}: {
  etiqueta: string;
  valor: string | number;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <dt className="text-muted-foreground">{etiqueta}</dt>
      <dd className="font-mono font-medium text-foreground tabular-ledger" translate="no">
        {valor}
      </dd>
    </div>
  );
}

function MarcaAplicativo() {
  return (
    <div
      data-testid="marca-aplicativo"
      aria-hidden="true"
      className="flex size-14 shrink-0 items-center justify-center rounded-lg border-2 border-primary bg-primary font-display text-xl font-bold text-primary-foreground"
    >
      G1
    </div>
  );
}

function BotonEmpresa({
  empresa,
  expandida,
  onToggle
}: {
  empresa: Empresa;
  expandida: boolean;
  onToggle: () => void;
}) {
  const activa = empresa.activa;

  return (
    <button
      type="button"
      disabled={!activa}
      aria-expanded={activa ? expandida : undefined}
      aria-controls={activa ? `panel-empresa-${empresa.slug}` : undefined}
      aria-label={activa ? `${empresa.nombre}, ver información` : `${empresa.nombre}, próximamente`}
      onClick={activa ? onToggle : undefined}
      className={cn(
        "inline-flex min-h-11 items-center gap-3 rounded-full border bg-card px-4 py-2.5 text-left transition-[border-color,background-color] duration-120 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        activa
          ? "border-primary hover:border-primary-hover aria-expanded:bg-secondary"
          : "cursor-not-allowed border-border bg-muted/60 text-muted-foreground"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full",
          activa ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
        )}
      >
        <Building2 className="size-4" aria-hidden="true" />
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="font-display text-base leading-tight font-semibold" translate="no">
          {empresa.nombre}
        </span>
        <span className="text-xs leading-tight text-muted-foreground">
          {activa ? "Vigente · ver resumen" : "Próximamente"}
        </span>
      </span>
      {activa && expandida && (
        <Badge className="pointer-events-none ml-1 bg-accent/15 text-accent-text">
          Abierta
        </Badge>
      )}
    </button>
  );
}

function TarjetaVivaActiva({ empresa }: { empresa: Empresa }) {
  const resumen: ResumenEmpresa | null = empresa.resumen;
  const sinCargas = !resumen || resumen.totalVersiones === 0;

  return (
    <Card
      id={`panel-empresa-${empresa.slug}`}
      role="region"
      aria-label={`Resumen de ${empresa.nombre}`}
      className="rounded-[14px] border-primary"
    >
      <CardHeader className="gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle className="font-display text-2xl font-bold" translate="no">
              {empresa.nombre}
            </CardTitle>
            <CardDescription>
              Estructura financiera disponible para consulta pública por hoja y versión.
            </CardDescription>
          </div>
          <Badge className="bg-accent/15 text-accent-text">Vigente</Badge>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {sinCargas ? (
          <div className="flex flex-col gap-3">
            <Separator />
            <p className="text-base text-muted-foreground">Aún no hay cargas disponibles.</p>
            <div>
              <Button
                type="button"
                onClick={() =>
                  toast.info("La carga de Excel estará disponible en la Fase 5.")
                }
              >
                <Lock data-icon="inline-start" aria-hidden="true" />
                Cargar Excel
              </Button>
            </div>
          </div>
        ) : (
          <>
            <Separator />
            <dl className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
              <DatoResumen etiqueta="Versión vigente" valor={resumen.versionVigente ?? "Sin cargas"} />
              <DatoResumen etiqueta="Total versiones" valor={resumen.totalVersiones} />
              <DatoResumen etiqueta="Hojas activas" valor={resumen.totalHojas} />
              <DatoResumen etiqueta="Registros vigentes" valor={resumen.totalRegistros} />
            </dl>
            <Separator />
            <p className="text-sm text-muted-foreground">
              Última carga:{" "}
              <span className="font-mono font-medium text-foreground tabular-ledger">
                {formatearFechaBogota(resumen.fechaUltimaCarga)}
              </span>
            </p>
          </>
        )}
      </CardContent>

      {!sinCargas && (
        <CardFooter className="justify-end">
          <Button asChild>
            <Link to={`/empresa/${empresa.slug}`}>Explorar estructura</Link>
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}

function ContenidoCargando() {
  return (
    <div
      className="animar-identidad-3 flex flex-col gap-5"
      role="status"
      aria-live="polite"
      aria-label="Cargando empresas"
    >
      <div className="flex flex-wrap gap-3">
        {[0, 1, 2, 3, 4].map((item) => (
          <Skeleton key={item} className="h-14 w-44 rounded-full bg-secondary" />
        ))}
      </div>
    </div>
  );
}

export function InicioPage() {
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["empresas"],
    queryFn: obtenerEmpresas
  });
  const [empresaExpandida, setEmpresaExpandida] = useState<string | null>(null);

  const empresas = data?.empresas ?? [];
  const activa = empresas.find((empresa) => empresa.activa);
  const proximas = empresas
    .filter((empresa) => !empresa.activa)
    .sort((a, b) => a.orden - b.orden);
  const ordenadas = activa ? [activa, ...proximas] : proximas;

  return (
    <AppShell>
      <section className="animar-identidad flex flex-col gap-4">
        <div className="flex items-start gap-4">
          <MarcaAplicativo />
          <div className="flex flex-col gap-2">
            <h1
              className="text-4xl leading-[1.1] font-bold tracking-tight text-foreground md:text-5xl"
              translate="no"
            >
              Estructura Financiera Grupo1A
            </h1>
            <p className="max-w-[70ch] text-base text-muted-foreground">
              Consulta las hojas de estructura financiera por empresa y versión.
            </p>
          </div>
        </div>
      </section>

      {isPending && <ContenidoCargando />}

      {isError && (
        <Alert variant="destructive" className="animar-identidad-3">
          <AlertTriangle className="size-4" aria-hidden="true" />
          <AlertTitle>No se pudo cargar la información de empresas</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            <span>{error instanceof Error ? error.message : "Error de conexión con la API."}</span>
            <Button type="button" variant="outline" onClick={() => void refetch()}>
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {!isPending && !isError && (
        <section
          className="animar-identidad-3 flex flex-col gap-5"
          aria-label="Empresas del Grupo1A"
        >
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-semibold text-foreground">Empresas</h2>
            {!empresaExpandida && activa && (
              <p className="text-sm text-muted-foreground">
                Selecciona una empresa para desplegar su información y explorar la estructura.
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            {ordenadas.map((empresa) => (
              <BotonEmpresa
                key={empresa.slug}
                empresa={empresa}
                expandida={empresaExpandida === empresa.slug}
                onToggle={() =>
                  setEmpresaExpandida((actual) =>
                    actual === empresa.slug ? null : empresa.slug
                  )
                }
              />
            ))}
          </div>

          {activa && empresaExpandida === activa.slug && (
            <div className="animar-identidad-3">
              <TarjetaVivaActiva empresa={activa} />
            </div>
          )}
        </section>
      )}
    </AppShell>
  );
}
