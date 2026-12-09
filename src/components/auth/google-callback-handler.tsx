"use client";

import { useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { hasCompletedOnboarding } from "@/lib/api";
import { saveToken } from "@/lib/auth-token";

// O backend redireciona para a home com ?token=... depois do login com Google.
// Este componente lê o parâmetro, persiste o token e navega para a tela
// autenticada (ou para o onboarding, no primeiro acesso).
export function GoogleCallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const handled = useRef(false);
  const token = searchParams.get("token");

  useEffect(() => {
    if (!token || handled.current) return;
    handled.current = true;
    saveToken(token);
    router.replace(hasCompletedOnboarding() ? "/practice" : "/onboarding");
  }, [token, router]);

  if (!token) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-background/95 backdrop-blur">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">Concluindo seu login...</p>
    </div>
  );
}
