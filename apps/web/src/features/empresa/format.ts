export function formatearFechaBogota(fechaIso: string | null | undefined): string {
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

export function formatearFechaHoraBogota(fechaIso: string | null | undefined): string {
  if (!fechaIso) return "Sin fecha";
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) return "Sin fecha";
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  })
    .format(fecha)
    .replace(/\./g, "");
}

export function formatearPorcentaje(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return "—";
  const texto = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 }).format(valor * 100);
  return `${texto} %`;
}
