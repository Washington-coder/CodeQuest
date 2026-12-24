import { format, subDays } from "date-fns";
import type { DailyPerformance, PracticeAnswer } from "./types";

const DAYS = 7;
const DATE_FORMAT = "yyyy-MM-dd";

/** Acertos e erros de cada um dos últimos 7 dias, no fuso do usuário. */
export function getDailyPerformance(
  answers: PracticeAnswer[],
): DailyPerformance[] {
  const today = new Date();
  const days = Array.from({ length: DAYS }, (_, i) => ({
    date: format(subDays(today, DAYS - 1 - i), DATE_FORMAT),
    correct: 0,
    incorrect: 0,
  }));
  const byDate = new Map(days.map((day) => [day.date, day]));

  for (const answer of answers) {
    const day = byDate.get(format(new Date(answer.answeredAt), DATE_FORMAT));
    if (!day) continue;
    if (answer.isCorrect) day.correct += 1;
    else day.incorrect += 1;
  }

  return days;
}
