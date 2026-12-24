"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ErrorCard } from "@/components/shared/error-card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { QuestionCard } from "./question-card";
import {
  discardCurrentQuestion,
  getRandomQuestion,
  PreferencesNotFoundError,
  recordAnswer,
} from "@/lib/api";
import { getErrorMessage, getErrorStatus } from "@/lib/http";
import type { Difficulty, PracticeQuestion } from "@/lib/types";

type DifficultyFilter = Difficulty | "all";

interface SaveFailure {
  questionId: string;
  optionId: string;
  sessionExpired: boolean;
}

type LoadResult = { question: PracticeQuestion } | { error: string };

const questionErrors = {
  429: "Muitas perguntas geradas em pouco tempo. Aguarde um instante e tente novamente.",
  502: "Não foi possível gerar uma pergunta nova. Tente novamente.",
  503: "A geração de perguntas está indisponível no momento.",
  504: "A geração da pergunta demorou demais. Tente novamente.",
};

const difficultyOptions: { value: DifficultyFilter; label: string }[] = [
  { value: "all", label: "Todas as dificuldades" },
  { value: "easy", label: "Fácil" },
  { value: "medium", label: "Médio" },
  { value: "hard", label: "Difícil" },
];

export function FreeRandomPanel() {
  const router = useRouter();
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("all");
  const [results, setResults] = useState<Partial<Record<DifficultyFilter, LoadResult>>>({});
  const [saveFailure, setSaveFailure] = useState<SaveFailure | null>(null);

  const current = results[difficulty];
  const question = current && "question" in current ? current.question : null;

  const apiDifficulty = difficulty === "all" ? undefined : difficulty;

  useEffect(() => {
    if (current) return;
    getRandomQuestion({ difficulty: apiDifficulty }).then(
      (next) => setResults((prev) => ({ ...prev, [difficulty]: { question: next } })),
      (error: unknown) => {
        if (error instanceof PreferencesNotFoundError) {
          router.replace("/onboarding");
          return;
        }
        const message = getErrorMessage(error, questionErrors);
        setResults((prev) => ({ ...prev, [difficulty]: { error: message } }));
      }
    );
  }, [difficulty, apiDifficulty, current, router]);

  function loadAnother() {
    discardCurrentQuestion(apiDifficulty);
    setResults((prev) => ({ ...prev, [difficulty]: undefined }));
  }

  function saveAnswer(questionId: string, optionId: string) {
    setSaveFailure(null);
    recordAnswer(questionId, optionId).catch((error: unknown) =>
      setSaveFailure({
        questionId,
        optionId,
        sessionExpired: getErrorStatus(error) === 401,
      }),
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-xs uppercase tracking-wider text-muted-foreground">
            Modo livre
          </p>
          <h2 className="text-lg font-semibold">Baseado nas suas preferências</h2>
        </div>
        <Select
          items={difficultyOptions}
          value={difficulty}
          onValueChange={(v) => setDifficulty(v as DifficultyFilter)}
        >
          <SelectTrigger className="w-full sm:w-56">
            <SelectValue placeholder="Dificuldade" />
          </SelectTrigger>
          <SelectContent>
            {difficultyOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {current && "error" in current ? (
        <ErrorCard message={current.error} onRetry={loadAnother} />
      ) : !question ? (
        <div className="space-y-4 rounded-2xl border border-border/70 bg-card p-6 sm:p-8">
          <Skeleton className="h-5 w-32 rounded-full" />
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-2/3" />
          <div className="space-y-2.5 pt-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full rounded-xl" />
            ))}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Skeleton className="h-8 w-28 rounded-full sm:w-44" />
            <Skeleton className="h-8 w-28 rounded-full sm:w-44" />
          </div>
        </div>
      ) : (
        <QuestionCard
          key={question.id}
          question={question}
          onFirstAnswer={(optionId) => saveAnswer(question.id, optionId)}
          onNext={loadAnother}
          notice={
            saveFailure?.questionId === question.id && (
              <SaveFailureNotice
                sessionExpired={saveFailure.sessionExpired}
                onRetry={() => saveAnswer(saveFailure.questionId, saveFailure.optionId)}
              />
            )
          }
        />
      )}
    </div>
  );
}

function SaveFailureNotice({
  sessionExpired,
  onRetry,
}: {
  sessionExpired: boolean;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm"
    >
      {sessionExpired ? (
        <p>Sua sessão expirou e esta resposta não entrou no histórico. Entre de novo para continuar.</p>
      ) : (
        <>
          <p>Não foi possível salvar esta resposta no histórico.</p>
          <Button variant="outline" className="rounded-full" onClick={onRetry}>
            Salvar de novo
          </Button>
        </>
      )}
    </div>
  );
}
