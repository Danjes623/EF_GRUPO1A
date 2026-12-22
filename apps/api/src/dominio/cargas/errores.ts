export type CodigoErrorCarga =
  | "EMPRESA_NO_ENCONTRADA"
  | "VERSION_EXISTENTE"
  | "ARCHIVO_DUPLICADO";

export class ErrorCarga extends Error {
  readonly codigo: CodigoErrorCarga;
  readonly detalles: Record<string, unknown>;

  constructor(
    codigo: CodigoErrorCarga,
    mensaje: string,
    detalles: Record<string, unknown> = {}
  ) {
    super(mensaje);
    this.name = "ErrorCarga";
    this.codigo = codigo;
    this.detalles = detalles;
  }
}
