# caderneta.

Controle de gastos pessoais a partir do extrato do cartão de crédito. Você importa a fatura (CSV ou OFX). A Caderneta limpa as descrições, identifica parcelas, ignora compras duplicadas e categoriza sozinha o que já aprendeu com você. Depois mostra para onde foi o dinheiro, na web e no celular.

> Projeto de portfólio: monorepo TypeScript de ponta a ponta, com **NestJS**, **React**, **React Native (Expo)** e **PostgreSQL**.

## Stack

| Camada                           | Tecnologias                                                                                                                                   |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **API** (`apps/api`)             | NestJS 12, Prisma 7 + PostgreSQL, BullMQ + Redis (fila de importação), S3/MinIO (arquivos), JWT com refresh token, validação com zod, Swagger |
| **Web** (`apps/web`)             | React 19, Vite, React Router, TanStack Query, Tailwind CSS 4, Recharts                                                                        |
| **Mobile** (`apps/mobile`)       | Expo + Expo Router, TanStack Query, expo-secure-store, expo-document-picker, react-native-svg                                                 |
| **Compartilhado** (`packages/*`) | Schemas zod e regras de negócio (`shared`), cliente HTTP + hooks (`api-client`)                                                               |
| **Monorepo**                     | pnpm workspaces, Turborepo, GitHub Actions                                                                                                    |

## Arquitetura

```
caderneta/
├── apps/
│   ├── api/          NestJS: auth, cartoes, categorias, transacoes, extratos, metas, relatorios
│   ├── web/          React + Vite
│   └── mobile/       Expo + Expo Router
├── packages/
│   ├── shared/       schemas zod, tipos, dinheiro em centavos, detecção de parcelas
│   ├── api-client/   cliente tipado da API + hooks do TanStack Query (usado por web e mobile)
│   └── tsconfig/     configuração base do TypeScript
└── docker-compose.yml   Postgres + Redis + MinIO
```

O mesmo schema zod valida o formulário no web, no app e o body na API. Os hooks de dados são escritos uma vez, em `@caderneta/api-client`.

### Como funciona a importação do extrato

```
upload (CSV/OFX)  →  storage (MinIO/S3)  →  fila (BullMQ)  →  worker:
   ler (parser por formato) → detectar parcela → limpar descrição → categorizar pelas regras → deduplicar
→  extrato "em revisão"  →  usuário confere e ajusta  →  "lançar"  →  regras novas são salvas
```

- **Parsers com padrão Strategy** (`apps/api/src/extratos/parsers`): cada formato implementa `ParserExtrato`. Para suportar um banco novo, basta criar um parser e registrar.
- **Dinheiro em centavos** (inteiro), nunca float.
- **Deduplicação por hash** (data + valor + descrição + ocorrência): reimportar a mesma fatura não duplica nada, e duas compras iguais no mesmo dia continuam valendo.
- **Regras aprendidas**: ao categorizar "POSTO AVENIDA" como Transporte, as próximas compras desse lugar já entram categorizadas.

## Rodando localmente

Pré-requisitos: Node 22+, pnpm 10+ e Docker.

```bash
pnpm install
pnpm infra:up                               # Postgres, Redis e MinIO

cp apps/api/.env.example apps/api/.env      # ajuste o JWT_SECRET
cp apps/web/.env.example apps/web/.env
cp apps/mobile/.env.example apps/mobile/.env

pnpm --filter api db:migrate -- --name inicial   # cria as tabelas

pnpm dev                                    # API, web e app ao mesmo tempo
```

| O quê                         | Onde                                                                 |
| ----------------------------- | -------------------------------------------------------------------- |
| API                           | http://localhost:3000                                                |
| Documentação da API (Swagger) | http://localhost:3000/docs                                           |
| Web                           | http://localhost:5173                                                |
| Console do MinIO              | http://localhost:9001 (usuário `caderneta`, senha `caderneta-local`) |
| App                           | escaneie o QR code do terminal com o **Expo Go**                     |

> **App no celular:** em `apps/mobile/.env`, troque `localhost` pelo IP da sua máquina na rede (ex.: `http://192.168.0.10:3000`), porque para o celular "localhost" é ele mesmo. Lembre de incluir a origem em `CORS_ORIGENS` da API.

Arquivos de exemplo para testar a importação, todos com dados inventados, estão em `apps/api/test/fixtures/`.

## Comandos

```bash
pnpm dev          # tudo em modo desenvolvimento
pnpm build        # build de todos os pacotes, na ordem certa
pnpm test         # testes (Vitest)
pnpm typecheck    # checagem de tipos
pnpm lint         # oxlint (api, web) e eslint (mobile)

pnpm --filter api db:studio    # Prisma Studio para ver o banco
pnpm --filter api test:e2e     # testes e2e (precisam da infra de pé)
```

## Roadmap

- [x] Monorepo, auth (JWT + refresh), cartões, categorias, lançamentos
- [x] Importação de CSV e OFX com fila, deduplicação, parcelas e regras
- [x] Dashboard: total do mês, pizza por categoria, gasto por semana, limite dos cartões
- [ ] Tela de cadastro de cartões e metas no web
- [ ] Revisão linha a linha no app
- [ ] Parsers de PDF por banco
- [ ] Exportar relatório do mês

## Segurança e privacidade

- Faturas de verdade **nunca** vão para o repositório: o `.gitignore` bloqueia `.ofx`, `fatura*`, `extrato*`, e só os exemplos de `test/fixtures` passam.
- Senhas com scrypt; refresh tokens guardados só como hash e trocados a cada uso.
- Cada consulta é filtrada pelo usuário logado; nenhum endpoint acessa dados de outra conta.
