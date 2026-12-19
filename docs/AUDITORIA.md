# Auditoria do projeto — AI Marketing Studio (antes "StudioAds")

Data: 19/12/2026 · Commit auditado: `3ca0c52`

## 1. Arquitetura atual

```
Navegador (React 19, client components)
 ├─ localStorage: personagens, produtos (fotos em base64 ~768px), roteiros, vídeos (só URLs http)
 └─ fetch → Next.js 16 Route Handlers (Node.js)
       ├─ POST /api/roteiro → AI SDK 7 generateText → Vercel AI Gateway (Claude/GPT/Gemini)
       └─ POST /api/video   → AI SDK 7 experimental_generateVideo → AI Gateway (Veo/Kling/Seedance/Wan)
                               └─ opcional: Vercel Blob (BLOB_READ_WRITE_TOKEN) para guardar o mp4
```

- Sem banco de dados, sem autenticação, sem fila: tudo é síncrono na requisição.
- Dados do usuário vivem apenas no navegador (perde-se ao trocar de aparelho/limpar o navegador).
- Chave do Gateway só no servidor (`.env.local`, fora do git). ✅

## 2. Funcionalidades prontas (testadas no navegador)

| Área | Situação |
|---|---|
| Catálogo de 260 estilos (26 categorias, busca, filtro) | ✅ funcionando |
| Personagens (CRUD, foto de referência, 5 modelos prontos) | ✅ |
| Produtos (CRUD, 1 foto, preço, público) | ✅ |
| Roteiro cena a cena (fala, visual, texto na tela, prompt de vídeo, legenda, hashtags) | ✅ com fallback; IA real bloqueada por créditos |
| Vídeo por prompt (17 modelos, duração, formato, imagem de referência, áudio, custo estimado) | ✅ interface; geração real bloqueada por créditos |
| Biblioteca (roteiros e vídeos salvos) | ✅ |
| Mensagens de erro do Gateway em português | ✅ |

## 3. Funcionalidades incompletas

- Estilos têm só nome, descrição, estrutura, duração e formato — faltam câmera, movimento, luz, ritmo, narração, objetivo comercial, prompt-base, exemplos visuais.
- Produtos: 1 foto só, sem vídeo, sem marca/cores/desconto/diferenciais, sem análise visual por IA.
- Personagens: sem idioma, sotaque, expressões, gestos, estilo de apresentação.
- Roteiro: não é editável antes de gerar; faltam câmera/efeitos/narração por cena; sem storyboard.
- Vídeo: geração síncrona (pode estourar tempo), sem fila, sem retomada, sem confirmação de custo, sem limite de gasto, sem histórico de custo real.
- Lista de modelos de vídeo **fixa no código** (17) — pode ficar desatualizada.
- Sem editor, legendas, música, voz separada, capas, exportação multi-formato.
- Sem campanhas, inspiração de marketing, painel administrativo, autenticação, banco de dados.

## 4. Integrações existentes

| Integração | Estado |
|---|---|
| Vercel AI Gateway (texto e vídeo) | Conectado; chave válida; **conta no nível grátis — modelos bloqueados até comprar créditos** |
| Catálogo público de modelos do Gateway (`/v1/models`) | Disponível: 45 modelos de vídeo com capacidades e preços oficiais (não usado ainda) |
| Vercel Blob | Código pronto, não configurado |
| Vercel CLI / plugin / MCP | CLI autenticado (time hoepers1, Pro); MCP aguarda login do usuário |

## 5. Tecnologias

Next.js 16.5 (App Router), React 19.3, TypeScript, Tailwind CSS 4, AI SDK 7.1 (`ai`), Vercel AI Gateway, `@vercel/blob`, Playwright (testes manuais).

## 6. Problemas encontrados

1. **Bloqueio de geração**: AI Gateway no nível grátis (nenhum modelo de roteiro/vídeo liberado).
2. **Dados só no navegador**: sem conta de usuário, sem sincronização, risco de perda; fotos em base64 enchem o localStorage (~5 MB).
3. **Vídeo síncrono**: geração de 1–5 min dentro de uma requisição; se a conexão cair, perde-se o resultado (e o custo).
4. **Sem confirmação de gasto** antes de gerar e sem limites diários/mensais.
5. **Modelos fixos no código** — risco de mostrar modelo inexistente ou preço desatualizado.
6. **Resposta em base64** sem Blob: vídeos grandes podem passar do limite de 4,5 MB de resposta da Vercel.
7. Sem testes automatizados.
8. Nesta máquina de desenvolvimento, o Node precisa de `NODE_USE_ENV_PROXY=1` para sair pelo proxy (só afeta o ambiente na nuvem do Claude, não a Vercel).

## 7. Plano

Ver [`PLANO.md`](./PLANO.md).
