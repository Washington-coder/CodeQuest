// Camada de acesso a dados do CodeQuest.
//
// Autenticação, preferências, perguntas e respostas do modo livre usam a API
// (src/lib/http.ts). Quizzes, relatório e usuários ainda são mockados (src/lib/mock-data.ts), porque
// a API não tem esses endpoints. Quando existirem, basta trocar a implementação
// de cada função mantendo os parâmetros e tipos de retorno.

import {
  answeredHistory,
  currentUser,
  getQuizHistory,
  questions,
  quizzes,
  teamMembers,
} from "./mock-data";
import type {
  Difficulty,
  OnboardingPreferences,
  PracticeAnswer,
  PracticeQuestion,
  Question,
  QuestionMode,
  Quiz,
} from "./types";
import { saveToken } from "./auth-token";
import { apiClient, getErrorStatus } from "./http";
import { onboardingPreferencesSchema } from "./schemas";

const LATENCY_MS = 350;

function delay<T>(value: T, ms = LATENCY_MS): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

// ---------- Autenticação (RF-01, RF-02, RF-03) ----------

interface LoginResponse {
  token: string;
  user: { id: string; name: string; email: string };
}

export async function loginWithEmail(email: string, password: string) {
  const { data } = await apiClient.post<LoginResponse>(
    "/auth/login",
    { email, password },
    { redirectOnUnauthorized: false }, // aqui o 401 é senha errada
  );
  saveToken(data.token);
  // Podem ser de outro usuário
  currentQuestions.clear();
  lastPracticeAnswers = null;
  return data;
}

export async function registerWithEmail(
  name: string,
  email: string,
  password: string,
) {
  await apiClient.post("/users", { name, email, password });
  // Conta nova ainda não tem preferências, mesmo que o navegador já tenha feito o onboarding
  clearOnboarding();
  // O cadastro não devolve token
  return loginWithEmail(email, password);
}

export async function loginWithGoogle() {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const redirectUri = process.env.NEXT_PUBLIC_GOOGLE_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    throw new Error(
      "Configure NEXT_PUBLIC_GOOGLE_CLIENT_ID e NEXT_PUBLIC_GOOGLE_REDIRECT_URI no .env.local e reinicie o servidor.",
    );
  }

  const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleAuthUrl.searchParams.set("client_id", clientId);
  googleAuthUrl.searchParams.set("redirect_uri", redirectUri);
  googleAuthUrl.searchParams.set("response_type", "code");
  googleAuthUrl.searchParams.set("scope", "openid email profile");

  window.location.href = googleAuthUrl.toString();
}

// ---------- Onboarding (RF-04) ----------

const ONBOARDING_KEY = "codequest:onboarding-completed";

export function hasCompletedOnboarding() {
  return (
    typeof window !== "undefined" &&
    localStorage.getItem(ONBOARDING_KEY) === "1"
  );
}

function clearOnboarding() {
  localStorage.removeItem(ONBOARDING_KEY);
}

export async function savePreferences(preferences: OnboardingPreferences) {
  const parsed = onboardingPreferencesSchema.parse(preferences);
  const { data } = await apiClient.put<OnboardingPreferences>(
    "/users/me/preferences",
    parsed,
  );
  localStorage.setItem(ONBOARDING_KEY, "1");
  currentQuestions.clear(); // eram das preferências antigas
  return data;
}

// ---------- Perguntas (RF-05, RF-06, RF-13) ----------

interface QuestionResponse {
  id: string;
  statement: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: Difficulty;
  topic: string;
  language: string;
}

/** O usuário não tem preferências salvas na API: precisa passar pelo onboarding. */
export class PreferencesNotFoundError extends Error {
  constructor() {
    super("Preferências não encontradas");
    this.name = "PreferencesNotFoundError";
  }
}

// A API espera até 60 s pela LLM quando precisa gerar uma pergunta nova
const QUESTION_TIMEOUT_MS = 70_000;

function toPracticeQuestion(question: QuestionResponse): PracticeQuestion {
  return {
    id: question.id,
    prompt: question.statement,
    type: "multiple-choice",
    category: question.language,
    difficulty: question.difficulty,
    options: question.options.map((label, index) => ({
      id: String(index),
      label,
    })),
    correctOptionId: String(question.correctIndex),
    explanation: question.explanation,
  };
}

async function fetchRandomQuestion(difficulty?: Difficulty) {
  try {
    const { data } = await apiClient.get<QuestionResponse>(
      "/questions/random",
      { params: { difficulty }, timeout: QUESTION_TIMEOUT_MS },
    );
    return toPracticeQuestion(data);
  } catch (error) {
    if (getErrorStatus(error) === 404) {
      clearOnboarding();
      throw new PreferencesNotFoundError();
    }
    throw error;
  }
}

// Pergunta atual de cada filtro de dificuldade. A API marca como vista toda
// pergunta que entrega, então ela fica guardada aqui até o usuário pedir a
// próxima: trocar de tela, de aba ou de filtro não gera outra requisição.
const currentQuestions = new Map<string, Promise<PracticeQuestion>>();

/** A API entrega primeiro as perguntas salvas que o usuário não viu e só depois gera novas. */
export function getRandomQuestion(filters?: {
  difficulty?: Difficulty;
}): Promise<PracticeQuestion> {
  const key = filters?.difficulty ?? "all";
  const current = currentQuestions.get(key);
  if (current) return current;

  const request = fetchRandomQuestion(filters?.difficulty);
  currentQuestions.set(key, request);
  // Uma falha não pode ficar guardada: a próxima chamada precisa tentar de novo
  request.catch(() => {
    if (currentQuestions.get(key) === request) currentQuestions.delete(key);
  });
  return request;
}

/** Descarta a pergunta atual do filtro; o próximo getRandomQuestion busca outra. */
export function discardCurrentQuestion(difficulty?: Difficulty) {
  currentQuestions.delete(difficulty ?? "all");
}

/**
 * Grava a resposta no histórico. A API guarda só a primeira de cada pergunta
 * e decide se está correta.
 */
export async function recordAnswer(questionId: string, optionId: string) {
  await apiClient.post(
    `/questions/${questionId}/answers`,
    { selectedIndex: Number(optionId) },
    // Ir para o login agora esconderia a explicação que o usuário acabou de abrir
    { redirectOnUnauthorized: false },
  );
  lastPracticeAnswers = null; // ficou desatualizada
}

interface AnswerResponse {
  id: string;
  selectedIndex: number;
  isCorrect: boolean;
  answeredAt: string;
  question: QuestionResponse;
}

let lastPracticeAnswers: PracticeAnswer[] | null = null;

/**
 * Última lista carregada, para o histórico não voltar ao esqueleto quando o
 * PageTransition remonta a tela.
 */
export function getLastPracticeAnswers() {
  return lastPracticeAnswers;
}

/** Respostas do modo livre, da mais recente para a mais antiga. */
export async function getPracticeAnswers(): Promise<PracticeAnswer[]> {
  const { data } = await apiClient.get<AnswerResponse[]>("/users/me/answers");
  lastPracticeAnswers = data.map((answer) => ({
    id: answer.id,
    questionId: answer.question.id,
    question: toPracticeQuestion(answer.question),
    selectedOptionId: String(answer.selectedIndex),
    isCorrect: answer.isCorrect,
    answeredAt: answer.answeredAt,
    mode: "free-random",
  }));
  return lastPracticeAnswers;
}

export async function getQuestionsByIds(ids: string[]): Promise<Question[]> {
  return delay(
    ids.map((id) => questions.find((q) => q.id === id)!).filter(Boolean),
  );
}

// ---------- Quizzes (RF-14, RF-15, RF-16) ----------

export interface CreateQuizInput {
  name: string;
  difficulty: Difficulty;
  includeOpenEnded: boolean;
  customPrompt?: string;
  categories: string[];
  questionCount: number;
}

export async function createQuiz(input: CreateQuizInput): Promise<Quiz> {
  // TODO: substituir por POST /quizzes (geração provavelmente feita por LLM no backend)
  const pool = questions.filter(
    (q) =>
      q.difficulty === input.difficulty &&
      (input.categories.length === 0 ||
        input.categories.includes(q.category)) &&
      (input.includeOpenEnded || q.type !== "open-ended"),
  );
  const selected = pool.slice(0, input.questionCount || pool.length);
  const quiz: Quiz = {
    id: `quiz-${Date.now()}`,
    name: input.name,
    description: input.customPrompt,
    difficulty: input.difficulty,
    includeOpenEnded: input.includeOpenEnded,
    customPrompt: input.customPrompt,
    categories: input.categories as Quiz["categories"],
    questionIds: selected.map((q) => q.id),
    createdAt: new Date().toISOString(),
  };
  return delay(quiz, 900);
}

export async function listQuizzes(): Promise<Quiz[]> {
  return delay(quizzes);
}

// ---------- Histórico & Dashboard (RF-17 a RF-24) ----------

/** Mock, usado só pelo relatório. As respostas reais vêm de getPracticeAnswers. */
export async function getAnsweredHistory() {
  return delay(answeredHistory);
}

export async function getQuizHistoryEntries() {
  return delay(getQuizHistory());
}

// ---------- Usuários ----------

export async function getTeamMembers() {
  return delay(teamMembers);
}

export async function getCurrentUser() {
  return delay(currentUser);
}

export type { QuestionMode };
