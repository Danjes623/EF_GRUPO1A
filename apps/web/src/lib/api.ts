export interface ErrorApiDetalle {
  codigo?: string;
  mensaje?: string;
  detalles?: Record<string, unknown>;
}

export class ApiError extends Error {
  readonly codigo: string;
  readonly detalles: Record<string, unknown>;

  constructor(codigo: string, mensaje: string, detalles: Record<string, unknown> = {}) {
    super(mensaje);
    this.name = "ApiError";
    this.codigo = codigo;
    this.detalles = detalles;
  }
}

export async function fetchJson<T>(ruta: string, init?: RequestInit): Promise<T> {
  const respuesta = await fetch(ruta, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.headers ?? {})
    }
  });

  const texto = await respuesta.text();
  let cuerpo: unknown = null;
  if (texto.length > 0) {
    try {
      cuerpo = JSON.parse(texto);
    } catch {
      cuerpo = null;
    }
  }

  if (!respuesta.ok) {
    const error = (cuerpo as { error?: ErrorApiDetalle } | null)?.error;
    throw new ApiError(
      error?.codigo ?? "ERROR_API",
      error?.mensaje ?? `No se pudo completar la solicitud (HTTP ${respuesta.status}).`,
      error?.detalles ?? {}
    );
  }

  return cuerpo as T;
}
