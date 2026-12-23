import { useEffect, useState } from "react";

export function useEsEscritorio(): boolean {
  const [esEscritorio, setEsEscritorio] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia("(min-width: 768px)").matches;
  });

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const manejarCambio = (evento: MediaQueryListEvent) => setEsEscritorio(evento.matches);
    media.addEventListener("change", manejarCambio);
    return () => media.removeEventListener("change", manejarCambio);
  }, []);

  return esEscritorio;
}
