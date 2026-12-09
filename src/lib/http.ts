// Cliente HTTP (axios) do CodeQuest.
// Configure NEXT_PUBLIC_API_URL no .env.local para apontar ao backend.
// Ex.: NEXT_PUBLIC_API_URL=https://api.codequest.app

import axios from "axios";
import { getToken } from "./auth-token";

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
