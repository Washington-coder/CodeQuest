"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { CircleAlert, RotateCcw, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { QuestionCard, type QuestionCardHandle } from "./question-card";
import {
  discardCurrentQuestion,
  getRandomQuestion,
  PreferencesNotFoundError,
} from "@/lib/api";
import { getErrorMessage } from "@/lib/http";
import type { Difficulty, PracticeQuestion } from "@/lib/types";

type DifficultyFilter = Difficulty | "all";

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
  const cardRef = useRef<QuestionCardHandle>(null);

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

  function handleNext() {
    // Com resposta marcada e não confirmada, o primeiro clique só mostra a explicação
    if (cardRef.current?.confirmPending()) return;
    loadAnother();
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
        <div
          role="alert"
          className="flex flex-col items-center gap-4 rounded-2xl border border-destructive/40 bg-destructive/10 p-8 text-center"
        >
          <CircleAlert className="h-6 w-6 text-destructive" />
          <p className="text-sm">{current.error}</p>
          <Button variant="outline" onClick={loadAnother} className="rounded-full">
            <RotateCcw className="h-4 w-4" /> Tentar novamente
          </Button>
        </div>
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
        </div>
      ) : (
        <QuestionCard key={question.id} ref={cardRef} question={question} />
      )}

      <motion.div whileTap={{ scale: 0.97 }} className="flex justify-end">
        <Button onClick={handleNext} disabled={!question} className="rounded-full">
          <Shuffle className="h-4 w-4" />
          Próxima pergunta
        </Button>
      </motion.div>
    </div>
  );
}
