import { languageOptions } from "./mock-data";
import type { QuestionCategory } from "./types";

const categoryLabels: Record<QuestionCategory, string> = {
  javascript: "JavaScript",
  typescript: "TypeScript",
  python: "Python",
  react: "React",
  node: "Node.js",
  sql: "SQL",
  algorithms: "Algoritmos",
  css: "CSS",
};

const labels: Record<string, string> = {
  ...Object.fromEntries(languageOptions.map((l) => [l.toLowerCase(), l])),
  ...categoryLabels,
};

/** A API guarda a linguagem como a LLM escreveu ("javascript", "JavaScript"): compare por esta chave. */
export function getCategoryKey(category: string) {
  return category.toLowerCase();
}

export function getCategoryLabel(category: string) {
  return labels[getCategoryKey(category)] ?? category;
}
