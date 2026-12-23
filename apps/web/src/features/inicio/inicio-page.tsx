import { forwardRef, useState, type ComponentProps } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { MarcaGrupo1a } from "@/components/identidad/marca-grupo1a";
import { AppShell } from "@/components/layout/app-shell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Icono } from "@/components/ui/icono";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader
} from "@/components/ui/card";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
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

function MetricaResumen({
  etiqueta,
  valor
}: {
  etiqueta: string;
  valor: string | number;
}) {
  return (
    <div className="flex flex-col-reverse gap-1">
      <dt className="text-xs text-muted-foreground">{etiqueta}</dt>
      <dd className="font-mono text-2xl font-semibold leading-none text-foreground tabular-ledger" translate="no">
        {valor}
      </dd>
    </div>
  );
}

const LOGO_VIVA_1A = "/logos/LogoViva1aIPS.png";

interface BotonEmpresaProps
  extends Omit<
    ComponentProps<"button">,
    "children" | "className" | "disabled" | "aria-label" | "type"
  > {
  empresa: Empresa;
}

const BotonEmpresa = forwardRef<HTMLButtonElement, BotonEmpresaProps>(
  ({ empresa, ...props }, ref) => {
    if (empresa.activa) {
      return (
        <button
          ref={ref}
          type="button"
          aria-label={`${empresa.nombre}, ver información`}
          {...props}
          className="flex h-full min-h-[76px] w-full items-center justify-center rounded-full border border-border bg-white px-4 py-3 transition-[transform,border-color,background-color,box-shadow] duration-200 ease-out hover:border-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.99] aria-expanded:scale-[1.02] aria-expanded:border-primary aria-expanded:shadow-[0_0_0_4px_var(--accent-container)]"
        >
          <img
            data-testid="logo-viva"
            src={LOGO_VIVA_1A}
            alt=""
            aria-hidden="true"
            width={236}
            height={62}
            className="h-11 w-auto max-w-full object-contain md:h-12"
          />
        </button>
      );
    }

    return (
      <button
        ref={ref}
        type="button"
        disabled
        aria-label={`${empresa.nombre}, próximamente`}
        {...props}
        className="flex h-full min-h-[76px] w-full cursor-not-allowed items-center gap-3 rounded-full border border-border bg-muted px-4 py-3 text-left text-muted-foreground transition-[border-color,background-color] duration-120 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground"
        >
          <Icono nombre="apartment" />
        </span>

        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-sm font-semibold text-foreground" translate="no">
            {empresa.nombre}
          </span>
          <span className="text-xs leading-tight text-muted-foreground">Próximamente</span>
        </span>
      </button>
    );
  }
);

BotonEmpresa.displayName = "BotonEmpresa";

function TarjetaVivaActiva({ empresa }: { empresa: Empresa }) {
  const resumen: ResumenEmpresa | null = empresa.resumen;
  const sinCargas = !resumen || resumen.totalVersiones === 0;

  return (
    <Card className="rounded-md border-0">
      <CardHeader className="gap-0">
        <div className="flex items-start justify-between gap-3">
          {sinCargas ? (
            <span />
          ) : (
            <div className="flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Versión actual</span>
              <span
                className="font-mono text-xl font-semibold leading-none text-foreground tabular-ledger"
                translate="no"
              >
                {resumen.versionVigente ?? "Sin cargas"}
              </span>
            </div>
          )}
          <div className="flex shrink-0 items-center gap-1">
            <PopoverClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Cerrar resumen"
              >
                <Icono nombre="close" />
              </Button>
            </PopoverClose>
          </div>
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
                <Icono nombre="lock" data-icon="inline-start" />
                Cargar Excel
              </Button>
            </div>
          </div>
        ) : (
          <>
            <Separator />
            <dl className="grid grid-cols-3 gap-3">
              <MetricaResumen etiqueta="Hojas" valor={resumen.totalHojas} />
              <MetricaResumen etiqueta="Registros" valor={resumen.totalRegistros} />
              <MetricaResumen etiqueta="Versiones" valor={resumen.totalVersiones} />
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
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3 lg:gap-4">
        {[0, 1, 2, 3, 4].map((item) => (
          <Skeleton key={item} className="h-[76px] w-full rounded-full bg-muted" />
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
      <section className="animar-identidad flex flex-col gap-4 border-b border-border pb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <MarcaGrupo1a />
          <div className="flex flex-col gap-2">
            <h1
              className="font-display text-[28px] leading-[34px] font-semibold tracking-[-0.3px] text-foreground md:text-4xl md:leading-[42px] md:tracking-[-0.5px]"
              translate="no"
            >
              Estructura Financiera Grupo1A
            </h1>
            <p className="max-w-[70ch] text-sm text-muted-foreground">
              Consulta las hojas de estructura financiera por empresa y versión.
            </p>
          </div>
        </div>
      </section>

      {isPending && <ContenidoCargando />}

      {isError && (
        <Alert variant="destructive" className="animar-identidad-3">
          <Icono nombre="warning" />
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
            <h2 className="font-display text-2xl font-semibold text-foreground">Empresas</h2>
            {!empresaExpandida && activa && (
              <p className="text-sm text-muted-foreground">
                Selecciona Viva1A para ver su resumen y explorar la estructura.
              </p>
            )}
          </div>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] items-stretch gap-3 lg:gap-4">
            {ordenadas.map((empresa) => {
              if (empresa.activa) {
                return (
                  <Popover
                    key={empresa.slug}
                    open={empresaExpandida === empresa.slug}
                    onOpenChange={(abierto) =>
                      setEmpresaExpandida(abierto ? empresa.slug : null)
                    }
                  >
                    <PopoverTrigger asChild>
                      <BotonEmpresa empresa={empresa} />
                    </PopoverTrigger>
                    <PopoverContent
                      side="bottom"
                      align="start"
                      sideOffset={10}
                      collisionPadding={16}
                      aria-label={`Resumen de ${empresa.nombre}`}
                      className="max-h-[min(70vh,560px)] w-[min(calc(100vw-2rem),420px)] overflow-y-auto p-0"
                    >
                      <TarjetaVivaActiva empresa={empresa} />
                    </PopoverContent>
                  </Popover>
                );
              }

              return (
                <BotonEmpresa key={empresa.slug} empresa={empresa} />
              );
            })}
          </div>
        </section>
      )}
    </AppShell>
  );
}
