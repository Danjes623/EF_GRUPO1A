import { z } from "zod";

export const VERSION_API = "0.1.0";

export const esquemaErrorApi = z.object({
  error: z.object({
    codigo: z.string(),
    mensaje: z.string(),
    detalles: z.record(z.string(), z.unknown()).default({})
  })
});

export type ErrorApi = z.infer<typeof esquemaErrorApi>;
