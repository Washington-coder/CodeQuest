// Cliente HTTP (axios) do CodeQuest.
// Configure NEXT_PUBLIC_API_URL no .env para apontar ao backend.
// Ex.: NEXT_PUBLIC_API_URL=http://localhost:3333

import axios from "axios";
import { clearToken, getToken } from "./auth-token";

declare module "axios" {
  export interface AxiosRequestConfig {
    /** false: a própria tela trata o 401, sem ir para o login. */
    redirectOnUnauthorized?: boolean;
  }
}

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "/api",
  headers: { "Content-Type": "application/json" },
  timeout: 10000,
});

apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.set("Authorization", `Bearer ${token}`);
  return config;
});

// Token ausente ou expirado: volta para o login
apiClient.interceptors.response.use(undefined, (error: unknown) => {
  if (
    getErrorStatus(error) === 401 &&
    axios.isAxiosError(error) &&
    error.config?.redirectOnUnauthorized !== false
  ) {
    clearToken();
    window.location.assign("/login");
  }
  return Promise.reject(error);
});

export function getErrorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}

/** Texto para mostrar ao usuário; `byStatus` traduz os status que a tela conhece. */
export function getErrorMessage(
  error: unknown,
  byStatus: Partial<Record<number, string>> = {},
): string {
  if (axios.isAxiosError(error) && !error.response) {
    return error.code === "ECONNABORTED"
      ? "O servidor demorou demais para responder. Tente novamente."
      : "Não foi possível conectar ao servidor. Tente novamente.";
  }
  const status = getErrorStatus(error);
  return (
    (status !== undefined && byStatus[status]) ||
    "Algo deu errado. Tente novamente."
  );
}
