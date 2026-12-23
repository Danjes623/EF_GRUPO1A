import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icono } from "@/components/ui/icono";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from "@/components/ui/command";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle
} from "@/components/ui/drawer";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput
} from "@/components/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  obtenerDetalleRegistro,
  obtenerRegistros,
  obtenerVersionesHoja,
  type DetalleRegistro,
  type FacetaCodigo,
  type FacetaTexto,
  type FacetasRegistros,
  type FiltrosRegistrosQuery,
  type HojaCatalogo,
  type RegistroListado
} from "./api";
import { formatearFechaHoraBogota, formatearPorcentaje } from "./format";
import { useEsEscritorio } from "./use-es-escritorio";

export interface FiltrosUrl {
  hoja?: string;
  version?: string;
  q?: string;
  sucursal?: string;
  proyecto?: string;
  area?: string;
  centro?: string;
  regional?: string;
  zonal?: string;
  asegurador?: string;
  seccion?: string;
  porcentajeMin?: string;
  porcentajeMax?: string;
  page?: string;
  pageSize?: string;
  orden?: string;
}

type CambiosUrl = Record<string, string | undefined>;

interface ColumnaTabla {
  clave: keyof RegistroListado;
  etiqueta: string;
  tipo?: "codigo" | "porcentaje" | "truncable";
}

const COLUMNAS_POR_HOJA: Record<string, ColumnaTabla[]> = {
  regionales: [
    { clave: "codigoSucursal", etiqueta: "Cód. sucursal", tipo: "codigo" },
    { clave: "sucursal", etiqueta: "Sucursal" },
    { clave: "codigoProyecto", etiqueta: "Cód. proyecto", tipo: "codigo" },
    { clave: "proyecto", etiqueta: "Proyecto" },
    { clave: "codigoArea", etiqueta: "Cód. área", tipo: "codigo" },
    { clave: "areaNegocio", etiqueta: "Área de negocio" },
    { clave: "porcentajeEstructura", etiqueta: "% estructura", tipo: "porcentaje" }
  ],
  "proceso-especiales": [
    { clave: "codigoSucursal", etiqueta: "Cód. sucursal", tipo: "codigo" },
    { clave: "sucursal", etiqueta: "Sucursal" },
    { clave: "codigoProyecto", etiqueta: "Cód. proyecto", tipo: "codigo" },
    { clave: "proyecto", etiqueta: "Proyecto" },
    { clave: "codigoArea", etiqueta: "Cód. área", tipo: "codigo" },
    { clave: "areaNegocio", etiqueta: "Área de negocio" },
    { clave: "codigoCentroCostos", etiqueta: "Cód. centro costos", tipo: "codigo" },
    { clave: "nombreCentroCostos", etiqueta: "Nombre centro costos" }
  ],
  "proyectos-marcha": [
    { clave: "codigoSucursal", etiqueta: "Cód. sucursal", tipo: "codigo" },
    { clave: "sucursal", etiqueta: "Sucursal" },
    { clave: "codigoProyecto", etiqueta: "Cód. proyecto", tipo: "codigo" },
    { clave: "proyecto", etiqueta: "Proyecto" },
    { clave: "codigoArea", etiqueta: "Cód. área", tipo: "codigo" },
    { clave: "areaNegocio", etiqueta: "Área de negocio" },
    { clave: "porcentajeEstructura", etiqueta: "% estructura", tipo: "porcentaje" }
  ],
  "cuentas-medicas": [
    { clave: "codigoSucursal", etiqueta: "Cód. sucursal", tipo: "codigo" },
    { clave: "sucursal", etiqueta: "Sucursal" },
    { clave: "codigoProyecto", etiqueta: "Cód. proyecto", tipo: "codigo" },
    { clave: "proyecto", etiqueta: "Proyecto" },
    { clave: "codigoArea", etiqueta: "Cód. área", tipo: "codigo" },
    { clave: "areaNegocio", etiqueta: "Área de negocio" },
    { clave: "regional", etiqueta: "Regional" },
    { clave: "zonal", etiqueta: "Zonal" },
    { clave: "asegurador", etiqueta: "Asegurador" },
    { clave: "observaciones", etiqueta: "Observaciones", tipo: "truncable" }
  ]
};

function columnasParaHoja(slug: string): ColumnaTabla[] {
  return (
    COLUMNAS_POR_HOJA[slug] ?? [
      { clave: "codigoSucursal", etiqueta: "Cód. sucursal", tipo: "codigo" },
      { clave: "sucursal", etiqueta: "Sucursal" },
      { clave: "proyecto", etiqueta: "Proyecto" },
      { clave: "areaNegocio", etiqueta: "Área de negocio" }
    ]
  );
}

function FiltroCombo({
  id,
  etiqueta,
  valor,
  opciones,
  onCambiar
}: {
  id: string;
  etiqueta: string;
  valor: string | undefined;
  opciones: FacetaCodigo[];
  onCambiar: (valor: string | undefined) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const seleccionada = opciones.find((opcion) => opcion.codigo === valor);

  return (
    <Field className="gap-1.5">
      <FieldLabel htmlFor={id}>{etiqueta}</FieldLabel>
      <Popover open={abierto} onOpenChange={setAbierto}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={abierto}
            className="w-full justify-between font-normal"
            disabled={opciones.length === 0}
          >
            <span className="truncate">
              {seleccionada ? `${seleccionada.codigo} · ${seleccionada.nombre}` : "Todos"}
            </span>
            <Icono
              nombre="unfold_more"
              data-icon="inline-end"
              className="text-muted-foreground"
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[320px] p-0" align="start">
          <Command>
            <CommandInput
              aria-label={`Buscar ${etiqueta.toLowerCase()}`}
              placeholder={`Buscar ${etiqueta.toLowerCase()}…`}
            />
            <CommandList>
              <CommandEmpty>Sin coincidencias.</CommandEmpty>
              <CommandGroup>
                <CommandItem
                  value="__todos__"
                  onSelect={() => {
                    onCambiar(undefined);
                    setAbierto(false);
                  }}
                >
                  <Icono
                    nombre="check"
                    className={cn(!valor ? "opacity-100" : "opacity-0")}
                  />
                  Todos
                </CommandItem>
                {opciones.map((opcion) => (
                  <CommandItem
                    key={opcion.codigo}
                    value={`${opcion.codigo} ${opcion.nombre}`}
                    onSelect={() => {
                      onCambiar(opcion.codigo === valor ? undefined : opcion.codigo);
                      setAbierto(false);
                    }}
                  >
                    <Icono
                      nombre="check"
                      className={cn(valor === opcion.codigo ? "opacity-100" : "opacity-0")}
                    />
                    <span className="font-mono text-xs text-muted-foreground">
                      {opcion.codigo}
                    </span>
                    <span className="truncate">{opcion.nombre}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </Field>
  );
}

function FiltroSelect({
  id,
  etiqueta,
  valor,
  opciones,
  onCambiar
}: {
  id: string;
  etiqueta: string;
  valor: string | undefined;
  opciones: FacetaTexto[];
  onCambiar: (valor: string | undefined) => void;
}) {
  return (
    <Field className="gap-1.5">
      <FieldLabel htmlFor={id}>{etiqueta}</FieldLabel>
      <Select
        value={valor ?? "__todos__"}
        onValueChange={(nuevo) => onCambiar(nuevo === "__todos__" ? undefined : nuevo)}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder="Todos" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="__todos__">Todos</SelectItem>
            {opciones.map((opcion) => (
              <SelectItem key={opcion.nombre} value={opcion.nombre}>
                {opcion.nombre}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  );
}

function PanelFiltros({
  idPrefijo,
  hoja,
  facetas,
  filtros,
  onCambiar
}: {
  idPrefijo: string;
  hoja: HojaCatalogo;
  facetas: FacetasRegistros | undefined;
  filtros: FiltrosUrl;
  onCambiar: (cambios: CambiosUrl) => void;
}) {
  const columnas = new Set(hoja.columnasFiltro);
  const tienePorcentaje = columnas.has("porcentaje");
  const tieneCentro = columnas.has("centro_costos");

  return (
    <FieldGroup className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <FiltroCombo
        id={`${idPrefijo}-sucursal`}
        etiqueta="Sucursal"
        valor={filtros.sucursal}
        opciones={facetas?.sucursales ?? []}
        onCambiar={(valor) => onCambiar({ sucursal: valor, page: undefined })}
      />
      <FiltroCombo
        id={`${idPrefijo}-proyecto`}
        etiqueta="Proyecto"
        valor={filtros.proyecto}
        opciones={facetas?.proyectos ?? []}
        onCambiar={(valor) => onCambiar({ proyecto: valor, page: undefined })}
      />
      {columnas.has("area_negocio") && (
        <FiltroCombo
          id={`${idPrefijo}-area`}
          etiqueta="Área de negocio"
          valor={filtros.area}
          opciones={facetas?.areas ?? []}
          onCambiar={(valor) => onCambiar({ area: valor, page: undefined })}
        />
      )}
      {tieneCentro && (
        <FiltroCombo
          id={`${idPrefijo}-centro`}
          etiqueta="Centro de costos"
          valor={filtros.centro}
          opciones={facetas?.centros ?? []}
          onCambiar={(valor) => onCambiar({ centro: valor, page: undefined })}
        />
      )}
      {columnas.has("regional") && (
        <FiltroSelect
          id={`${idPrefijo}-regional`}
          etiqueta="Regional"
          valor={filtros.regional}
          opciones={facetas?.regionales ?? []}
          onCambiar={(valor) => onCambiar({ regional: valor, page: undefined })}
        />
      )}
      {columnas.has("zonal") && (
        <FiltroSelect
          id={`${idPrefijo}-zonal`}
          etiqueta="Zonal"
          valor={filtros.zonal}
          opciones={facetas?.zonales ?? []}
          onCambiar={(valor) => onCambiar({ zonal: valor, page: undefined })}
        />
      )}
      {columnas.has("asegurador") && (
        <FiltroSelect
          id={`${idPrefijo}-asegurador`}
          etiqueta="Asegurador"
          valor={filtros.asegurador}
          opciones={facetas?.aseguradores ?? []}
          onCambiar={(valor) => onCambiar({ asegurador: valor, page: undefined })}
        />
      )}
      {(facetas?.secciones.length ?? 0) > 0 && (
        <FiltroSelect
          id={`${idPrefijo}-seccion`}
          etiqueta="Sección"
          valor={filtros.seccion}
          opciones={facetas?.secciones ?? []}
          onCambiar={(valor) => onCambiar({ seccion: valor, page: undefined })}
        />
      )}
      {tienePorcentaje && (
        <>
          <Field className="gap-1.5">
            <FieldLabel htmlFor={`${idPrefijo}-porcentaje-min`}>% mínimo</FieldLabel>
            <Input
              id={`${idPrefijo}-porcentaje-min`}
              name={`${idPrefijo}-porcentaje-min`}
              type="number"
              min={0}
              max={1}
              step={0.05}
              placeholder="0.00"
              autoComplete="off"
              value={filtros.porcentajeMin ?? ""}
              onChange={(evento) =>
                onCambiar({ porcentajeMin: evento.target.value || undefined, page: undefined })
              }
            />
          </Field>
          <Field className="gap-1.5">
            <FieldLabel htmlFor={`${idPrefijo}-porcentaje-max`}>% máximo</FieldLabel>
            <Input
              id={`${idPrefijo}-porcentaje-max`}
              name={`${idPrefijo}-porcentaje-max`}
              type="number"
              min={0}
              max={1}
              step={0.05}
              placeholder="1.00"
              autoComplete="off"
              value={filtros.porcentajeMax ?? ""}
              onChange={(evento) =>
                onCambiar({ porcentajeMax: evento.target.value || undefined, page: undefined })
              }
            />
          </Field>
        </>
      )}
    </FieldGroup>
  );
}

function ContenidoDetalle({ slug, id }: { slug: string; id: number }) {
  const query = useQuery({
    queryKey: ["empresa", slug, "registro", id],
    queryFn: () => obtenerDetalleRegistro(slug, id)
  });

  if (query.isPending) {
    return (
      <div className="flex flex-col gap-3 p-4" role="status" aria-label="Cargando detalle">
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="p-4">
        <Alert variant="destructive">
          <Icono nombre="warning" />
          <AlertTitle>No se pudo cargar el registro</AlertTitle>
          <AlertDescription>
            {query.error instanceof Error ? query.error.message : "Error de conexión con la API."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const registro: DetalleRegistro = query.data;

  return (
    <div className="flex flex-col gap-4 overflow-y-auto p-4">
      <dl className="grid grid-cols-1 gap-3 text-sm">
        <DatoEtiqueta etiqueta="Sección" valor={registro.seccion} />
        <DatoEtiqueta
          etiqueta="Sucursal"
          valor={registro.sucursal ? `${registro.codigoSucursal ?? ""} ${registro.sucursal}` : registro.codigoSucursal}
        />
        <DatoEtiqueta
          etiqueta="Proyecto"
          valor={registro.proyecto ? `${registro.codigoProyecto ?? ""} ${registro.proyecto}` : registro.codigoProyecto}
        />
        <DatoEtiqueta
          etiqueta="Área de negocio"
          valor={registro.areaNegocio ? `${registro.codigoArea ?? ""} ${registro.areaNegocio}` : registro.codigoArea}
        />
        {registro.porcentajeEstructura !== null && (
          <DatoEtiqueta
            etiqueta="Porcentaje de estructura"
            valor={formatearPorcentaje(registro.porcentajeEstructura)}
            mono
          />
        )}
        {registro.codigoCentroCostos && (
          <DatoEtiqueta
            etiqueta="Centro de costos"
            valor={`${registro.codigoCentroCostos} ${registro.nombreCentroCostos ?? ""}`.trim()}
          />
        )}
        {registro.regional && <DatoEtiqueta etiqueta="Regional" valor={registro.regional} />}
        {registro.zonal && <DatoEtiqueta etiqueta="Zonal" valor={registro.zonal} />}
        {registro.asegurador && <DatoEtiqueta etiqueta="Asegurador" valor={registro.asegurador} />}
        {registro.observaciones && (
          <DatoEtiqueta etiqueta="Observaciones" valor={registro.observaciones} />
        )}
        {registro.notaFila && <DatoEtiqueta etiqueta="Nota de fila" valor={registro.notaFila} />}
        <DatoEtiqueta
          etiqueta="Trazabilidad"
          valor={`Fila Excel ${registro.filaExcel} / ${registro.idCarga} / ${registro.version}`}
          mono
        />
        <DatoEtiqueta
          etiqueta="Fecha de carga"
          valor={formatearFechaHoraBogota(registro.fechaCarga)}
          mono
        />
      </dl>
    </div>
  );
}

function DatoEtiqueta({
  etiqueta,
  valor,
  mono = false
}: {
  etiqueta: string;
  valor: string | null | undefined;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{etiqueta}</dt>
      <dd className={cn("break-words", mono && "font-mono text-xs tabular-ledger")}>
        {valor || "—"}
      </dd>
    </div>
  );
}

function DetailPanel({
  slug,
  id,
  onClose,
  onCloseAutoFocus
}: {
  slug: string;
  id: number | null;
  onClose: () => void;
  onCloseAutoFocus?: (evento: Event) => void;
}) {
  const esEscritorio = useEsEscritorio();

  if (esEscritorio) {
    return (
      <Sheet open={id !== null} onOpenChange={(abierto) => !abierto && onClose()}>
        <SheetContent
          side="right"
          className="flex flex-col gap-0 p-0"
          style={{ width: "min(100vw, 520px)", maxWidth: "520px" }}
          onCloseAutoFocus={onCloseAutoFocus}
        >
          <SheetHeader className="border-b border-border p-4">
            <SheetTitle>Detalle del registro</SheetTitle>
            <SheetDescription>
              Información completa trazada al archivo Excel y la carga actual.
            </SheetDescription>
          </SheetHeader>
          {id !== null && <ContenidoDetalle slug={slug} id={id} />}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Drawer open={id !== null} onOpenChange={(abierto) => !abierto && onClose()}>
      <DrawerContent className="max-h-[88vh]" onCloseAutoFocus={onCloseAutoFocus}>
        <DrawerHeader className="border-b border-border">
          <DrawerTitle>Detalle del registro</DrawerTitle>
          <DrawerDescription>
            Información completa trazada al archivo Excel y la carga actual.
          </DrawerDescription>
        </DrawerHeader>
        {id !== null && <ContenidoDetalle slug={slug} id={id} />}
      </DrawerContent>
    </Drawer>
  );
}

function SkeletonTabla() {
  return (
    <div className="flex flex-col gap-2 p-4" role="status" aria-label="Cargando registros">
      <Skeleton className="h-9 w-full bg-muted" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-11/12" />
      <Skeleton className="h-10 w-4/5" />
    </div>
  );
}

function filtrarFiltrosActivos(filtros: FiltrosUrl): Array<{ clave: keyof FiltrosUrl; valor: string }> {
  const claves: Array<keyof FiltrosUrl> = [
    "q",
    "sucursal",
    "proyecto",
    "area",
    "centro",
    "regional",
    "zonal",
    "asegurador",
    "seccion",
    "porcentajeMin",
    "porcentajeMax"
  ];
  return claves
    .map((clave) => ({ clave, valor: filtros[clave] }))
    .filter((item): item is { clave: keyof FiltrosUrl; valor: string } => Boolean(item.valor));
}

export function SheetViewer({
  slugEmpresa,
  hoja,
  filtros,
  onCambiar
}: {
  slugEmpresa: string;
  hoja: HojaCatalogo;
  filtros: FiltrosUrl;
  onCambiar: (cambios: CambiosUrl, reemplazar?: boolean) => void;
}) {
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
  const [registroId, setRegistroId] = useState<number | null>(null);
  const [avisoFiltros, setAvisoFiltros] = useState<string | null>(null);
  const focoDetalle = useRef<HTMLElement | null>(null);
  const focoFiltros = useRef<HTMLElement | null>(null);
  const ultimoAvisoFiltros = useRef<string | null>(null);
  const qUrl = filtros.q ?? "";
  const [qLocal, setQLocal] = useState(qUrl);

  const abrirDetalle = (id: number, fila: HTMLElement) => {
    focoDetalle.current = fila;
    setRegistroId(id);
  };

  const restaurarFocoDetalle = (evento: Event) => {
    evento.preventDefault();
    focoDetalle.current?.focus();
    focoDetalle.current = null;
  };

  const abrirFiltros = (boton: HTMLElement) => {
    focoFiltros.current = boton;
    setFiltrosAbiertos(true);
  };

  const restaurarFocoFiltros = (evento: Event) => {
    evento.preventDefault();
    focoFiltros.current?.focus();
    focoFiltros.current = null;
  };

  useEffect(() => {
    setQLocal(qUrl);
  }, [qUrl]);

  useEffect(() => {
    const temporizador = window.setTimeout(() => {
      const limpio = qLocal.trim();
      if (limpio !== qUrl) {
        onCambiar({ q: limpio.length > 0 ? limpio : undefined, page: undefined });
      }
    }, 250);
    return () => window.clearTimeout(temporizador);
  }, [qLocal, qUrl, onCambiar]);

  useEffect(() => {
    setRegistroId(null);
  }, [hoja.slug]);

  useEffect(() => {
    if (registroId !== null) return;
    const fila = focoDetalle.current;
    if (!fila) return;
    const temporizador = window.setTimeout(() => {
      fila.focus();
      focoDetalle.current = null;
    }, 250);
    return () => window.clearTimeout(temporizador);
  }, [registroId]);

  const versionesQuery = useQuery({
    queryKey: ["empresa", slugEmpresa, "hoja", hoja.slug, "versiones"],
    queryFn: () => obtenerVersionesHoja(slugEmpresa, hoja.slug)
  });

  const filtrosApi: FiltrosRegistrosQuery = {
    version: filtros.version,
    q: filtros.q,
    sucursal: filtros.sucursal,
    proyecto: filtros.proyecto,
    area: filtros.area,
    centro: filtros.centro,
    regional: filtros.regional,
    zonal: filtros.zonal,
    asegurador: filtros.asegurador,
    seccion: filtros.seccion,
    porcentajeMin: filtros.porcentajeMin,
    porcentajeMax: filtros.porcentajeMax,
    page: Number(filtros.page ?? "1") || 1,
    pageSize: Number(filtros.pageSize ?? "50") || 50,
    orden: filtros.orden ?? "fila_excel"
  };

  const registrosQuery = useQuery({
    queryKey: ["empresa", slugEmpresa, "hoja", hoja.slug, "registros", filtrosApi],
    queryFn: () => obtenerRegistros(slugEmpresa, hoja.slug, filtrosApi),
    placeholderData: (anterior) => anterior
  });

  const versiones = versionesQuery.data?.versiones ?? [];
  const versionActual =
    registrosQuery.data?.version ?? filtros.version ?? versiones[0]?.version ?? "";
  const versionIncluyeHoja =
    versionActual.length > 0 && versiones.some((item) => item.version === versionActual);

  const facetas = registrosQuery.data?.facetas;
  const columnas = columnasParaHoja(hoja.slug);
  const filtrosActivos = filtrarFiltrosActivos(filtros);

  useEffect(() => {
    if (registrosQuery.isPending || registrosQuery.isFetching) return;
    const actual = registrosQuery.data;
    if (!actual) return;
    const versionEsperada = filtros.version ?? versiones[0]?.version ?? actual.version;
    if (actual.version !== versionEsperada) return;

    const facetasActuales = actual.facetas;
    const reglas: Array<{
      clave: keyof FiltrosUrl;
      etiqueta: string;
      valores: string[];
    }> = [
      {
        clave: "sucursal",
        etiqueta: "Sucursal",
        valores: facetasActuales.sucursales.map((opcion) => opcion.codigo)
      },
      {
        clave: "proyecto",
        etiqueta: "Proyecto",
        valores: facetasActuales.proyectos.map((opcion) => opcion.codigo)
      },
      {
        clave: "area",
        etiqueta: "Área",
        valores: facetasActuales.areas.map((opcion) => opcion.codigo)
      },
      {
        clave: "centro",
        etiqueta: "Centro",
        valores: facetasActuales.centros.map((opcion) => opcion.codigo)
      },
      {
        clave: "regional",
        etiqueta: "Regional",
        valores: facetasActuales.regionales.map((opcion) => opcion.nombre)
      },
      {
        clave: "zonal",
        etiqueta: "Zonal",
        valores: facetasActuales.zonales.map((opcion) => opcion.nombre)
      },
      {
        clave: "asegurador",
        etiqueta: "Asegurador",
        valores: facetasActuales.aseguradores.map((opcion) => opcion.nombre)
      },
      {
        clave: "seccion",
        etiqueta: "Sección",
        valores: facetasActuales.secciones.map((opcion) => opcion.nombre)
      }
    ];

    const invalidos = reglas.filter((regla) => {
      const valor = filtros[regla.clave];
      return valor !== undefined && !regla.valores.includes(valor);
    });

    if (invalidos.length === 0) return;

    const firma = `${actual.version ?? "sin-version"}|${invalidos
      .map((regla) => `${regla.clave}=${filtros[regla.clave] ?? ""}`)
      .join(",")}`;
    if (ultimoAvisoFiltros.current === firma) return;
    ultimoAvisoFiltros.current = firma;

    const cambios: CambiosUrl = { page: undefined };
    for (const regla of invalidos) cambios[regla.clave] = undefined;
    onCambiar(cambios, false);
    setAvisoFiltros(
      `Se limpiaron filtros que no existen en ${actual.version ?? "esta versión"}: ${invalidos
        .map((regla) => regla.etiqueta)
        .join(", ")}.`
    );
  }, [filtros, onCambiar, registrosQuery.data, registrosQuery.isFetching, registrosQuery.isPending, versiones]);

  const nombreFiltro = (clave: keyof FiltrosUrl, valor: string): string => {
    if (clave === "sucursal") {
      const item = facetas?.sucursales.find((opcion) => opcion.codigo === valor);
      return item ? `${item.codigo} · ${item.nombre}` : valor;
    }
    if (clave === "proyecto") {
      const item = facetas?.proyectos.find((opcion) => opcion.codigo === valor);
      return item ? `${item.codigo} · ${item.nombre}` : valor;
    }
    if (clave === "area") {
      const item = facetas?.areas.find((opcion) => opcion.codigo === valor);
      return item ? `${item.codigo} · ${item.nombre}` : valor;
    }
    if (clave === "centro") {
      const item = facetas?.centros.find((opcion) => opcion.codigo === valor);
      return item ? `${item.codigo} · ${item.nombre}` : valor;
    }
    if (clave === "porcentajeMin" || clave === "porcentajeMax") {
      const numero = Number(valor);
      return Number.isFinite(numero) ? formatearPorcentaje(numero) : valor;
    }
    return valor;
  };

  const etiquetaFiltro: Record<string, string> = {
    q: "Búsqueda",
    sucursal: "Sucursal",
    proyecto: "Proyecto",
    area: "Área",
    centro: "Centro",
    regional: "Regional",
    zonal: "Zonal",
    asegurador: "Asegurador",
    seccion: "Sección",
    porcentajeMin: "% mín.",
    porcentajeMax: "% máx."
  };

  const limpiarFiltros = () => {
    onCambiar({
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
    });
  };

  const hayFiltros = filtrosActivos.length > 0;
  const data = registrosQuery.data;
  const paginacion = data?.paginacion;
  const registros = data?.registros ?? [];
  const sinRegistros = data !== undefined && (paginacion?.total ?? 0) === 0;

  return (
    <section className="flex flex-col gap-4" aria-label={`Visor de ${hoja.etiqueta}`}>
      <div className="rounded-md border border-border bg-card">
        <div className="flex flex-col gap-4 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="-ml-2 self-start"
                onClick={() =>
                  onCambiar({ hoja: undefined, page: undefined }, false)
                }
              >
                <Icono nombre="arrow_back" data-icon="inline-start" />
                Volver a hojas
              </Button>
              <h2 className="font-display text-2xl font-semibold text-foreground">
                {hoja.etiqueta}
              </h2>
              <p className="font-mono text-xs text-muted-foreground" translate="no">
                {hoja.nombreHoja}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Versión</span>
                <Select
                  value={versionActual || "__vacia__"}
                  onValueChange={(valor) =>
                    onCambiar({ version: valor, page: undefined }, false)
                  }
                  disabled={versiones.length === 0}
                >
                  <SelectTrigger className="w-[210px] font-mono" aria-label="Seleccionar versión">
                    <SelectValue placeholder="Versión" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {versionActual && !versiones.some((v) => v.version === versionActual) && (
                        <SelectItem value={versionActual} className="font-mono">
                          {versionActual} (sin hoja)
                        </SelectItem>
                      )}
                      {versiones.map((item) => (
                        <SelectItem key={item.version} value={item.version} className="font-mono">
                          {item.version} ({item.registros} reg.)
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <Badge variant="outline" className="font-mono tabular-ledger">
                {paginacion?.total ?? 0} registros
              </Badge>
              {registrosQuery.isFetching && !registrosQuery.isPending && (
                <span
                  aria-hidden="true"
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground"
                >
                  <Icono
                    nombre="progress_activity"
                    className="animate-spin text-[16px]"
                  />
                  Actualizando…
                </span>
              )}
            </div>
          </div>

          <Field className="gap-1.5">
            <FieldLabel htmlFor={`buscar-${hoja.slug}`}>Buscar en esta hoja</FieldLabel>
            <InputGroup>
              <InputGroupAddon>
                <Icono nombre="tune" className="text-muted-foreground" />
              </InputGroupAddon>
              <InputGroupInput
                id={`buscar-${hoja.slug}`}
                name="buscar"
                value={qLocal}
                onChange={(evento) => setQLocal(evento.target.value)}
                placeholder="Buscar sede, proyecto, código o texto…"
                autoComplete="off"
              />
              {qLocal.length > 0 && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-sm"
                    aria-label="Limpiar búsqueda"
                    className="size-11 p-0 md:size-8"
                    onClick={() => {
                      setQLocal("");
                      onCambiar({ q: undefined, page: undefined });
                    }}
                  >
                    <Icono nombre="close" />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </InputGroup>
          </Field>

          <div className="hidden md:block">
            <PanelFiltros
              idPrefijo="filtros-desktop"
              hoja={hoja}
              facetas={facetas}
              filtros={filtros}
              onCambiar={(cambios) => onCambiar(cambios)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 md:hidden">
            <Button
              type="button"
              variant="outline"
              onClick={(evento) => abrirFiltros(evento.currentTarget)}
            >
              <Icono nombre="tune" data-icon="inline-start" />
              Filtros
              {filtrosActivos.length > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {filtrosActivos.length}
                </Badge>
              )}
            </Button>
            {hayFiltros && (
              <Button type="button" variant="ghost" onClick={limpiarFiltros}>
                Limpiar filtros
              </Button>
            )}
          </div>

          {hayFiltros && (
            <div className="flex flex-wrap items-center gap-2">
              {filtrosActivos.map((filtro) => (
                <Badge
                  key={filtro.clave}
                  variant="accent"
                  className="h-auto min-h-11 gap-1 overflow-visible py-1 pr-1 md:h-5 md:min-h-0"
                >
                  <span className="text-[11px] text-muted-foreground">
                    {etiquetaFiltro[filtro.clave] ?? filtro.clave}:
                  </span>
                  <span className="max-w-[220px] truncate font-medium">
                    {nombreFiltro(filtro.clave, filtro.valor)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Quitar filtro ${etiquetaFiltro[filtro.clave] ?? filtro.clave}`}
                    onClick={() => onCambiar({ [filtro.clave]: undefined, page: undefined })}
                    className="ml-1 inline-flex size-11 items-center justify-center rounded-sm transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:size-4"
                  >
                    <Icono nombre="close" />
                  </button>
                </Badge>
              ))}
              <Button type="button" variant="ghost" size="sm" onClick={limpiarFiltros}>
                Limpiar filtros
              </Button>
            </div>
          )}
          {avisoFiltros && (
            <p
              role="status"
              className="rounded-md border border-warning/30 bg-warning-container px-3 py-2 text-sm text-on-warning-container"
            >
              {avisoFiltros}
            </p>
          )}
          <p className="sr-only" role="status" aria-live="polite">
            {registrosQuery.isPending
              ? "Cargando registros…"
              : registrosQuery.isError
                ? ""
                : registrosQuery.isFetching
                  ? "Actualizando resultados…"
                  : `${paginacion?.total ?? 0} registros encontrados`}
          </p>
        </div>

        <div className="border-t border-border" aria-busy={registrosQuery.isFetching}>
          {registrosQuery.isPending && <SkeletonTabla />}

          {registrosQuery.isError && (
            <div className="p-4">
              <Alert variant="destructive">
                <Icono nombre="warning" />
                <AlertTitle>No se pudieron cargar los registros</AlertTitle>
                <AlertDescription className="flex flex-col items-start gap-3">
                  <span>
                    {registrosQuery.error instanceof Error
                      ? registrosQuery.error.message
                      : "Error de conexión con la API."}
                  </span>
                  <Button type="button" variant="outline" onClick={() => void registrosQuery.refetch()}>
                    Reintentar
                  </Button>
                </AlertDescription>
              </Alert>
            </div>
          )}

          {!registrosQuery.isPending && !registrosQuery.isError && sinRegistros && (
            <div className="p-4">
              {filtros.version && !versionIncluyeHoja ? (
                <Empty className="border border-dashed border-border bg-background py-8">
                  <EmptyHeader>
                    <EmptyTitle>Esta versión no incluye la hoja {hoja.etiqueta}</EmptyTitle>
                    <EmptyDescription>
                      Selecciona la última versión que contiene esta hoja.
                    </EmptyDescription>
                  </EmptyHeader>
                  {versiones[0] && (
                    <EmptyContent>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => onCambiar({ version: versiones[0]?.version, page: undefined })}
                      >
                        Ver versión {versiones[0].version}
                      </Button>
                    </EmptyContent>
                  )}
                </Empty>
              ) : hayFiltros ? (
                <Empty className="border border-dashed border-border bg-background py-8">
                  <EmptyHeader>
                    <EmptyTitle>No hay registros con estos filtros</EmptyTitle>
                    <EmptyDescription>
                      Ajusta la búsqueda o limpia los filtros activos para ver la hoja completa.
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button type="button" variant="outline" onClick={limpiarFiltros}>
                      Limpiar filtros
                    </Button>
                  </EmptyContent>
                </Empty>
              ) : (
                <Empty className="border border-dashed border-border bg-background py-8">
                  <EmptyHeader>
                    <EmptyTitle>Sin registros en esta versión</EmptyTitle>
                    <EmptyDescription>La hoja no contiene filas de datos en esta versión.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              )}
            </div>
          )}

          {!registrosQuery.isPending && !registrosQuery.isError && registros.length > 0 && (
            <>
              <div
                className={cn(
                  "max-h-[70vh] overflow-auto transition-opacity duration-120",
                  registrosQuery.isFetching && "opacity-60"
                )}
              >
                <Table
                  aria-label={`Tabla de ${hoja.etiqueta}`}
                  className="min-w-max"
                  containerClassName="overflow-visible"
                >
                  <TableHeader className="sticky top-0 z-10 bg-muted">
                    <TableRow>
                      {columnas.map((columna, indice) => (
                        <TableHead
                          key={String(columna.clave)}
                          scope="col"
                          className={cn(
                            "whitespace-nowrap bg-muted",
                            indice === 0 && "max-md:sticky max-md:left-0 max-md:z-20"
                          )}
                        >
                          {columna.etiqueta}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {registros.map((registro, indice) => {
                      const mostrarSeccion =
                        registro.seccion &&
                        (indice === 0 || registro.seccion !== registros[indice - 1]?.seccion);
                      return (
                        <FragmentoFila
                          key={registro.id}
                          registro={registro}
                          columnas={columnas}
                          mostrarSeccion={Boolean(mostrarSeccion)}
                          onAbrir={(fila) => abrirDetalle(registro.id, fila)}
                        />
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              <div className="flex flex-col gap-3 border-t border-border bg-background px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="font-mono text-xs text-muted-foreground tabular-ledger">
                  {paginacion && paginacion.total > 0
                    ? `${(paginacion.page - 1) * paginacion.pageSize + 1}–${Math.min(
                        paginacion.page * paginacion.pageSize,
                        paginacion.total
                      )} de ${paginacion.total} registros`
                    : "0 registros"}
                </span>
                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <Select
                    value={String(filtrosApi.pageSize ?? 50)}
                    onValueChange={(valor) =>
                      onCambiar({ pageSize: valor === "50" ? undefined : valor, page: undefined })
                    }
                  >
                    <SelectTrigger className="w-[100px]" aria-label="Registros por página">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="25">25 / pág.</SelectItem>
                        <SelectItem value="50">50 / pág.</SelectItem>
                        <SelectItem value="100">100 / pág.</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <span
                    className="font-mono text-xs text-muted-foreground tabular-ledger"
                    aria-label={`Página ${paginacion?.page ?? 1} de ${paginacion?.totalPaginas ?? 1}`}
                  >
                    <span className="sm:hidden">
                      {paginacion?.page ?? 1} / {paginacion?.totalPaginas ?? 1}
                    </span>
                    <span className="hidden sm:inline">
                      Página {paginacion?.page ?? 1} de {paginacion?.totalPaginas ?? 1}
                    </span>
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label="Página anterior"
                    disabled={(paginacion?.page ?? 1) <= 1}
                    onClick={() =>
                      onCambiar({
                        page: String(Math.max(1, (paginacion?.page ?? 1) - 1))
                      })
                    }
                  >
                    <Icono nombre="chevron_left" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label="Página siguiente"
                    disabled={(paginacion?.page ?? 1) >= (paginacion?.totalPaginas ?? 1)}
                    onClick={() =>
                      onCambiar({
                        page: String((paginacion?.page ?? 1) + 1)
                      })
                    }
                  >
                    <Icono nombre="chevron_right" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <Drawer open={filtrosAbiertos} onOpenChange={setFiltrosAbiertos}>
        <DrawerContent className="max-h-[88vh]" onCloseAutoFocus={restaurarFocoFiltros}>
          <DrawerHeader className="border-b border-border">
            <DrawerTitle>Filtros de {hoja.etiqueta}</DrawerTitle>
            <DrawerDescription>
              Filtra los registros por los valores disponibles en esta versión.
            </DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto p-4">
            <PanelFiltros
              idPrefijo="filtros-movil"
              hoja={hoja}
              facetas={facetas}
              filtros={filtros}
              onCambiar={(cambios) => onCambiar(cambios)}
            />
          </div>
          <DrawerFooter className="border-t border-border">
            <DrawerClose asChild>
              <Button type="button">Ver resultados</Button>
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      <DetailPanel
        slug={slugEmpresa}
        id={registroId}
        onClose={() => setRegistroId(null)}
        onCloseAutoFocus={restaurarFocoDetalle}
      />
    </section>
  );
}

function FragmentoFila({
  registro,
  columnas,
  mostrarSeccion,
  onAbrir
}: {
  registro: RegistroListado;
  columnas: ColumnaTabla[];
  mostrarSeccion: boolean;
  onAbrir: (fila: HTMLTableRowElement) => void;
}) {
  return (
    <>
      {mostrarSeccion && registro.seccion && (
        <TableRow className="bg-muted hover:bg-muted">
          <TableCell
            colSpan={columnas.length}
            className="py-1.5 text-xs font-semibold text-foreground"
          >
            Sección: {registro.seccion}
          </TableCell>
        </TableRow>
      )}
      <TableRow
        tabIndex={0}
        onClick={(evento) => onAbrir(evento.currentTarget)}
        onKeyDown={(evento) => {
          if (evento.key === "Enter" || evento.key === " ") {
            evento.preventDefault();
            onAbrir(evento.currentTarget);
          }
        }}
        className="group/row h-11 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        {columnas.map((columna, indice) => {
          const valor = registro[columna.clave];
          const clasePrimeraColumna =
            indice === 0 &&
            "bg-card group-hover/row:bg-muted/50 max-md:sticky max-md:left-0 max-md:z-[1] max-md:border-r max-md:border-border";
          if (columna.tipo === "porcentaje") {
            const numero = typeof valor === "number" ? valor : null;
            const ancho = numero === null ? 0 : Math.max(0, Math.min(1, numero)) * 100;
            return (
              <TableCell key={String(columna.clave)} className={cn(clasePrimeraColumna)}>
                <div className="flex items-center justify-end gap-2.5 font-mono text-sm tabular-ledger">
                  <span
                    aria-hidden="true"
                    className="block h-1.5 w-16 overflow-hidden rounded-full bg-muted"
                  >
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${ancho}%` }} />
                  </span>
                  <span className="w-12 text-right">{formatearPorcentaje(numero)}</span>
                </div>
              </TableCell>
            );
          }
          const texto = valor === null || valor === undefined || valor === "" ? "—" : String(valor);
          return (
            <TableCell
              key={String(columna.clave)}
              title={columna.tipo === "truncable" ? texto : undefined}
              className={cn(
                clasePrimeraColumna,
                "group-hover/row:bg-muted/50",
                columna.tipo === "codigo" && "font-mono text-xs tabular-ledger",
                columna.tipo === "truncable" && "max-w-[300px] truncate",
                columna.clave === "nombreCentroCostos" || columna.clave === "sucursal" || columna.clave === "proyecto"
                  ? "max-w-[280px] truncate"
                  : undefined
              )}
            >
              {texto}
            </TableCell>
          );
        })}
      </TableRow>
    </>
  );
}
