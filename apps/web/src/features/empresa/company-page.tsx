import { useCallback, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { TituloEmpresa } from "@/components/identidad/titulo-empresa";
import { AppShell } from "@/components/layout/app-shell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Icono } from "@/components/ui/icono";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  obtenerHistorial,
  obtenerHojasEmpresa,
  obtenerResumenEmpresa,
  type EmpresaResumenDetalle,
  type HojaCatalogo,
  type ItemHistorial
} from "./api";
import { formatearFechaBogota, formatearFechaHoraBogota } from "./format";
import { HistoryPanel } from "./history-panel";
import { SheetViewer, type FiltrosUrl } from "./sheet-viewer";

type CambiosUrl = Record<string, string | undefined>;

function leerFiltros(params: URLSearchParams): FiltrosUrl {
  const leer = (clave: string): string | undefined => {
    const valor = params.get(clave);
    return valor === null || valor.length === 0 ? undefined : valor;
  };
  return {
    hoja: leer("hoja"),
    version: leer("version"),
    q: leer("q"),
    sucursal: leer("sucursal"),
    proyecto: leer("proyecto"),
    area: leer("area"),
    centro: leer("centro"),
    regional: leer("regional"),
    zonal: leer("zonal"),
    asegurador: leer("asegurador"),
    seccion: leer("seccion"),
    porcentajeMin: leer("porcentajeMin"),
    porcentajeMax: leer("porcentajeMax"),
    page: leer("page"),
    pageSize: leer("pageSize"),
    orden: leer("orden")
  };
}

function BadgeEstadoHistorial({ estado }: { estado: string }) {
  return (
    <Badge variant={estado === "vigente" ? "success" : "warning"}>
      {estado === "vigente" ? "Actual" : "Reemplazada"}
    </Badge>
  );
}

function ResumenEmpresaCard({ resumen }: { resumen: EmpresaResumenDetalle }) {
  const items: Array<[string, string | number]> = [
    ["Versión actual", resumen.versionVigente ?? "Sin cargas"],
    ["Total versiones", resumen.totalVersiones],
    ["Hojas en versión actual", resumen.hojas],
    ["Registros en versión actual", resumen.totalRegistrosVersionVigente]
  ];

  return (
    <Card className="border-border border-l-2 border-l-primary">
      <CardContent className="flex flex-col gap-3 p-4">
        <dl className="grid grid-cols-1 gap-x-8 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(([etiqueta, valor]) => (
            <div key={etiqueta} className="flex items-baseline justify-between gap-3 text-sm">
              <dt className="text-muted-foreground">{etiqueta}</dt>
              <dd className="font-mono font-medium tabular-ledger" translate="no">
                {valor}
              </dd>
            </div>
          ))}
        </dl>
        {resumen.ultimaCarga && (
          <>
            <Separator />
            <p className="text-xs text-muted-foreground">
              Última carga{" "}
              <span className="font-mono font-medium text-foreground tabular-ledger">
                {resumen.ultimaCarga.idCarga}
              </span>{" "}
              · {formatearFechaHoraBogota(resumen.ultimaCarga.fechaCarga)} ·{" "}
              {resumen.ultimaCarga.usuarioNombre}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function SelectorHojas({
  hojas,
  versionVigente,
  seleccionada,
  onSeleccionar
}: {
  hojas: HojaCatalogo[];
  versionVigente: string | null;
  seleccionada: string | undefined;
  onSeleccionar: (slug: string) => void;
}) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby="titulo-hojas">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 id="titulo-hojas" className="font-display text-2xl font-semibold text-foreground">
            Hojas de la estructura
          </h2>
          <p className="text-sm text-muted-foreground">
            Selecciona una hoja para consultar su tabla y filtrar por versión.
          </p>
        </div>
        {versionVigente && (
          <Badge variant="success" className="font-mono tabular-ledger" translate="no">
            Versión actual {versionVigente}
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {hojas.map((hoja) => {
          const activa = hoja.slug === seleccionada;
          const sinDatos = !hoja.existeEnVersionVigente;
          return (
            <button
              key={hoja.slug}
              type="button"
              aria-pressed={activa}
              onClick={() => onSeleccionar(hoja.slug)}
              className={cn(
                "flex flex-col gap-2 rounded-md border p-4 text-left transition-colors duration-120 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                activa
                  ? "border-success bg-secondary"
                  : "border-border bg-card hover:border-primary/40 hover:bg-muted/60"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-muted-foreground tabular-ledger">
                  {String(hoja.orden).padStart(2, "0")}
                </span>
                {activa && <Badge variant="success">Hoja abierta</Badge>}
              </div>
              <span className="font-display text-base font-semibold text-foreground">
                {hoja.etiqueta}
              </span>
              <span className="text-xs text-muted-foreground">
                {sinDatos
                  ? `Sin datos en ${versionVigente ?? "la versión actual"}`
                  : `${hoja.registrosVersionVigente} registros`}
              </span>
              <span className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-muted-foreground tabular-ledger" translate="no">
                  {hoja.ultimaVersion ?? "Sin versión"}
                </span>
                <span className="inline-flex items-center gap-0.5 text-xs font-medium text-primary">
                  {activa ? "Ver tabla" : "Ver hoja"}
                  <Icono nombre="chevron_right" className="text-[16px]" />
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function HistorialRecienteCard({
  items,
  cargando,
  onVerTodo
}: {
  items: ItemHistorial[];
  cargando: boolean;
  onVerTodo: () => void;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-wrap flex-row items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle className="font-display text-lg font-semibold">Historial reciente</CardTitle>
          <CardDescription>Últimas cargas registradas para esta empresa.</CardDescription>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onVerTodo}>
          Ver todo
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {cargando && (
          <div className="flex flex-col gap-2" role="status" aria-label="Cargando historial reciente">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-4/5" />
          </div>
        )}
        {!cargando && items.length === 0 && (
          <p className="text-sm text-muted-foreground">Aún no hay cargas registradas.</p>
        )}
        {!cargando &&
          items.map((item) => (
            <div
              key={item.idCarga}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2 last:border-0 last:pb-0"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="font-mono text-xs font-medium tabular-ledger">
                  {item.idCarga}
                </span>
                <span className="font-mono text-xs text-muted-foreground tabular-ledger">
                  {item.version}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {formatearFechaBogota(item.fechaCarga)}
                </span>
              </div>
              <BadgeEstadoHistorial estado={item.estado} />
            </div>
          ))}
      </CardContent>
    </Card>
  );
}

function ContenidoEmpresa({
  slug,
  empresaNombre,
  hojaSeleccionada,
  filtros,
  onCambiar,
  onAbrirHistorial
}: {
  slug: string;
  empresaNombre: string;
  hojaSeleccionada: HojaCatalogo | undefined;
  filtros: FiltrosUrl;
  onCambiar: (cambios: CambiosUrl, reemplazar?: boolean) => void;
  onAbrirHistorial: () => void;
}) {
  const historialQuery = useQuery({
    queryKey: ["empresa", slug, "historial-reciente"],
    queryFn: () => obtenerHistorial(slug, { page: 1, pageSize: 5, estado: "todas" })
  });

  if (hojaSeleccionada) {
    return (
      <SheetViewer
        slugEmpresa={slug}
        hoja={hojaSeleccionada}
        filtros={filtros}
        onCambiar={onCambiar}
      />
    );
  }

  if (filtros.hoja) {
    return (
      <Empty className="border border-dashed border-border bg-card py-10">
        <EmptyHeader>
          <EmptyTitle>Hoja no encontrada</EmptyTitle>
          <EmptyDescription>
            La hoja solicitada no pertenece al catálogo activo de {empresaNombre}.
          </EmptyDescription>
        </EmptyHeader>
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() => onCambiar({ hoja: undefined, page: undefined }, false)}
          >
            Limpiar selección
          </Button>
        </div>
      </Empty>
    );
  }

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.05fr_0.95fr]">
      <Card className="bg-muted/40">
        <CardContent className="flex flex-col items-start gap-3 p-6">
          <span className="flex size-10 items-center justify-center rounded-md bg-accent-container text-primary">
            <Icono nombre="table_view" />
          </span>
          <h2 className="font-display text-2xl font-semibold text-foreground">
            Selecciona una hoja
          </h2>
          <p className="max-w-[55ch] text-sm text-muted-foreground">
            Elige una de las hojas de arriba para ver su tabla contable, filtrar por sucursal,
            proyecto, área o versión, y consultar el detalle de cada fila.
          </p>
        </CardContent>
      </Card>
      <HistorialRecienteCard
        items={historialQuery.data?.items ?? []}
        cargando={historialQuery.isPending}
        onVerTodo={onAbrirHistorial}
      />
    </div>
  );
}

export function CompanyPage() {
  const { slugEmpresa = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [historialAbierto, setHistorialAbierto] = useState(false);
  const focoHistorial = useRef<HTMLElement | null>(null);

  const abrirHistorial = useCallback(() => {
    focoHistorial.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setHistorialAbierto(true);
  }, []);

  const restaurarFocoHistorial = useCallback((evento: Event) => {
    evento.preventDefault();
    focoHistorial.current?.focus();
    focoHistorial.current = null;
  }, []);

  const resumenQuery = useQuery({
    queryKey: ["empresa", slugEmpresa, "resumen"],
    queryFn: () => obtenerResumenEmpresa(slugEmpresa),
    enabled: Boolean(slugEmpresa),
    retry: false
  });

  const hojasQuery = useQuery({
    queryKey: ["empresa", slugEmpresa, "hojas"],
    queryFn: () => obtenerHojasEmpresa(slugEmpresa),
    enabled: Boolean(slugEmpresa),
    retry: false
  });

  const onCambiar = useCallback(
    (cambios: CambiosUrl, reemplazar = true) => {
      setSearchParams(
        (previos) => {
          const siguientes = new URLSearchParams(previos);
          for (const [clave, valor] of Object.entries(cambios)) {
            if (valor === undefined || valor.length === 0) siguientes.delete(clave);
            else siguientes.set(clave, valor);
          }
          return siguientes;
        },
        { replace: reemplazar }
      );
    },
    [setSearchParams]
  );

  const filtros = leerFiltros(searchParams);
  const hojas = hojasQuery.data?.hojas ?? [];
  const hojaSeleccionada = filtros.hoja
    ? hojas.find((hoja) => hoja.slug === filtros.hoja)
    : undefined;

  const onSeleccionarHoja = useCallback(
    (slugHoja: string) => {
      onCambiar(
        {
          hoja: slugHoja,
          q: undefined,
          sucursal: undefined,
          proyecto: undefined,
          area: undefined,
          centro: undefined,
          regional: undefined,
          zonal: undefined,
          asegurador: undefined,
          seccion: undefined,
          porcentajeMin: undefined,
          porcentajeMax: undefined,
          page: undefined
        },
        false
      );
    },
    [onCambiar]
  );

  const resumen = resumenQuery.data;
  const nombreEmpresa = resumen?.empresa.nombre ?? hojasQuery.data?.empresa.nombre ?? slugEmpresa;
  const cargando = resumenQuery.isPending || hojasQuery.isPending;
  const error = resumenQuery.error ?? hojasQuery.error;

  return (
    <>
      <AppShell
        encabezadoIzquierda={
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link to="/">Inicio</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{nombreEmpresa}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        }
        encabezadoDerecha={
          <div className="flex w-full flex-wrap items-center gap-2 md:w-auto">
            <Button
              type="button"
              variant="outline"
              className="flex-1 md:flex-none"
              onClick={abrirHistorial}
            >
              <Icono nombre="history" data-icon="inline-start" />
              Historial
            </Button>
            <Button
              type="button"
              variant="outline"
              className="flex-1 md:flex-none"
              disabled
              title="La carga de Excel estará disponible próximamente."
              aria-label="Cargar Excel, próximamente"
            >
              <Icono nombre="lock" data-icon="inline-start" />
              Cargar Excel
              <Badge variant="warning" className="pointer-events-none ml-1">
                Próximamente
              </Badge>
            </Button>
          </div>
        }
      >
        {error && (
          <Alert variant="destructive">
            <Icono nombre="warning" />
            <AlertTitle>No se pudo cargar la información de la empresa</AlertTitle>
            <AlertDescription className="flex flex-col items-start gap-3">
              <span>{error instanceof Error ? error.message : "Error de conexión con la API."}</span>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    void resumenQuery.refetch();
                    void hojasQuery.refetch();
                  }}
                >
                  <Icono nombre="refresh" data-icon="inline-start" />
                  Reintentar
                </Button>
                <Button asChild variant="ghost">
                  <Link to="/">Volver al inicio</Link>
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {cargando && !error && (
          <div className="flex flex-col gap-4" role="status" aria-label="Cargando empresa">
            <Skeleton className="h-9 w-56 bg-muted" />
            <Skeleton className="h-28 w-full" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[0, 1, 2, 3].map((item) => (
                <Skeleton key={item} className="h-28 w-full" />
              ))}
            </div>
          </div>
        )}

        {!cargando && !error && resumen && (
          <>
            <section className="flex flex-col gap-1">
              <h1 className="font-display text-[28px] leading-[34px] font-semibold tracking-[-0.3px] text-foreground md:text-4xl md:leading-[42px] md:tracking-[-0.5px]">
                <TituloEmpresa
                  nombre={resumen.empresa.nombre}
                  slug={slugEmpresa}
                  className="h-9 md:h-11"
                />
              </h1>
              <p className="text-sm text-muted-foreground">
                Estructura financiera por hoja y versión.
              </p>
            </section>

            <ResumenEmpresaCard resumen={resumen} />

            <SelectorHojas
              hojas={hojas}
              versionVigente={resumen.versionVigente}
              seleccionada={filtros.hoja}
              onSeleccionar={onSeleccionarHoja}
            />

            <ContenidoEmpresa
              slug={slugEmpresa}
              empresaNombre={resumen.empresa.nombre}
              hojaSeleccionada={hojaSeleccionada}
              filtros={filtros}
              onCambiar={onCambiar}
              onAbrirHistorial={abrirHistorial}
            />
          </>
        )}
      </AppShell>

      <HistoryPanel
        abierto={historialAbierto}
        onOpenChange={setHistorialAbierto}
        onCloseAutoFocus={restaurarFocoHistorial}
        slug={slugEmpresa}
        empresaNombre={nombreEmpresa}
      />
    </>
  );
}
