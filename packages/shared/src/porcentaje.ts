export interface ResultadoPorcentaje {
  valor: number | null;
  fueraDeRango: boolean;
}

function limitar(valor: number): number {
  return Math.min(1, Math.max(0, valor));
}

export function parsearPorcentaje(entrada: unknown): ResultadoPorcentaje {
  if (entrada === null || entrada === undefined) {
    return { valor: null, fueraDeRango: false };
  }

  let numero: number;

  if (typeof entrada === "number") {
    if (!Number.isFinite(entrada)) return { valor: null, fueraDeRango: false };
    numero = entrada;
  } else if (typeof entrada === "string") {
    const original = entrada.trim();
    if (original.length === 0) return { valor: null, fueraDeRango: false };

    const tienePorcentaje = original.includes("%");
    const limpio = original.replace(/%/g, "").replace(/,/g, ".").replace(/\s+/g, "");
    numero = Number(limpio);
    if (!Number.isFinite(numero)) return { valor: null, fueraDeRango: false };
    if (tienePorcentaje) numero /= 100;
  } else {
    return { valor: null, fueraDeRango: false };
  }

  if (numero < 0 || numero > 1) {
    return { valor: limitar(numero), fueraDeRango: true };
  }

  return { valor: numero, fueraDeRango: false };
}

export function formatearPorcentaje(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return "—";
  const porcentaje = valor * 100;
  const texto = new Intl.NumberFormat("es-CO", {
    maximumFractionDigits: 2
  }).format(porcentaje);
  return `${texto} %`;
}
