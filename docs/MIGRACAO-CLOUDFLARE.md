# Auditoria e plano de migração — AI Marketing Studio online com custo R$ 0

Data: 19/12/2026 · Base: commit `5d496be` · **Nenhuma alteração de código foi feita para este plano.**

## 1. Arquitetura atual (resumo)

| Camada | Hoje | Funciona offline do PC? |
|---|---|---|
| Interface | Next.js 16 (React 19, Tailwind 4), 11 telas | — |
| Dados | `localStorage` do navegador (produtos, personagens, roteiros, gastos) | sim |
| Roteiro | `/api/roteiro` → Ollama local (grátis) **ou** AI Gateway (pago) **ou** modelo pronto | Ollama: sim |
| Vídeo | `/api/video` → AI Gateway (pago, com confirmação e limites) | não |
| Modelos de IA | `/api/modelos` → catálogo oficial do AI Gateway | não |
| Hardware | `/api/hardware` → detecção local (PowerShell, nvidia-smi, Ollama, ComfyUI) | sim, só no PC |
| Instalar/testar modelos | `/api/hardware/ollama` (autorização, trava, cancelamento) | sim, só no PC |
| Testes | 19 testes Vitest (catálogo, custos, hardware) | — |

**Ponto-chave:** metade das rotas do servidor (hardware, Ollama) **só faz sentido no computador do proprietário**. Isso combina naturalmente com a arquitetura pedida: elas viram o **agente local**.

## 2. Arquitetura-alvo (custo R$ 0)

```
Celular / computador (navegador, PWA instalável)
        │ HTTPS
        ▼
Cloudflare Pages (Free) ── React + Vite + Tailwind + shadcn/ui (estático)
        │ HTTPS (mesmo domínio *.pages.dev)
        ▼
Cloudflare Pages Functions / Workers (Free) ── API: login, projetos, fila de tarefas
        │                         └─ D1 (SQLite na nuvem, Free) — usuários, projetos, tarefas
        ▲
        │ HTTPS SAÍDA apenas (o agente consulta a fila; nenhuma porta aberta no PC)
        │
Agente local (Node, no PC do proprietário)
  ├─ SQLite local (dados e cache)
  ├─ Ollama (texto)   ├─ FFmpeg (montagem/render)   ├─ ComfyUI (se hardware permitir)
  └─ Lista FIXA de tarefas permitidas (roteiro, render, montagem) — nunca comandos arbitrários
```

Por que o agente **consulta a fila** (polling/long-poll) em vez de túnel: o pedido diz "não expor portas do computador". Com polling, o PC só faz conexões de saída; nada na internet consegue chamar o PC diretamente. (Cloudflare Tunnel também não abre portas, mas torna o serviço local alcançável pela internet; fica como alternativa, não como padrão.)

## 3. Mapa de migração (nada se perde)

| Funcionalidade atual | Para onde vai |
|---|---|
| 11 telas Next.js | Mesmas telas em React + Vite (React Router), componentes shadcn/ui |
| 260 estilos (`src/data/estilos.ts`) | Pacote compartilhado `packages/core` (sem mudança) |
| Catálogo/custos/hardware (funções puras + testes) | `packages/core` (reaproveitado no site e no agente) |
| `localStorage` | D1 na nuvem (por usuário) + importação automática do que já existe no navegador |
| `/api/roteiro` (Ollama) | Tarefa `roteiro` executada pelo agente local |
| `/api/hardware*` | Agente local; o site mostra o último diagnóstico enviado pelo agente |
| `/api/video` e `/api/modelos` (AI Gateway, **pago**) | **Desligado por padrão** (conflita com "não usar APIs pagas"). O código fica no agente como módulo opcional, ativado só com sua autorização explícita. Ver decisão D1. |
| Fotos de produto (base64) | Validadas (tipo, tamanho, dimensões) e guardadas no PC via agente; ver decisão D3 |

## 4. Etapas

| # | Etapa | Entrega verificável |
|---|---|---|
| M0 | Repositório GitHub (privado, grátis) + configuração da Cloudflare | repo criado; `wrangler` autenticado |
| M1 | Monorepo: `apps/web` (Vite), `apps/agent` (Node), `packages/core` | testes atuais passando no `core` |
| M2 | Portar telas para Vite + shadcn/ui, responsivo, PWA (manifest + service worker) | Lighthouse PWA ok; mesmas telas funcionando |
| M3 | API em Pages Functions + D1 + autenticação | login; dados isolados por usuário |
| M4 | Agente local: pareamento seguro, fila, tarefas `diagnostico` e `roteiro` (Ollama) | roteiro pedido no celular é gerado no PC |
| M5 | Tarefas de mídia: validação de upload, FFmpeg (montagem audiovisual), ComfyUI quando compatível | vídeo montado no PC e disponível no site |
| M6 | Deploy em `*.pages.dev`, alertas de cota, testes de segurança | site público funcionando |

O app Next.js atual continua funcionando até a M2 terminar; só é aposentado quando o novo tiver tudo.

## 5. Segurança

- **Sem portas abertas:** o agente só faz HTTPS de saída para a API.
- **Pareamento do agente:** código de uso único gerado no site → o agente troca por um token próprio, guardado só no PC; revogável no site.
- **Sem execução arbitrária:** o agente aceita apenas tipos de tarefa de uma lista fixa, com parâmetros validados por esquema (ex.: duração ≤ 60 s, formatos permitidos). Nenhum texto do navegador vira comando de terminal; FFmpeg é chamado com argumentos montados pelo próprio agente.
- **Autenticação/autorização:** toda rota exige sessão; cada projeto pertence a um usuário; o agente só vê tarefas do proprietário que o pareou.
- **Uploads:** verificação de tipo real (assinatura do arquivo), tamanho máximo, reprocessamento da imagem (remove metadados/EXIF).
- **Arquivos isolados** por usuário/projeto, com nomes gerados pelo sistema (sem caminhos vindos do navegador).
- **Segredos** só em variáveis de ambiente/Secrets do Workers e no PC; nada no frontend nem no Git.

## 6. Custos e riscos de cobrança (a verificar na documentação oficial antes de ativar)

| Serviço | Plano | Cobrança automática? |
|---|---|---|
| Cloudflare Pages / Workers / D1 | Free | Não, no plano Free as requisições acima da cota falham em vez de cobrar — **confirmar na documentação na etapa M0** |
| Domínio | `*.pages.dev` grátis | Comprar domínio próprio só com sua autorização |
| GitHub | repositório privado grátis | Não |
| Ollama, FFmpeg, ComfyUI, SQLite, Piper, Whisper | software livre no seu PC | Não (custo = energia do PC) |
| **Cloudflare R2 (armazenamento de arquivos)** | Free tem cota, mas **ativar exige cadastrar forma de pagamento** | ⚠️ risco: **não ativar** sem sua autorização |
| **Cloudflare Access / Zero Trust** | Free até certo número de usuários, pode pedir forma de pagamento | ⚠️ verificar; alternativa grátis: login próprio no Worker |
| **Vercel AI Gateway (usado hoje)** | pago por uso | ⚠️ desligado por padrão na nova arquitetura |

## 7. Decisões que preciso de você

- **D1 — IA paga da nuvem (Veo, Kling etc.):** desligar por padrão e manter como opcional (recomendado), ou remover?
- **D2 — Login:** login próprio grátis (e-mail + senha ou GitHub) no Worker (recomendado), ou Cloudflare Access (pode exigir cartão)?
- **D3 — Onde ficam vídeos e fotos:** só no seu PC, e o site baixa sob demanda quando o PC está ligado (R$ 0, recomendado no início), ou R2 (exige cartão, cota grátis)?
- **D4 — Repositório GitHub:** posso criar um repositório privado para o projeto?
