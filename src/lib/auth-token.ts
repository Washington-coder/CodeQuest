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

export function clearToken() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
}
