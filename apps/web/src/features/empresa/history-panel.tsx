import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle
} from "@/components/ui/drawer";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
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
import { obtenerHistorial, type ItemHistorial } from "./api";
import { formatearFechaHoraBogota } from "./format";
import { useEsEscritorio } from "./use-es-escritorio";

type EstadoFiltro = "todas" | "vigente" | "reemplazada";

function BadgeEstado({ estado }: { estado: string }) {
  return (
    <Badge variant={estado === "vigente" ? "default" : "secondary"}>
      {estado === "vigente" ? "Vigente" : "Reemplazada"}
    </Badge>
  );
}

function RelacionReemplazo({ item }: { item: ItemHistorial }) {
  if (item.reemplazaA) {
    return (
      <span className="text-xs text-muted-foreground">
        Reemplaza a <span className="font-mono">{item.reemplazaA}</span>
      </span>
    );
  }
  if (item.reemplazadaPor) {
    return (
      <span className="text-xs text-muted-foreground">
        Reemplazada por <span className="font-mono">{item.reemplazadaPor}</span>
      </span>
    );
  }
  return null;
}

function ContenidoHistorial({
  slug,
  estado,
  onEstadoChange
}: {
  slug: string;
  estado: EstadoFiltro;
  onEstadoChange: (estado: EstadoFiltro) => void;
}) {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["empresa", slug, "historial", estado, page],
    queryFn: () => obtenerHistorial(slug, { page, pageSize: 10, estado })
  });

  const manejarEstado = (valor: string) => {
    onEstadoChange(valor as EstadoFiltro);
    setPage(1);
  };

  if (query.isPending) {
    return (
      <div className="flex flex-col gap-3 p-4" role="status" aria-label="Cargando historial">
        <Skeleton className="h-9 w-full bg-secondary" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-4/5" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="p-4">
        <Alert variant="destructive">
          <AlertTriangle className="size-4" aria-hidden="true" />
          <AlertTitle>No se pudo cargar el historial</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            <span>
              {query.error instanceof Error ? query.error.message : "Error de conexión con la API."}
            </span>
            <Button type="button" variant="outline" onClick={() => void query.refetch()}>
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const datos = query.data;
  const items = datos?.items ?? [];
  const paginacion = datos?.paginacion;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-muted-foreground">Filtro por estado</span>
          <Select value={estado} onValueChange={manejarEstado}>
            <SelectTrigger className="w-[180px]" aria-label="Filtrar historial por estado">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="todas">Todas</SelectItem>
                <SelectItem value="vigente">Vigentes</SelectItem>
                <SelectItem value="reemplazada">Reemplazadas</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <span className="font-mono text-xs text-muted-foreground tabular-ledger">
          {paginacion?.total ?? 0} cargas
        </span>
      </div>

      {items.length === 0 ? (
        <Empty className="border border-dashed border-border bg-background py-8">
          <EmptyHeader>
            <EmptyTitle>No hay cargas para este filtro</EmptyTitle>
            <EmptyDescription>Cambia el filtro de estado para ver otras cargas.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="hidden md:block">
            <div className="overflow-x-auto rounded-md border border-border">
              <Table>
                <TableHeader className="bg-muted">
                  <TableRow>
                    <TableHead scope="col">ID carga</TableHead>
                    <TableHead scope="col">Versión</TableHead>
                    <TableHead scope="col">Fecha Bogotá</TableHead>
                    <TableHead scope="col">Usuario</TableHead>
                    <TableHead scope="col">Estado</TableHead>
                    <TableHead scope="col" className="text-right">
                      Registros
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.idCarga}>
                      <TableCell>
                        <div className="flex flex-col gap-0.5">
                          <span className="font-mono text-xs tabular-ledger">{item.idCarga}</span>
                          <RelacionReemplazo item={item} />
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-ledger">
                        {item.version}
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-ledger">
                        {formatearFechaHoraBogota(item.fechaCarga)}
                      </TableCell>
                      <TableCell>
                        <span
                          title={`${item.usuarioCedula} / ${item.usuarioCorreo}`}
                          className="text-sm"
                        >
                          {item.usuarioNombre}
                        </span>
                      </TableCell>
                      <TableCell>
                        <BadgeEstado estado={item.estado} />
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-ledger">
                        {item.totalRegistros}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="flex flex-col gap-3 md:hidden">
            {items.map((item) => (
              <article
                key={item.idCarga}
                className="flex flex-col gap-2 rounded-md border border-border bg-card p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-mono text-xs font-medium tabular-ledger">
                      {item.idCarga}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground tabular-ledger">
                      {item.version} · {formatearFechaHoraBogota(item.fechaCarga)}
                    </span>
                  </div>
                  <BadgeEstado estado={item.estado} />
                </div>
                <div className="text-sm">{item.usuarioNombre}</div>
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <RelacionReemplazo item={item} />
                  <span className="font-mono tabular-ledger">{item.totalRegistros} reg.</span>
                </div>
              </article>
            ))}
          </div>

          {paginacion && paginacion.totalPaginas > 1 && (
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-xs text-muted-foreground tabular-ledger">
                Página {paginacion.page} de {paginacion.totalPaginas}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Página anterior"
                  disabled={paginacion.page <= 1}
                  onClick={() => setPage((valor) => Math.max(1, valor - 1))}
                >
                  <ChevronLeft aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Página siguiente"
                  disabled={paginacion.page >= paginacion.totalPaginas}
                  onClick={() => setPage((valor) => valor + 1)}
                >
                  <ChevronRight aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function HistoryPanel({
  abierto,
  onOpenChange,
  onCloseAutoFocus,
  slug,
  empresaNombre
}: {
  abierto: boolean;
  onOpenChange: (abierto: boolean) => void;
  onCloseAutoFocus?: (evento: Event) => void;
  slug: string;
  empresaNombre: string;
}) {
  const esEscritorio = useEsEscritorio();
  const [estado, setEstado] = useState<EstadoFiltro>("todas");

  if (esEscritorio) {
    return (
      <Sheet open={abierto} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="flex flex-col gap-0 p-0"
          style={{ width: "min(100vw, 760px)", maxWidth: "760px" }}
          onCloseAutoFocus={onCloseAutoFocus}
        >
          <SheetHeader className="border-b border-border p-4">
            <SheetTitle>Historial de cargas - {empresaNombre}</SheetTitle>
            <SheetDescription>
              Cargas vigentes y reemplazadas de la empresa. Cédula y correo se muestran
              enmascarados.
            </SheetDescription>
          </SheetHeader>
          <ContenidoHistorial slug={slug} estado={estado} onEstadoChange={setEstado} />
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Drawer open={abierto} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[88vh]" onCloseAutoFocus={onCloseAutoFocus}>
        <DrawerHeader className="border-b border-border">
          <DrawerTitle>Historial de cargas - {empresaNombre}</DrawerTitle>
          <DrawerDescription>
            Cargas vigentes y reemplazadas. Cédula y correo enmascarados.
          </DrawerDescription>
        </DrawerHeader>
        <ContenidoHistorial slug={slug} estado={estado} onEstadoChange={setEstado} />
      </DrawerContent>
    </Drawer>
  );
}
