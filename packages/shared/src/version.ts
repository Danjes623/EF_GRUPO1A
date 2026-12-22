const PATRON_VERSION = /(?:^|[^A-Z0-9])V(\d{6})(?:[^0-9]|$)/i;

export interface VersionExtraida {
  version: string;
  versionNum: number;
}

export function extraerVersion(nombreArchivo: string): VersionExtraida | null {
  const coincidencia = PATRON_VERSION.exec(nombreArchivo);
  if (!coincidencia?.[1]) return null;

  const digitos = coincidencia[1];
  return {
    version: `V${digitos}`,
    versionNum: Number(digitos)
  };
}

export function versionNumero(version: string): number | null {
  const coincidencia = /^V(\d{6})$/i.exec(version.trim());
  if (!coincidencia?.[1]) return null;
  return Number(coincidencia[1]);
}
