# AI Marketing Studio — Diagnóstico técnico e plano SaaS (Fase 1)

Data: 19/12/2026 · Base: commit `5d496be` · Complementa `AUDITORIA.md`, `PLANO.md` e `MIGRACAO-CLOUDFLARE.md`.
Valores de cotas da Cloudflare **conferidos na documentação oficial hoje**. Itens marcados "a confirmar" dependem de sites que ainda não consultei.

## 1. Estrutura existente

```
studio-video/ (Next.js 16, TypeScript, Tailwind 4)
├─ src/app/            11 telas: início, estilos, personagens, produtos, roteiro, vídeo, modelos, hardware, custos, biblioteca
├─ src/app/api/        roteiro · video · modelos · hardware · hardware/ollama · hardware/piper
├─ src/data/estilos.ts 260 estilos (26 categorias, estrutura de cenas)
├─ src/lib/            catálogo de IA (puro) · custos/limites · hardware (detecção, recomendação, trava) · store (localStorage)
├─ tests/              19 testes (Vitest) — passando
└─ docs/               auditoria, planos
```

## 2. Tecnologias

Next.js 16.5 · React 19.3 · TypeScript · Tailwind 4 · AI SDK 7 + Vercel AI Gateway · @vercel/blob · Ollama (local) · Vitest · Playwright.

## 3. Funcionalidades prontas (testadas)

Catálogo de 260 estilos com busca/filtro · personagens e produtos com foto · roteiro cena a cena (Ollama grátis, IA na nuvem paga ou modelo pronto) · seleção de modelo de vídeo pelo catálogo oficial com 6 critérios · confirmação de custo, limites diário/mensal e teto no servidor · histórico de gastos com custo real · diagnóstico de hardware e recomendação de modelos locais · instalação/teste de modelos Ollama com autorização e cancelamento.

## 4. Funcionalidades incompletas ou ausentes (frente ao Prompt Mestre)

| Área | Situação |
|---|---|
| Contas, login, recuperação de senha, multiusuário, isolamento | **inexistente** — dados ficam no navegador |
| Banco de dados, armazenamento de arquivos, backups | **inexistente** |
| Landing page, preços, ajuda, termos, privacidade (LGPD) | **inexistente** |
| Créditos internos auditáveis, planos, pagamentos, webhooks | **inexistente** (só controle de gasto local) |
| Painel administrativo e financeiro | **inexistente** |
| Estilos com câmera, luz, direção de arte, trilha, transições, imagem demonstrativa | **parcial** (só estrutura e descrição) |
| Geração de imagens | **inexistente** |
| Fila de tarefas, retomada, tentativas | **inexistente** (vídeo é síncrono) |
| Editor (timeline, FFmpeg), áudio/narração, legendas, exportação | **inexistente** |
| Campanhas com variações | **inexistente** |
| Referências e tendências | **inexistente** |
| Geração de vídeo real | código pronto, **nunca testado de ponta a ponta** (AI Gateway sem créditos pagos) |

## 5. Problemas encontrados

1. **Sem multiusuário**: impossível vender assinaturas na estrutura atual.
2. **Rotas locais misturadas com rotas de nuvem**: hardware/Ollama só fazem sentido no PC do proprietário e precisam virar um agente separado.
3. **Vídeo síncrono** de 1–5 min dentro de uma requisição: inviável em produção.
4. **Pedidos conflitantes** que precisam da sua decisão (seção 10): "nenhuma API paga" × vender vídeo gerado por IA; "SQLite" × "PostgreSQL em produção".
5. **Limite real da Cloudflare grátis**: Workers Free tem **10 ms de CPU por requisição** (documentação oficial). Não dá para fazer hash de senha seguro (bcrypt/argon2) dentro disso → a autenticação deve ficar num serviço próprio para isso.

## 6. Arquitetura recomendada

```
Navegador / celular (PWA)
   │
Cloudflare Pages (grátis) ── React + Vite + TypeScript + Tailwind + shadcn/ui
   │                         landing, preços, app do cliente, admin
   ▼
Cloudflare Workers (grátis) ── API (Hono): créditos, campanhas, fila, webhooks de pagamento, provedores de IA
   │   ├─ Workers AI (grátis 10.000 neurons/dia): roteiros (Llama 3.x) e imagens (FLUX)
   │   └─ AI Gateway / provedores de vídeo (PAGO, só com créditos do cliente e sua autorização)
   ▼
Supabase (plano grátis — limites a confirmar) ── PostgreSQL + Row Level Security (isolamento por usuário),
   │                                              Auth (hash seguro, recuperação de senha, sessões), Storage
   ▲ HTTPS de saída apenas
Agente de renderização no PC do proprietário ── FFmpeg (editor/exportação), Ollama, ComfyUI se o hardware permitir
                                                (lista fixa de tarefas; nenhum comando vindo do navegador)
Mercado Pago (sandbox primeiro) ── Pix, cartão, assinaturas; webhooks assinados e idempotentes
```

Por que assim:
- **PostgreSQL + RLS** atende "isolamento completo" no próprio banco (uma consulta errada no código não vaza dados de outro cliente).
- **Supabase Auth** resolve hash de senha, recuperação por e-mail e sessões sem rodar criptografia pesada no Worker.
- **Workers AI** dá IA de texto e imagem **sem custo** dentro da cota diária, sem depender do seu PC ligado.
- **Agente local** cuida do que é pesado e gratuito (FFmpeg/Ollama/ComfyUI). Limitação honesta: com o PC desligado, as renderizações ficam na fila.
- Tudo pode migrar para planos pagos (Workers Paid, Supabase Pro, R2) **sem reescrever**, quando a receita justificar.

## 7. Custos estimados

| Item | Custo inicial | Observação |
|---|---|---|
| Cloudflare Pages | R$ 0 | 500 builds/mês, arquivos até 25 MiB, tráfego de arquivos estáticos ilimitado |
| Cloudflare Workers | R$ 0 | 100.000 requisições/dia, 10 ms CPU; ao passar da cota, **falha em vez de cobrar** |
| Workers AI | R$ 0 | 10.000 neurons/dia; acima disso **falha** (só cobra no plano pago) |
| Cloudflare D1 (se usado) | R$ 0 | 5 milhões de linhas lidas/dia, 100 mil escritas/dia, 5 GB |
| Supabase Free | R$ 0 | limites e pausa por inatividade **a confirmar** |
| Domínio | R$ 0 com `*.pages.dev` | domínio próprio `.com.br` ≈ R$ 40/ano (**a confirmar**, só com sua autorização) |
| Mercado Pago | R$ 0 fixo | taxa por venda (**a confirmar**); sandbox grátis |
| IA de vídeo (Veo, Kling...) | R$ 0 até você autorizar | ex.: Veo 3.1 Lite com áudio ≈ US$ 0,05/s → 8 s ≈ US$ 0,40 |
| **Total para lançar** | **R$ 0** | reserva sugerida dos R$ 500: domínio + teste de vídeo pago, cada um com sua autorização |

**Rentabilidade (exemplo ilustrativo, câmbio R$ 5,50):** um vídeo Veo Lite de 8 s custa ≈ R$ 2,20. Um plano Starter de R$ 29,90 não pode incluir vídeos de IA ilimitados. Os créditos de cada plano serão calibrados no painel admin para que o custo máximo de um assinante nunca passe da receita dele.

## 8. Serviços gratuitos adequados

Cloudflare Pages, Workers, Workers AI, D1 · Supabase Free (PostgreSQL, Auth, Storage) · GitHub (repositório privado) · Ollama, FFmpeg, ComfyUI, Whisper, Piper (no seu PC) · Mercado Pago sandbox.

## 9. Serviços que podem exigir pagamento

| Serviço | Quando |
|---|---|
| **Cloudflare R2** | exige assinatura com forma de pagamento para ativar (cota grátis de 10 GB-mês) — só com autorização |
| **Workers Paid** (US$ 5/mês) | se passar de 100 mil requisições/dia ou precisar de mais CPU |
| **Supabase Pro** | se passar dos limites grátis ou para evitar pausa do projeto |
| **IA de vídeo/voz premium** | por uso; repassado aos clientes via créditos |
| **Taxas de pagamento** | percentual sobre cada venda |

## 10. Riscos técnicos

1. **Custo de IA de vídeo × preço dos planos** — mitigado por créditos calibrados, confirmação de custo e alertas de margem.
2. **PC do proprietário como servidor de renderização** — não escala e depende do PC ligado; adequado só para os primeiros clientes.
3. **Cotas grátis** (Workers AI 10 mil neurons/dia, Workers 100 mil req/dia) — com muitos clientes, as gerações grátis acabam no dia; precisa de alertas.
4. **Pausa do Supabase Free por inatividade** (a confirmar) — risco para produção; plano Pro quando houver receita.
5. **Direitos autorais e LGPD** — termos de uso, política de privacidade, consentimento, exclusão de conta e trilhas/vozes com licença clara.
6. **Migração do Next.js para Vite** — retrabalho de interface; mitigado porque as regras de negócio (catálogo, custos, hardware, estilos) já são funções puras e testadas.

## 11. Plano de implementação (12 fases do Prompt Mestre)

| Fase | Entrega | Pré-requisito |
|---|---|---|
| 1 | Este diagnóstico + decisões | ✅ |
| 2 | Monorepo (`apps/web` Vite + shadcn/ui, `packages/core` com a lógica atual + testes), identidade visual, landing, preços, ajuda, termos/privacidade, PWA | decisão D1 |
| 3 | Cadastro, login, recuperação de senha, sessões, rotas protegidas | D2 + conta Supabase |
| 4 | PostgreSQL com migrações e RLS; biblioteca individual; importação do que já está no navegador | 3 |
| 5 | Produtos (várias imagens, validação de upload), personagens, roteiros editáveis/duplicáveis (Workers AI grátis) | 4 |
| 6 | Estilos completos (direção de arte, câmera, luz, trilha, transições, imagem demonstrativa) + favoritos; gerador de imagens (FLUX grátis) | 5 |
| 7 | Fila de tarefas com status/tentativas; provedores de vídeo reais (desligados até autorização) | 6 + D3 |
| 8 | Agente local + editor com timeline e renderização FFmpeg real; legendas (Whisper), narração (Piper) | 7 |
| 9 | Carteira de créditos auditável (débito, estorno, idempotência), planos configuráveis | 4 |
| 10 | Mercado Pago sandbox: checkout, Pix, assinaturas, webhooks assinados | 9 + conta Mercado Pago |
| 11 | Painel admin e financeiro (receita, custos por provedor/usuário, margem, alertas) | 9, 10 |
| 12 | Testes de segurança e isolamento, responsividade, lançamento em `*.pages.dev` | tudo |

Cada fase: implementar → testar → corrigir → documentar → commit, sem remover o que funciona.
