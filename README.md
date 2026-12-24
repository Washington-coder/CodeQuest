# CodeQuest

Plataforma de prática de programação gamificada: responda perguntas no modo livre ou em quizzes customizados, acompanhe seu histórico e evolução.

![Landing page do CodeQuest](public/landing_page.png)

## Getting Started

Create a `.env` file:

```bash
NEXT_PUBLIC_API_URL=http://localhost:3333
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
NEXT_PUBLIC_GOOGLE_REDIRECT_URI=http://localhost:3333/auth/google/callback
```

Start the CodeQuestAPI on port 3333. Login, onboarding and free mode questions depend on it.

Then, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Stack

- [Next.js](https://nextjs.org) (App Router)
- TypeScript
- Tailwind CSS
- Shadcn
- Motion
- Recharts
- ESLint
