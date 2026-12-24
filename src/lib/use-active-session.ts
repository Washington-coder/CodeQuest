import { useSyncExternalStore } from "react";
import { hasActiveSession } from "./auth-token";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange); // entrou ou saiu em outra aba
  window.addEventListener("pageshow", onChange); // "Voltar" pode restaurar a página como estava
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("pageshow", onChange);
  };
}

/** null no servidor e na hidratação, quando ainda não dá para ler o localStorage. */
export function useActiveSession(): boolean | null {
  return useSyncExternalStore(subscribe, hasActiveSession, () => null);
}
