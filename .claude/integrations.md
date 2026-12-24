# CodeQuest (frontend): integrações, tipos e contratos

Referência do frontend (Next.js 16 App Router, React 19, TypeScript, Zod 4, axios). O backend fica no projeto irmão `CodeQuestAPI`; o schema do banco e os DTOs do servidor estão em `CodeQuestAPI/.claude/integrations.md`.

Última conferência com o código: 2026-12-24. Se este arquivo divergir do código, vale o código. Atualize este documento junto com qualquer mudança em `src/lib/` ou no contrato da API.

## Estado atual

**Só o login com Google passa pelo backend.** Todo o resto usa os mocks de `src/lib/mock-data.ts`. O cliente HTTP `apiClient` já existe em `src/lib/http.ts`, mas nenhum arquivo o importa.

O frontend não tem banco de dados. A persistência local se resume a duas chaves do `localStorage`:

| Chave                            | Conteúdo                         | Onde                    |
| -------------------------------- | -------------------------------- | ----------------------- |
| `codequest:token`                | JWT da API                       | `src/lib/auth-token.ts` |
| `codequest:onboarding-completed` | `"1"` após concluir o onboarding | `src/lib/api.ts`        |

## Arquivos da camada de dados

| Arquivo                 | Papel                                                         |
| ----------------------- | ------------------------------------------------------------- |
| `src/lib/api.ts`        | funções que a UI chama; ponto único para trocar mock por API  |
| `src/lib/http.ts`       | `apiClient` (axios): timeout de 10 s e header `Authorization` |
| `src/lib/auth-token.ts` | `saveToken`, `getToken`, `clearToken`                         |
| `src/lib/schemas.ts`    | schemas Zod                                                   |
| `src/lib/types.ts`      | tipos de domínio                                              |
| `src/lib/mock-data.ts`  | dados simulados e opções do onboarding                        |

## Funções de `src/lib/api.ts`

| Função                                     | Hoje                 | Endpoint na API             | Usada em                                   |
| ------------------------------------------ | -------------------- | --------------------------- | ------------------------------------------ |
| `loginWithEmail(email, password)`          | mock                 | `POST /auth/login`          | `/login`                                   |
| `registerWithEmail(name, email, password)` | mock                 | `POST /users`               | `/register`                                |
| `loginWithGoogle()`                        | **real**             | `GET /auth/google/callback` | `/login`, `/register`                      |
| `hasCompletedOnboarding()`                 | `localStorage`       | não existe                  | login, callback, `OnboardingGuard` e fluxo |
| `savePreferences(preferences)`             | mock, `localStorage` | `PUT /users/me/preferences` | `OnboardingFlow`                           |
| `getRandomQuestion({ difficulty? })`       | mock                 | `GET /questions/random`     | `FreeRandomPanel`                          |
| `getQuestionsByIds(ids)`                   | mock                 | não existe                  | `/quizzes/[id]`                            |
| `createQuiz(input)`                        | mock                 | não existe                  | `QuizForm`                                 |
| `listQuizzes()`                            | mock                 | não existe                  | `/practice`, `/quizzes/[id]`               |
| `getDailyPerformance()`                    | mock                 | não existe                  | `/history`                                 |
| `getAnsweredHistory()`                     | mock                 | não existe                  | `/history`, `/report`                      |
| `getQuizHistoryEntries()`                  | mock                 | não existe                  | `/history`, `/report`                      |
| `getTeamMembers()`                         | mock                 | não existe                  | `/users`                                   |
| `getCurrentUser()`                         | mock                 | não existe                  | ninguém; a `Navbar` importa o mock direto  |

O comentário em `registerWithEmail` cita `POST /auth/register`, mas a rota real é `POST /users`.

## Login com Google

1. `loginWithGoogle()` redireciona para `accounts.google.com` com `scope=openid email profile`.
2. O Google devolve o `code` para `/auth/google/callback` **da API**.
3. A API redireciona para `/?token=<jwt>`.
4. `GoogleCallbackHandler`, na landing page, salva o token e navega para `/practice` ou `/onboarding`.

## Variáveis de ambiente

| Variável                          | Obrigatória   | Observação                                             |
| --------------------------------- | ------------- | ------------------------------------------------------ |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID`    | para o Google | mesmo client da API                                    |
| `NEXT_PUBLIC_GOOGLE_REDIRECT_URI` | para o Google | idêntica à `GOOGLE_REDIRECT_URI` da API                |
| `NEXT_PUBLIC_API_URL`             | ao usar a API | **não está no `.env`**; local: `http://localhost:3333` |

Sem `NEXT_PUBLIC_API_URL`, o `apiClient` usa `/api`, que não existe neste projeto. Variáveis `NEXT_PUBLIC_*` ficam visíveis no navegador: nunca coloque segredos nelas.

## Tipos de domínio (`src/lib/types.ts`)

```ts
type Difficulty = "easy" | "medium" | "hard";
type QuestionType = "multiple-choice" | "open-ended";
type QuestionMode = "free-random" | "quiz";
type QuestionCategory =
  | "javascript"
  | "typescript"
  | "python"
  | "react"
  | "node"
  | "sql"
  | "algorithms"
  | "css";

interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: "admin" | "member";
  level: number;
  xp: number;
  streakDays: number;
  createdAt: string; // ISO 8601
}

interface QuestionOption {
  id: string;
  label: string;
}

interface Question {
  id: string;
  prompt: string;
  type: QuestionType;
  category: QuestionCategory;
  difficulty: Difficulty;
  options?: QuestionOption[]; // ausente em dissertativas
  correctOptionId?: string; // ausente em dissertativas
  explanation: string;
}

interface Quiz {
  id: string;
  name: string;
  description?: string;
  difficulty: Difficulty;
  includeOpenEnded: boolean;
  customPrompt?: string;
  categories: QuestionCategory[];
  questionIds: string[];
  createdAt: string;
}

interface AnsweredQuestion {
  id: string;
  questionId: string;
  question: Question;
  selectedOptionId?: string;
  isCorrect: boolean;
  answeredAt: string;
  mode: "free-random" | "quiz";
  quizId?: string;
}

interface QuizHistoryEntry {
  quiz: Quiz;
  answers: AnsweredQuestion[];
  correctCount: number;
  incorrectCount: number;
  successRate: number; // 0 a 100
}

interface DailyPerformance {
  date: string; // YYYY-MM-DD
  correct: number;
  incorrect: number;
}
```

## DTOs de entrada

```ts
// src/lib/schemas.ts, inferido de onboardingPreferencesSchema
type OnboardingPreferences = {
  languages: string[];
  frameworks: string[];
  focus: ("frontend" | "backend" | "fullstack" | "data")[];
  interfaceLanguage: "pt-BR" | "en-US" | "es-ES";
};

// src/lib/api.ts
interface CreateQuizInput {
  name: string;
  difficulty: Difficulty;
  includeOpenEnded: boolean;
  customPrompt?: string; // até 100 caracteres (BR-02), limitado só no formulário
  categories: string[];
  questionCount: number; // 1 a 20, limitado só no formulário
}
```

A regra de senha (BR-01) está em `src/components/auth/password-strength.tsx` e equivale à do backend: mínimo de 8 caracteres, 1 número e 1 caractere especial.

## Diferenças entre os tipos do frontend e da API

### Questão

A API devolve um formato diferente de `Question`. É preciso um adaptador em `getRandomQuestion`:

| API (`GET /questions/random`)    | Frontend (`Question`)       | Conversão                                   |
| -------------------------------- | --------------------------- | ------------------------------------------- |
| `id`                             | `id`                        | igual                                       |
| `statement`                      | `prompt`                    | renomear                                    |
| `options: string[]` (4 itens)    | `options: QuestionOption[]` | gerar um `id` por posição                   |
| `correctIndex: number`           | `correctOptionId: string`   | usar o `id` da opção nessa posição          |
| `explanation`                    | `explanation`               | igual                                       |
| `difficulty`                     | `difficulty`                | igual                                       |
| `language: string` (ex.: `Java`) | `category` (união fechada)  | **sem equivalência direta**; requer decisão |
| `topic: string`                  | não existe                  | adicionar ao tipo ou descartar              |
| não existe                       | `type`                      | sempre `"multiple-choice"`                  |

O onboarding oferece Java, Go, Rust, C# e PHP, que não existem em `QuestionCategory`. Uma saída é trocar `category` por um `string` com a linguagem recebida.

### Usuário

A API devolve só `{ id, name, email }`, e apenas em `POST /users` e `POST /auth/login`. `role`, `level`, `xp`, `streakDays` e `avatarUrl` não existem no banco. `createdAt` existe, mas não é exposto.

### Preferências

O formato é o mesmo, mas a API exige ao menos 1 item em `languages`, `frameworks` e `focus`. O schema do frontend aceita listas vazias; quem impede isso hoje é o botão do `OnboardingFlow`.

### Cadastro

`POST /users` não devolve token, enquanto o mock devolve. Depois do cadastro é preciso chamar `POST /auth/login` para obter o JWT exigido no onboarding.

### Erros

A API responde `{ message: string }` na maioria dos casos. Status a tratar:

| Status       | Situação                                                               |
| ------------ | ---------------------------------------------------------------------- |
| 400          | validação; o corpo pode vir `{}`, então não dependa de `message`       |
| 401          | token ausente ou expirado (padrão de 15 min), ou credenciais inválidas |
| 404          | em `/questions/random`: usuário sem preferências, enviar ao onboarding |
| 409          | e-mail já cadastrado                                                   |
| 429, 502–504 | falha ou limite na geração da questão; oferecer nova tentativa         |

## Pendências para integrar com a API

1. **Liberar `PUT` no CORS da API.** Hoje o navegador bloqueia `PUT /users/me/preferences` no preflight. A correção é no backend.
2. **Definir `NEXT_PUBLIC_API_URL`** no ambiente.
3. **Salvar o token no login por e-mail.** `/login` ignora o retorno de `loginWithEmail`; só o fluxo do Google chama `saveToken`.
4. **Tratar erros nas telas.** Login, cadastro, onboarding, modo livre e criação de quiz não têm `catch`. Se a chamada falhar, a tela fica carregando para sempre.
5. **Revisar o timeout.** O `apiClient` desiste em 10 s, mas a geração de questão pode levar até 60 s na API.
6. **Rever a autenticação em Server Components.** `/history`, `/report`, `/users`, `/quizzes/[id]` e a lista de quizzes em `/practice` buscam dados no servidor, onde `getToken()` retorna `null`. Será preciso usar cookie ou mover a busca para o cliente.
7. **Proteger as rotas por token.** `OnboardingGuard` verifica só a flag do onboarding, não se há login. A flag é do navegador, não do usuário.
8. **Tratar a expiração do token.** Não há interceptor de resposta para 401, e o item "Sair" da `Navbar` não tem ação.
9. **Persistir quizzes.** `createQuiz` não grava o resultado, então o redirecionamento para `/quizzes/<id>` termina em 404.
10. **Persistir respostas.** `QuestionCard` guarda a resposta só em estado local, e a API ainda não tem tabela nem rota para isso.
