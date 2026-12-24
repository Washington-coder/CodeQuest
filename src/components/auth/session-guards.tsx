"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { hasActiveSession, logout } from "@/lib/auth-token";
import { useActiveSession } from "@/lib/use-active-session";

// Os efeitos leem a sessão de novo em vez de usar `session`: ao reexibir uma tela
// que estava escondida, o Next os executa com o valor da última renderização.

/** Telas internas: sem sessão ativa, vai para o login. */
export function RequireSession({ children }: { children: React.ReactNode }) {
  const session = useActiveSession();

  useEffect(() => {
    if (!hasActiveSession()) logout();
  }, [session]);

  return session ? children : null;
}

/** Login e cadastro: com sessão ativa, vai direto para a prática. */
export function RequireGuest({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const session = useActiveSession();

  useEffect(() => {
    if (hasActiveSession()) router.replace("/practice");
  }, [session, router]);

  return session ? null : children;
}
