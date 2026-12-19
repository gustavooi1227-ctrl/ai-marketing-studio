# Integrações: auditoria e testes (19/12/2026)

Um teste conta só quando houve uma operação real. Instalar a biblioteca não basta. Nenhuma chave aparece neste documento nem no repositório.

**Gasto até agora: R$ 0.** Link de teste (privado, no Claude): modo local do app web, sem login. Nenhum serviço pago foi contratado ou ativado.

## Relatório

| Plataforma | Status | Teste realizado | Pendência |
|---|---|---|---|
| **GitHub** | Conectada e testada | Clone do repositório, importação do histórico e `push` no `main` | Nenhuma. O `gh` CLI deste servidor tem um token inválido, o que não afeta o git. |
| **Cloudflare Pages / Workers** | Precisa de credenciais | `api.cloudflare.com` acessível (responde 400 sem token). O app `apps/web` compila e já tem `_redirects` (rotas do app) e `_headers` (segurança e cache). | Publicar o site. Veja "Como publicar" abaixo. A chave de API foi recusada e não será pedida de novo. |
| **Supabase** (Postgres, Auth, Storage) | Precisa de credenciais | As migrações rodam num PostgreSQL real (PGlite) e passam em 9 testes de RLS: isolamento entre usuários, anônimo só lê planos, cliente não vira admin, carteira idempotente, fila e storage privado. `api.supabase.com` acessível (401 sem token). | Criar o projeto Free e aplicar as migrações. |
| **Cloudflare R2** | Não necessária nesta fase | Nenhum. O R2 exige cartão cadastrado na Cloudflare, mesmo no uso gratuito. | O Storage do Supabase (bucket privado `midia`) cobre esta fase. |
| **FFmpeg** | Conectada e testada (neste servidor) | Gerou um vídeo vertical 720×1280 de 3 s (H.264 + AAC). Os filtros `subtitles`, `ass` e `drawtext` estão disponíveis para legendas. | Instalar no seu PC quando o agente local for feito. |
| **Ollama** | Indisponível aqui (precisa do seu PC) | Este servidor não tem GPU nem Ollama. A instalação e o teste de modelos já existem em `/api/hardware/ollama` e pedem sua confirmação. | Instalar o Ollama no PC e conectar o PC à sessão. |
| **ComfyUI** | Não necessária nesta fase | Nenhum. A checagem de compatibilidade já existe em `/api/hardware`. | Só depois da fase de imagem/vídeo, e se o PC tiver GPU compatível. |
| **Mercado Pago** | Precisa de credenciais | A verificação da assinatura dos webhooks (`x-signature`, HMAC-SHA256, janela anti-repetição) passa em 3 testes contra o HMAC do Node. `api.mercadopago.com` acessível (401 sem token). | Access token **de teste** e segredo do webhook. Confirmar a assinatura com um webhook real do sandbox. |
| **Hugging Face** | Conectada e testada (acesso público) | A busca de modelos pela API respondeu 200. A rota `/api/hardware/piper` encontrou 4 vozes pt_BR (cadu, edresson, faber, jeff; 63 MB cada). | Nenhuma: modelos públicos não precisam de token. O MCP do Hugging Face não conecta e é opcional. |
| Vercel AI Gateway (extra) | Conectada parcialmente | A chave está em `.env.local`, mas o plano gratuito bloqueia todos os modelos. | IA paga desligada até haver receita, por decisão sua. |

### Rede deste servidor

Foi criado o ambiente `ai-marketing-studio` (pessoal), liberando só os hosts oficiais: `api.cloudflare.com`, `dash.cloudflare.com`, `api.supabase.com`, `supabase.com`, `api.mercadopago.com` e `huggingface.co`, além dos que já existiam. O token da Vercel que o proxy injetava em `api.vercel.com` ficou no ambiente antigo.

## O que já está configurado no código

| Item | Onde | Estado |
|---|---|---|
| Autenticação multiusuário | Supabase Auth + tabela `perfis`. A conta nasce como `cliente`; o papel de admin não pode ser alterado pelo cliente. | Migração pronta e testada |
| Banco PostgreSQL + RLS | `supabase/migrations/20261219000001_inicial.sql` | Testado (PGlite) |
| Armazenamento privado | Bucket `midia`, privado, 50 MB por arquivo, tipos de imagem/vídeo/áudio permitidos, pasta por usuário | Testado (PGlite) |
| Créditos | Livro-razão só de inserções. `lancar_creditos()` é atômica, idempotente e recusa saldo insuficiente; só o backend chama. | Testado |
| Fila de processamento | Tabela `tarefas` + funções `criar_tarefa`, `confirmar_tarefa` (confere o valor visto e debita), `pegar_proxima_tarefa` (sem disputa), `concluir_tarefa` (falha devolve créditos) e `cancelar_tarefa` (devolve créditos). O cliente não insere tarefas direto; os tipos são fixos e o vídeo por IA está desativado. | Testado (11 testes no banco) |
| Preços das tarefas | Tabela `precos_tarefas`, editável só por admin. Valores iniciais "a calibrar". | Testado |
| Backend seguro (Worker) | `apps/api` (Hono): valida o login do Supabase pelas chaves públicas (JWKS), CORS restrito, cabeçalhos de segurança, limites de entrada, chaves só em secrets | 9 testes de ponta a ponta contra o esquema real com RLS |
| Pagamentos (sandbox) | Checkout (bloqueado enquanto o plano não está à venda e em produção sem autorização) + webhook com assinatura, consulta na API do Mercado Pago e idempotência | Testado com a API simulada; falta testar no sandbox real |
| Agente local | `apps/agent`: só conexões de saída, só a tarefa `render_ffmpeg`, uma por vez, prioridade baixa, tempo limite, Ctrl+C cancela; textos nunca vão na linha de comando | Testado com FFmpeg real (MP4 vertical com áudio) |
| Upload e download | Link assinado gerado pela API; o caminho é sempre `<id do dono>/resultados/<tarefa>`, decidido pelo servidor | Testado (API) |
| Login no site | `apps/web`: entrar, criar conta (com aceite dos termos), recuperar e redefinir senha, Minha conta (créditos e tarefas, cancelar). Aparece só quando o Supabase está configurado. | Compila; **não testado ao vivo** (sem projeto Supabase) |
| Logs e auditoria | Logs estruturados do Worker (observability ligado) + tabela `auditoria`, lida só por admin | Pronto |
| Monitoramento | Logs do Workers no painel da Cloudflare | Alertas de custo e painel admin: próxima fase |

## Como publicar o site no Cloudflare Pages, sem passar chave por aqui

1. Em dash.cloudflare.com, abra **Workers & Pages → Create → Pages → Connect to Git** e escolha `gustavooi1227-ctrl/ai-marketing-studio`.
2. Configure:
   - Root directory: `apps/web`
   - Build command: `npm ci && npm run build`
   - Output: `dist`
   - Variável `NODE_VERSION=22`
3. Plano Free: 500 builds/mês, sem cobrança automática. Cada `push` no `main` publica de novo.

Outra opção é rodar `/mcp` no Claude Code e entrar no Cloudflare. Assim o MCP oficial publica sem token no chat.

## Como criar o Supabase (Free)

1. Em supabase.com, crie um projeto na região São Paulo, no plano Free.
2. Abra **SQL Editor** e cole os arquivos de `supabase/migrations/` em ordem. Elas são não destrutivas e só criam objetos.
3. Em **Authentication → Providers**, mantenha E-mail ativo.
4. As chaves `anon` (pública) e `service_role` (secreta, só no Worker) serão pedidas pelo formulário seguro quando o Worker for criado.

## Custos: nada contratado

| Serviço | Para quê | Preço | Grátis | Quando seria preciso |
|---|---|---|---|---|
| Cloudflare R2 | Vídeos grandes | US$ 0,015/GB-mês acima de 10 GB | 10 GB-mês, mas exige cartão | Quando o Storage do Supabase (1 GB no Free) não bastar |
| Supabase Pro | Mais banco e storage, sem pausa | US$ 25/mês | Free: 500 MB de banco, 1 GB de storage; pausa após 7 dias sem uso | Com clientes pagantes |
| IA de vídeo (AI Gateway) | Vídeo por IA | Por segundo de vídeo, conforme o modelo | US$ 5 de crédito, mas o plano gratuito bloqueia | Desligada até haver receita |

Os limites do Supabase Free precisam ser confirmados em supabase.com/pricing antes do lançamento.

## Reembolso de tarefas com erro

- Migração `supabase/migrations/20261219000003_reembolsos.sql`: tabela `reembolsos` (um pedido por tarefa, motivo de 10 a 100 caracteres), funções `solicitar_reembolso` e `decidir_reembolso` (só service_role; a decisão confere `papel = 'admin'`).
- Regras compartilhadas em `core/reembolso.ts` (site, API e banco usam os mesmos limites).
- API: `POST /v1/tarefas/:id/reembolso {motivo}`, `GET /v1/reembolsos`; administração: `GET /v1/admin/reembolsos?status=em_analise`, `POST /v1/admin/reembolsos/:id/decidir {aprovar, resposta}`.
- Aprovado: os créditos voltam com a chave `estorno:tarefa:<id>`, a mesma do estorno automático, então nunca há devolução dupla. Recusa exige resposta ao cliente. Tudo vai para `auditoria`.
- Só tarefas concluídas, cobradas e com até 7 dias. Tarefas que falham já são estornadas automaticamente.
- Testes: `tests/reembolsos.test.ts` (banco) e `apps/api/test/api.test.ts` (ponta a ponta).

## Personalização do vídeo

- `core/personalizacao.ts`: tirar cenas da estrutura do estilo e acrescentar 17 elementos (cenas extras, textos na tela, marca/oferta, áudio). `roteiroModelo` aplica as escolhas no roteiro (cenas, `camadas` e `audio`). Limite de 2 a 20 cenas, o mesmo do agente local.
