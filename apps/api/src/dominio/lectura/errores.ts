export type CodigoErrorLectura =
  | "EMPRESA_NO_ENCONTRADA"
  | "EMPRESA_PROXIMAMENTE"
  | "HOJA_NO_ENCONTRADA"
  | "VERSION_NO_ENCONTRADA"
  | "REGISTRO_NO_ENCONTRADO"
  | "SOLICITUD_INVALIDA";

const ESTADO_HTTP: Record<CodigoErrorLectura, number> = {
  EMPRESA_NO_ENCONTRADA: 404,
  EMPRESA_PROXIMAMENTE: 409,
  HOJA_NO_ENCONTRADA: 404,
  VERSION_NO_ENCONTRADA: 404,
  REGISTRO_NO_ENCONTRADO: 404,
  SOLICITUD_INVALIDA: 400
};

export class ErrorLectura extends Error {
  readonly codigo: CodigoErrorLectura;
  readonly estadoHttp: number;
  readonly detalles: Record<string, unknown>;

  constructor(
    codigo: CodigoErrorLectura,
    mensaje: string,
    detalles: Record<string, unknown> = {}
  ) {
    super(mensaje);
    this.name = "ErrorLectura";
    this.codigo = codigo;
    this.estadoHttp = ESTADO_HTTP[codigo];
    this.detalles = detalles;
  }
}
