export function fechaUtcIso(ahora: Date = new Date()): string {
  return ahora.toISOString();
}

export function fechaBogota(ahora: Date = new Date()): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(ahora);

  const valores: Record<string, string> = {};
  for (const parte of partes) {
    if (parte.type !== "literal") valores[parte.type] = parte.value;
  }

  return `${valores.year ?? "0000"}-${valores.month ?? "00"}-${valores.day ?? "00"} ${valores.hour ?? "00"}:${valores.minute ?? "00"}`;
}
