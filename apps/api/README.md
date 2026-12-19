# API (Cloudflare Workers)

Rotas: `GET /saude`, `GET /planos`, `/v1/*` com login do Supabase (`eu`, `precos`, `tarefas`, `tarefas/:id/confirmar`, `tarefas/:id/cancelar`, `pagamentos/checkout`), `/agente/*` com o token do agente local, e `POST /webhooks/mercadopago`.

```bash
npm test             # 9 testes ponta a ponta contra o esquema real (PGlite + RLS)
npm run typecheck
npx wrangler deploy  # precisa de login na Cloudflare (plano Free)
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY   # e SUPABASE_ANON_KEY, AGENTE_TOKEN, MP_ACCESS_TOKEN, MP_WEBHOOK_SECRET
```

Variáveis não secretas ficam em `wrangler.jsonc` (`SUPABASE_URL`, `ORIGENS_PERMITIDAS`, `MP_AMBIENTE=sandbox`). Pagamentos reais exigem `MP_AMBIENTE=producao` **e** `PERMITIR_PRODUCAO=sim`.
