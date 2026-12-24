"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { VariantProps } from "class-variance-authority";
import { buttonVariants } from "@/components/ui/button";
import { useActiveSession } from "@/lib/use-active-session";
import { cn } from "@/lib/utils";

/** Botões de entrar e criar conta; com sessão ativa, viram um atalho para a prática. */
export function GuestActions({
  sessionLabel,
  size,
  className,
  children,
}: {
  sessionLabel: string;
  size?: VariantProps<typeof buttonVariants>["size"];
  className?: string;
  children: React.ReactNode;
}) {
  const session = useActiveSession();
  if (!session) return children;

  return (
    <Link href="/practice" className={cn(buttonVariants({ size }), "rounded-full", className)}>
      {sessionLabel} <ArrowRight className="h-4 w-4" />
    </Link>
  );
}
