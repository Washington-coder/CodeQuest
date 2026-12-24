"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Shuffle } from "lucide-react";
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
import { getRandomQuestion } from "@/lib/api";
import type { Difficulty, Question } from "@/lib/types";

const difficultyOptions: { value: Difficulty | "all"; label: string }[] = [
  { value: "all", label: "Todas as dificuldades" },
  { value: "easy", label: "Fácil" },
  { value: "medium", label: "Médio" },
  { value: "hard", label: "Difícil" },
];

export function FreeRandomPanel() {
  const [difficulty, setDifficulty] = useState<Difficulty | "all">("all");
  const [question, setQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(true);

  const [refreshKey, setRefreshKey] = useState(0);
  const cardRef = useRef<QuestionCardHandle>(null);

  useEffect(() => {
    let cancelled = false;
    getRandomQuestion(difficulty === "all" ? undefined : { difficulty }).then(
      (next) => {
        if (!cancelled) {
          setQuestion(next);
          setLoading(false);
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [difficulty, refreshKey]);

  function handleDifficultyChange(value: Difficulty | "all") {
    setLoading(true);
    setDifficulty(value);
  }

  function handleNext() {
    // Com resposta marcada e não confirmada, o primeiro clique só mostra a explicação
    if (cardRef.current?.confirmPending()) return;
    setLoading(true);
    setRefreshKey((k) => k + 1);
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
          onValueChange={(v) => handleDifficultyChange(v as Difficulty | "all")}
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

      {loading || !question ? (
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
        <Button onClick={handleNext} disabled={loading} className="rounded-full">
          <Shuffle className="h-4 w-4" />
          Próxima pergunta
        </Button>
      </motion.div>
    </div>
  );
}
