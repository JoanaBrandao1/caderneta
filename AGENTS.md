# Caderneta: guia para agentes e colaboradores

Monorepo pnpm + Turborepo. Rode os comandos a partir da raiz.

- `apps/api`: NestJS 12 (ESM: imports relativos terminam em `.js`). Validação com zod via `@Body({ schema })` e `StandardSchemaValidationPipe` global. Prisma 7 com o cliente gerado em `src/generated/prisma` (não versionado; `pnpm --filter api build` gera). Testes com Vitest (`*.spec.ts`).
- `apps/web`: React + Vite + Tailwind 4. Tema em `src/estilos.css`.
- `apps/mobile`: Expo + Expo Router (rotas em `src/app`). Veja `apps/mobile/AGENTS.md`.
- `packages/shared`: schemas zod, tipos e regras puras (dinheiro, parcelas, descrições). Toda regra de negócio usada em mais de um app mora aqui.
- `packages/api-client`: cliente HTTP e hooks do TanStack Query compartilhados entre web e mobile.

Convenções:

- Dinheiro sempre em **centavos** (inteiro). Valor positivo é gasto; negativo é estorno ou crédito.
- Datas de compra são `DATE` (`"2026-12-17"`), sem hora.
- Código e textos de interface em português.
- Toda consulta ao banco filtra por `usuarioId`.

Antes de concluir uma tarefa: `pnpm lint && pnpm typecheck && pnpm test`.
