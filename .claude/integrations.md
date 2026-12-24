# CodeQuest (frontend): integrações, tipos e contratos

Referência do frontend (Next.js 16 App Router, React 19, TypeScript, Zod 4, axios). O backend fica no projeto irmão `CodeQuestAPI`; o schema do banco e os DTOs do servidor estão em `CodeQuestAPI/.claude/integrations.md`.

Última conferência com o código: 2026-12-24. Se este arquivo divergir do código, vale o código. Atualize este documento junto com qualquer mudança em `src/lib/` ou no contrato da API.

## Estado atual

**Login (e-mail e Google), cadastro, preferências, perguntas e respostas do modo livre usam a API.** No histórico, os gráficos e as respostas individuais são reais; a seção de quizzes é mock. Quizzes, relatório e usuários ainda usam os mocks de `src/lib/mock-data.ts`, porque a API não tem esses endpoints.

O frontend não tem banco de dados. A persistência local se resume a duas chaves do `localStorage`:

| Chave                            | Conteúdo                         | Onde                    |
| -------------------------------- | -------------------------------- | ----------------------- |
| `codequest:token`                | JWT da API                       | `src/lib/auth-token.ts` |
| `codequest:onboarding-completed` | `"1"` após concluir o onboarding | `src/lib/api.ts`        |

## Arquivos da camada de dados

| Arquivo                         | Papel                                                                                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/lib/api.ts`                | funções que a UI chama; ponto único para trocar mock por API                                                                                     |
| `src/lib/http.ts`               | `apiClient` (axios): timeout de 10 s, header `Authorization`, 401 volta ao login (exceto com `redirectOnUnauthorized: false`); `getErrorMessage` |
| `src/lib/auth-token.ts`         | `saveToken`, `getToken`, `hasActiveSession`, `logout`                                                                                            |
| `src/lib/use-active-session.ts` | hook `useActiveSession`; reage a login e saída em outras abas                                                                                    |
| `src/lib/schemas.ts`            | schemas Zod                                                                                                                                      |
| `src/lib/types.ts`              | tipos de domínio                                                                                                                                 |
| `src/lib/mock-data.ts`          | dados simulados e opções do onboarding                                                                                                           |
| `src/lib/daily-performance.ts`  | acertos e erros dos últimos 7 dias, calculados no navegador                                                                                      |
| `src/lib/categories.ts`         | nome exibido e chave de comparação de cada linguagem                                                                                             |

## Funções de `src/lib/api.ts`

| Função                                     | Hoje                                           | Endpoint na API                              | Usada em                                   |
| ------------------------------------------ | ---------------------------------------------- | -------------------------------------------- | ------------------------------------------ |
| `loginWithEmail(email, password)`          | **real**; salva o token                        | `POST /auth/login`                           | `/login`                                   |
| `registerWithEmail(name, email, password)` | **real**; cadastra e faz login                 | `POST /users`, `POST /auth/login`            | `/register`                                |
| `loginWithGoogle()`                        | **real**                                       | `GET /auth/google/callback`                  | `/login`, `/register`                      |
| `hasCompletedOnboarding()`                 | `localStorage`                                 | não existe                                   | login, callback, `OnboardingGuard` e fluxo |
| `savePreferences(preferences)`             | **real**; marca o onboarding no `localStorage` | `PUT /users/me/preferences`                  | `OnboardingFlow`                           |
| `getRandomQuestion({ difficulty? })`       | **real**                                       | `GET /questions/random`                      | `FreeRandomPanel`                          |
| `discardCurrentQuestion(difficulty?)`      | memória                                        | nenhum                                       | `FreeRandomPanel`                          |
| `recordAnswer(questionId, optionId)`       | **real**                                       | `POST /questions/:id/answers`                | `FreeRandomPanel`                          |
| `getPracticeAnswers()`                     | **real**                                       | `GET /users/me/answers`                      | `HistoryView`                              |
| `getQuestionsByIds(ids)`                   | mock                                           | não existe                                   | `/quizzes/[id]`                            |
| `createQuiz(input)`                        | mock                                           | não existe                                   | `QuizForm`                                 |
| `listQuizzes()`                            | mock                                           | não existe                                   | `/practice`, `/quizzes/[id]`               |
| `getAnsweredHistory()`                     | mock                                           | não usado: `GET /users/me/answers` já existe | `/report`                                  |
| `getQuizHistoryEntries()`                  | mock                                           | não existe                                   | `/history`, `/report`                      |
| `getTeamMembers()`                         | mock                                           | não existe                                   | `/users`                                   |
| `getCurrentUser()`                         | mock                                           | não existe                                   | ninguém; a `Navbar` importa o mock direto  |

## Perguntas do modo livre

A API marca como vista toda pergunta que entrega e só chama a LLM quando não há mais perguntas salvas que o usuário não viu. Por isso o frontend não pode pedir uma pergunta à toa:

- `getRandomQuestion` guarda em memória a pergunta atual de cada filtro de dificuldade. Trocar de tela, de aba ou de filtro devolve a mesma, sem requisição.
- A próxima requisição só acontece depois de `discardCurrentQuestion`, chamada por "Próxima pergunta". Falhas não ficam guardadas.
- Login e mudança de preferências limpam as perguntas guardadas. Recarregar a página também.
- O `PageTransition` remonta a tela a cada navegação, então esse estado não pode ficar no componente.
- 404 significa usuário sem preferências: a flag do onboarding é apagada e a tela vai para `/onboarding`.

## Respostas e histórico

- `QuestionCard` chama `onFirstAnswer` só na primeira confirmação; "Tentar novamente" não grava. A API também ignora novas respostas à mesma pergunta.
- O modo quiz não grava: as perguntas dele são mocks e não existem na API.
- Se a gravação falha, o card mostra um aviso com "Salvar de novo". Um 401 aqui não leva ao login, para não esconder a explicação.
- `HistoryView` busca as respostas no cliente, porque o token fica no `localStorage`, e busca de novo a cada visita à tela. Enquanto a busca não termina, mostra a última lista carregada (`getLastPracticeAnswers`, em memória, apagada no login e a cada resposta gravada).
- O gráfico cobre os últimos 7 dias no fuso do navegador. A taxa de acerto geral usa todo o histórico.
- A API guarda a linguagem como a LLM escreveu (`javascript`, `JavaScript`). Compare com `getCategoryKey` e exiba com `getCategoryLabel`.

## Sessão

- Sessão ativa é um token presente e dentro da validade, lida do próprio JWT (`hasActiveSession`). Isso só escolhe a tela: quem valida o token é a API.
- `RequireSession` envolve o layout `(app)`: sem sessão, vai para `/login`. `RequireGuest` envolve o layout `(auth)`: com sessão, vai para `/practice`. Os dois ficam em `src/components/auth/session-guards.tsx`.
- Na página inicial, `GuestActions` troca "Entrar" e "Criar conta" por um atalho para a prática.
- Todo fim de sessão ("Sair", 401 ou token vencido) passa por `logout`, que recarrega a página. Não troque por `router.push`: o Next mantém telas anteriores escondidas na memória, com os dados de quem saiu.
- Sair em uma aba encerra a sessão nas outras. A API não invalida tokens já emitidos.

## Login com Google

1. `loginWithGoogle()` redireciona para `accounts.google.com` com `scope=openid email profile`.
2. O Google devolve o `code` para `/auth/google/callback` **da API**.
3. A API redireciona para `/?token=<jwt>`.
4. `GoogleCallbackHandler`, na landing page, salva o token e navega para `/practice` ou `/onboarding`.

## Variáveis de ambiente

| Variável                          | Obrigatória   | Observação                              |
| --------------------------------- | ------------- | --------------------------------------- |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID`    | para o Google | mesmo client da API                     |
| `NEXT_PUBLIC_GOOGLE_REDIRECT_URI` | para o Google | idêntica à `GOOGLE_REDIRECT_URI` da API |
| `NEXT_PUBLIC_API_URL`             | Sim           | local: `http://localhost:3333`          |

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

// Resposta do modo livre, vinda da API
type PracticeAnswer = Omit<AnsweredQuestion, "question"> & {
  question: PracticeQuestion;
};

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

A API devolve um formato diferente. `toPracticeQuestion`, em `src/lib/api.ts`, converte para `PracticeQuestion`:

| API (`GET /questions/random`)    | Frontend (`PracticeQuestion`) | Conversão                          |
| -------------------------------- | ----------------------------- | ---------------------------------- |
| `id`                             | `id`                          | igual                              |
| `statement`                      | `prompt`                      | renomear                           |
| `options: string[]` (4 itens)    | `options: QuestionOption[]`   | `id` é a posição (`"0"` a `"3"`)   |
| `correctIndex: number`           | `correctOptionId: string`     | usar o `id` da opção nessa posição |
| `explanation`                    | `explanation`                 | igual                              |
| `difficulty`                     | `difficulty`                  | igual                              |
| `language: string` (ex.: `Java`) | `category: string`            | renomear                           |
| `topic: string`                  | não existe                    | descartado                         |
| não existe                       | `type`                        | sempre `"multiple-choice"`         |

`PracticeQuestion` é `Question` com `category: string`. O onboarding oferece Java, Go, Rust, C# e PHP, que não existem em `QuestionCategory`.

### Resposta

`getPracticeAnswers` converte cada item de `GET /users/me/answers` para `PracticeAnswer`: `selectedIndex` vira `selectedOptionId` (`"0"` a `"3"`), `question` passa por `toPracticeQuestion` e `mode` é sempre `"free-random"`.

### Usuário

A API devolve só `{ id, name, email }`, e apenas em `POST /users` e `POST /auth/login`. `role`, `level`, `xp`, `streakDays` e `avatarUrl` não existem no banco. `createdAt` existe, mas não é exposto.

### Preferências

O formato é o mesmo, mas a API exige ao menos 1 item em `languages`, `frameworks` e `focus`. O schema do frontend aceita listas vazias; quem impede isso hoje é o botão do `OnboardingFlow`.

### Cadastro

`POST /users` não devolve token. Por isso `registerWithEmail` chama `POST /auth/login` em seguida.

### Erros

A API responde `{ message: string }` na maioria dos casos. As telas traduzem os status com `getErrorMessage`:

| Status       | Situação                                                               |
| ------------ | ---------------------------------------------------------------------- |
| 400          | validação; `message` diz o campo e a regra, em inglês                  |
| 401          | token ausente ou expirado (padrão de 7 dias), ou credenciais inválidas |
| 404          | em `/questions/random`: usuário sem preferências, enviar ao onboarding |
| 409          | e-mail já cadastrado                                                   |
| 429, 502–504 | falha ou limite na geração da questão; oferecer nova tentativa         |

## Pendências para integrar com a API

1. **Rever a autenticação em Server Components.** `/report`, `/users`, `/quizzes/[id]`, a seção de quizzes em `/history` e a lista de quizzes em `/practice` buscam dados no servidor, onde `getToken()` retorna `null`. Será preciso usar cookie ou mover a busca para o cliente.
2. **Ler as preferências da API.** A flag do onboarding é do navegador, não do usuário. Em um navegador novo, quem já tem preferências refaz o onboarding, porque a API não tem rota de leitura.
3. **Mostrar o usuário real na `Navbar`.** Nome, e-mail, nível e ofensiva vêm do mock, e a API não tem `GET /users/me`. "Meu perfil" e "Preferências" não têm ação.
4. **Renovar o token.** Ele expira em 7 dias por padrão e não há refresh: o usuário precisa entrar de novo.
5. **Tratar erros na criação de quiz.** `QuizForm` não tem `catch`.
6. **Persistir quizzes.** `createQuiz` não grava o resultado, então o redirecionamento para `/quizzes/<id>` termina em 404.
7. **Ligar o relatório à API.** `/report` ainda usa `getAnsweredHistory` (mock); as respostas reais já vêm de `getPracticeAnswers`.
8. **Gravar respostas do modo quiz.** Depende de os quizzes existirem na API.
