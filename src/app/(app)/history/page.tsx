import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { HistoryView } from "@/components/history/history-view";
import { QuizHistorySection } from "@/components/history/quiz-history-section";
import { getQuizHistoryEntries } from "@/lib/api";

export default function HistoryPage() {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          Histórico
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Acompanhe seu desempenho dos últimos 7 dias e revise cada resposta.
        </p>
      </div>

      <HistoryView>
        <Suspense fallback={<Skeleton className="h-36 w-full rounded-2xl" />}>
          <QuizHistoryContent />
        </Suspense>
      </HistoryView>
    </div>
  );
}

async function QuizHistoryContent() {
  const entries = await getQuizHistoryEntries();
  return <QuizHistorySection entries={entries} />;
}
