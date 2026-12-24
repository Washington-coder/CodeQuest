import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Difficulty } from "@/lib/types";

const difficultyLabel: Record<Difficulty, string> = {
  easy: "Fácil",
  medium: "Médio",
  hard: "Difícil",
};

const difficultyClass: Record<Difficulty, string> = {
  easy: "border-accent/40 bg-accent/20 text-accent",
  medium: "border-warning/40 bg-warning/20 text-warning",
  hard: "border-destructive/40 bg-destructive/20 text-destructive",
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <Badge
      className={cn(
        "rounded-full font-display text-[10px] uppercase tracking-wide",
        difficultyClass[difficulty],
      )}
    >
      {difficultyLabel[difficulty]}
    </Badge>
  );
}
