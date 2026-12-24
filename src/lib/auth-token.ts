// Persistência do token de acesso do CodeQuest.
//
// O backend devolve o token na query string (?token=...) após o callback do
// Google. O frontend guarda esse valor no localStorage e o cliente HTTP
// (src/lib/http.ts) o envia no header Authorization das próximas chamadas.

const TOKEN_KEY = "codequest:token";

export function saveToken(token: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

/** Há um token dentro da validade. Serve só para escolher a tela: quem valida é a API. */
export function hasActiveSession(): boolean {
  const token = getToken();
  if (!token) return false;
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload)) as { exp?: number };
    return exp === undefined || exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

/** Encerra a sessão neste navegador. A API não invalida tokens já emitidos. */
export function logout() {
  localStorage.removeItem(TOKEN_KEY);
  // Recarrega a página de propósito: o Next mantém telas anteriores escondidas na
  // memória, com os dados de quem estava logado.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/login");
}
