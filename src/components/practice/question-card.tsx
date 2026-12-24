"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, ChevronLeft, ChevronRight, RotateCcw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { PracticeQuestion } from "@/lib/types";
import { DifficultyBadge } from "./difficulty-badge";

export function QuestionCard({
  question,
  onFirstAnswer,
  onPrevious,
  onNext,
  notice,
}: {
  question: PracticeQuestion;
  /** Chamada só na primeira confirmação, com o id da opção; as novas tentativas não contam. */
  onFirstAnswer?: (optionId: string) => void;
  /** Sem a função, o botão correspondente não aparece. */
  onPrevious?: () => void;
  /** Avança direto, sem confirmar a resposta marcada nem mostrar a correta. */
  onNext?: () => void;
  /** Aviso exibido entre os botões e a explicação. */
  notice?: ReactNode;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [openAnswer, setOpenAnswer] = useState("");

  const isCorrect = selected === question.correctOptionId;
  const hasAnswer =
    question.type === "multiple-choice" ? selected !== null : openAnswer.trim() !== "";

  function handleConfirm() {
    setConfirmed(true);
    if (!answered && selected !== null) onFirstAnswer?.(selected);
    setAnswered(true);
  }

  function handleRetry() {
    setSelected(null);
    setConfirmed(false);
  }

  return (
    <motion.div
      key={question.id}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="rounded-2xl border border-border/70 bg-card p-6 sm:p-8"
    >
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <DifficultyBadge difficulty={question.difficulty} />
        <Badge variant="secondary" className="rounded-full border-border font-display text-[10px] uppercase tracking-wide">
          {question.category}
        </Badge>
        {question.type === "open-ended" && (
          <Badge variant="outline" className="rounded-full font-display text-[10px] uppercase tracking-wide">
            Dissertativa
          </Badge>
        )}
      </div>

      <h2 className="font-display text-lg font-medium leading-relaxed sm:text-xl">
        {question.prompt}
      </h2>

      {question.type === "multiple-choice" ? (
        <div className="mt-6 space-y-2.5">
          {question.options?.map((option) => {
            const isSelected = selected === option.id;
            const isAnswerOption = option.id === question.correctOptionId;
            return (
              <button
                key={option.id}
                type="button"
                disabled={confirmed}
                onClick={() => setSelected(option.id)}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all",
                  !confirmed && isSelected && "border-primary bg-primary/10 text-primary",
                  !confirmed && !isSelected && "border-border bg-background hover:border-primary/40",
                  confirmed && isAnswerOption && "border-accent bg-accent/15 text-accent",
                  confirmed && isSelected && !isAnswerOption && "border-destructive bg-destructive/10 text-destructive",
                  confirmed && !isSelected && !isAnswerOption && "border-border bg-background opacity-60"
                )}
              >
                <span>{option.label}</span>
                {confirmed && isAnswerOption && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                {confirmed && isSelected && !isAnswerOption && <XCircle className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-6">
          <Textarea
            placeholder="Escreva sua resposta..."
            value={openAnswer}
            disabled={confirmed}
            onChange={(e) => setOpenAnswer(e.target.value)}
            rows={4}
          />
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-end gap-2 sm:gap-3">
        {onPrevious && (
          <Button variant="ghost" onClick={onPrevious} className="mr-auto rounded-full">
            <ChevronLeft className="h-4 w-4" />
            <span className="sr-only sm:not-sr-only">Pergunta anterior</span>
          </Button>
        )}
        {!confirmed ? (
          <Button
            onClick={handleConfirm}
            disabled={!hasAnswer}
            className="rounded-full"
          >
            <ResponsiveLabel short="Confirmar" full="Confirmar resposta" />
          </Button>
        ) : (
          <Button variant="outline" onClick={handleRetry} className="rounded-full">
            <RotateCcw className="h-4 w-4" />
            <ResponsiveLabel short="Refazer" full="Tentar novamente" />
          </Button>
        )}
        {/* O destaque passa para "Próxima" depois de confirmar: os dois nunca têm o mesmo estilo */}
        {onNext && (
          <Button
            variant={confirmed ? "default" : "outline"}
            onClick={onNext}
            className="rounded-full"
          >
            <ResponsiveLabel short="Próxima" full="Próxima pergunta" />
            <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>

      {notice}

      <AnimatePresence mode="wait">
        {confirmed && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="mt-5 overflow-hidden"
          >
            <div
              className={cn(
                "rounded-xl border p-4",
                question.type === "open-ended" || isCorrect
                  ? "border-accent/40 bg-accent/10"
                  : "border-destructive/40 bg-destructive/10"
              )}
            >
              <p className="flex items-center gap-2 font-display text-sm font-semibold">
                {question.type === "open-ended" ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-accent" /> Resposta registrada
                  </>
                ) : isCorrect ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-accent" /> Resposta correta!
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 text-destructive" /> Resposta incorreta
                  </>
                )}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">{question.explanation}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/** No celular, os textos completos não cabem lado a lado. */
function ResponsiveLabel({ short, full }: { short: string; full: string }) {
  return (
    <>
      <span className="sm:hidden">{short}</span>
      <span className="hidden sm:inline">{full}</span>
    </>
  );
}
