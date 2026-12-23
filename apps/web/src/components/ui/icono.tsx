import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type IconoProps = Omit<ComponentProps<"span">, "children"> & {
  nombre: string;
};

export function Icono({ nombre, className, ...props }: IconoProps) {
  return (
    <span
      data-icono=""
      aria-hidden="true"
      {...props}
      className={cn("icono-material", className)}
    >
      {nombre}
    </span>
  );
}
