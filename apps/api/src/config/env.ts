import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

export const RAIZ_REPO = fileURLToPath(new URL("../../../../", import.meta.url));

dotenv.config({ path: resolve(RAIZ_REPO, ".env") });

const booleano = z
  .enum(["true", "false"])
  .default("false")
  .transform((valor) => valor === "true");

const esquemaEntorno = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    HOST: z.string().min(1).default("127.0.0.1"),
    WEB_ORIGIN: z.string().url().default("http://localhost:5173"),
    DB_PATH: z.string().default("./data/estructura-financiera.sqlite"),
    ARCHIVOS_DIR: z.string().default("./data/archivos"),
    TMP_DIR: z.string().default("./data/tmp"),
    CARPETA_EXCEL_FUENTE: z.string().default("./ESTRUCTURA FINANCIERA"),
    OTP_VIGENCIA_MINUTOS: z.coerce.number().int().positive().default(10),
    OTP_REENVIO_SEGUNDOS: z.coerce.number().int().positive().default(60),
    OTP_MAX_INTENTOS: z.coerce.number().int().positive().default(5),
    OTP_MAX_SOLICITUDES_HORA: z.coerce.number().int().positive().default(5),
    AUTORIZACION_CARGA_MINUTOS: z.coerce.number().int().positive().default(10),
    CORREO_MODO: z.enum(["log", "smtp"]).default("log"),
    SMTP_HOST: z.string().default(""),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
    SMTP_SECURE: booleano,
    SMTP_USER: z.string().default(""),
    SMTP_PASS: z.string().default(""),
    SMTP_FROM: z
      .string()
      .default("Estructura Financiera <no-responder@grupo1a.local>"),
    MAX_ARCHIVO_MB: z.coerce.number().positive().default(10)
  })
  .superRefine((datos, ctx) => {
    if (datos.NODE_ENV !== "production") return;
    if (datos.CORREO_MODO !== "smtp") {
      ctx.addIssue({
        code: "custom",
        path: ["CORREO_MODO"],
        message: "NODE_ENV=production exige CORREO_MODO=smtp."
      });
    }
    for (const campo of ["SMTP_HOST", "SMTP_USER", "SMTP_PASS", "SMTP_FROM"] as const) {
      if (!datos[campo]) {
        ctx.addIssue({
          code: "custom",
          path: [campo],
          message: `${campo} es obligatorio en produccion.`
        });
      }
    }
  });

const resultado = esquemaEntorno.safeParse(process.env);

if (!resultado.success) {
  const detalle = resultado.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Configuracion invalida: ${detalle}`);
}

const datos = resultado.data;

export const env = {
  nodeEnv: datos.NODE_ENV,
  port: datos.PORT,
  host: datos.HOST,
  webOrigin: datos.WEB_ORIGIN,
  dbPath: resolve(RAIZ_REPO, datos.DB_PATH),
  archivosDir: resolve(RAIZ_REPO, datos.ARCHIVOS_DIR),
  tmpDir: resolve(RAIZ_REPO, datos.TMP_DIR),
  carpetaExcelFuente: resolve(RAIZ_REPO, datos.CARPETA_EXCEL_FUENTE),
  otpVigenciaMinutos: datos.OTP_VIGENCIA_MINUTOS,
  otpReenvioSegundos: datos.OTP_REENVIO_SEGUNDOS,
  otpMaxIntentos: datos.OTP_MAX_INTENTOS,
  otpMaxSolicitudesHora: datos.OTP_MAX_SOLICITUDES_HORA,
  autorizacionCargaMinutos: datos.AUTORIZACION_CARGA_MINUTOS,
  correoModo: datos.CORREO_MODO,
  smtp: {
    host: datos.SMTP_HOST,
    port: datos.SMTP_PORT,
    secure: datos.SMTP_SECURE,
    user: datos.SMTP_USER,
    pass: datos.SMTP_PASS,
    from: datos.SMTP_FROM
  },
  maxArchivoMb: datos.MAX_ARCHIVO_MB
} as const;
