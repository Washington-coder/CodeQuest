"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardList } from "lucide-react";
import { ErrorCard } from "@/components/shared/error-card";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getLastPracticeAnswers, getPracticeAnswers } from "@/lib/api";
import { getDailyPerformance } from "@/lib/daily-performance";
import { getErrorMessage } from "@/lib/http";
import type { PracticeAnswer } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AnsweredList } from "./answered-list";
import { PerformanceCharts } from "./performance-charts";

type LoadResult = { answers: PracticeAnswer[] } | { error: string };

/** Gráficos e respostas do modo livre; `children` aparece entre os dois. */
export function HistoryView({ children }: { children: ReactNode }) {
  const [result, setResult] = useState<LoadResult | null>(() => {
    const answers = getLastPracticeAnswers();
    return answers && { answers };
  });
  const [attempt, setAttempt] = useState(0);

  // Roda também ao voltar para a tela, para incluir as respostas mais recentes
  useEffect(() => {
    let cancelled = false;
    getPracticeAnswers().then(
      (answers) => {
        if (!cancelled) setResult({ answers });
      },
      (error: unknown) => {
        if (!cancelled) setResult({ error: getErrorMessage(error) });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const answers = result && "answers" in result ? result.answers : null;

  function handleRetry() {
    setResult(null);
    setAttempt((n) => n + 1);
  }

  if (result && "error" in result) {
    return (
      <>
        <ErrorCard message={result.error} onRetry={handleRetry} />
        {children}
      </>
    );
  }

  if (!answers) {
    return (
      <>
        <div className="grid gap-5 lg:grid-cols-5">
          <Skeleton className="h-80 rounded-2xl lg:col-span-3" />
          <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
        </div>
        {children}
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      </>
    );
  }

  if (answers.length === 0) {
    return (
      <>
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border/70 p-10 text-center">
          <ClipboardList className="h-6 w-6 text-primary" />
          <p className="text-sm text-muted-foreground">
            Você ainda não respondeu nenhuma pergunta no modo livre.
          </p>
          <Link href="/practice" className={cn(buttonVariants(), "rounded-full")}>
            Começar a praticar <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {children}
      </>
    );
  }

  return (
    <>
      <PerformanceCharts
        daily={getDailyPerformance(answers)}
        total={answers.length}
        totalCorrect={answers.filter((a) => a.isCorrect).length}
      />
      {children}
      <AnsweredList answers={answers} />
    </>
  );
}
