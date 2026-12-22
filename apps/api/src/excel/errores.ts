export type CodigoErrorIngesta =
  | "ARCHIVO_REQUERIDO"
  | "ARCHIVO_MUY_GRANDE"
  | "EXTENSION_NO_PERMITIDA"
  | "ARCHIVO_INVALIDO"
  | "VERSION_NO_DETECTADA"
  | "SIN_HOJAS_VALIDAS"
  | "HOJA_INVALIDA";

export class ErrorIngesta extends Error {
  readonly codigo: CodigoErrorIngesta;
  readonly detalles: Record<string, unknown>;

  constructor(
    codigo: CodigoErrorIngesta,
    mensaje: string,
    detalles: Record<string, unknown> = {}
  ) {
    super(mensaje);
    this.name = "ErrorIngesta";
    this.codigo = codigo;
    this.detalles = detalles;
  }
}
