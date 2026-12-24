# UI

- Em qualquer modificação de UI, use sempre as cores do projeto: os tokens definidos em `src/app/globals.css` (`primary`, `accent`, `warning`, `destructive`, `muted` etc.). Não use cores fixas (hex, `rgb`) nem a paleta padrão do Tailwind (ex.: `text-green-500`).
- Os tokens `accent-foreground` e `warning-foreground` são quase pretos e servem só para texto sobre o fundo sólido da mesma cor. Sobre fundo translúcido (ex.: `bg-accent/20`), use `text-accent` ou `text-warning`, senão o texto some no tema escuro.
