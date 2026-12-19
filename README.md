# 🎬 AI Marketing Studio — vídeos publicitários com IA

App para criar roteiros e vídeos de marketing de produtos:

- **260 estilos de vídeo** em 26 categorias (UGC, Antes e Depois, Cinematográfico, Humor, Trends, Oferta, Food, Moda, Tech, Sazonais...), cada um com estrutura de cenas própria — `src/data/estilos.ts`
- **Personagens** com aparência, roupa, voz, personalidade e foto de referência (+5 modelos prontos)
- **Produtos** com foto, descrição, preço e público
- **Criar Roteiro**: a IA (Claude, GPT ou Gemini) escreve cena a cena com falas, texto na tela, legenda, hashtags e prompt de vídeo
- **Vídeo por Prompt**: prompt + estilo + personagem + produto + duração + formato + escolha da IA de vídeo (Veo 3.1, Kling 3.0/2.6, Seedance 2.5/2.0, Wan 3.0...), com foto do produto como referência e áudio/falas
- **Biblioteca** com roteiros e vídeos salvos

## Rodar

```bash
cp .env.example .env.local   # coloque sua AI_GATEWAY_API_KEY
npm install
npm run dev
```

- `AI_GATEWAY_API_KEY` — chave do Vercel AI Gateway (um só cadastro dá acesso a todas as IAs). Sem ela, o roteiro usa um modelo pronto e o vídeo não é gerado.
- `BLOB_READ_WRITE_TOKEN` — opcional, guarda os vídeos no Vercel Blob para aparecerem na Biblioteca.

Os personagens, produtos e roteiros ficam salvos no navegador (localStorage).

## Novidades (fase 2 + Hardware Intelligence)

- **Modelos de IA** (`/modelos`): catálogo oficial e atualizado do Vercel AI Gateway (capacidades e preços reais), seleção por menor custo, qualidade, velocidade, consistência de personagem, fidelidade de produto e áudio.
- **Confirmação de custo** antes de toda geração paga, limites diário/mensal, teto por geração no servidor (`LIMITE_USD_POR_GERACAO`, padrão US$ 5) e histórico com custo real (`/custos`).
- **Meu Hardware** (`/hardware`): diagnóstico somente leitura do computador (Windows/macOS/Linux), classificação Básico/Intermediário/Avançado e escolha de modelos locais gratuitos (Ollama, Whisper, Piper, ComfyUI). Instalação de modelos do Ollama só com autorização, com cancelamento e uma tarefa pesada por vez.
- **Roteiros grátis** com modelos locais do Ollama.
- Testes: `npm test`. Documentação: `docs/AUDITORIA.md` e `docs/PLANO.md`.

> O diagnóstico de hardware só reflete o SEU computador quando o app roda nele (`npm run dev`). Variáveis opcionais: `OLLAMA_URL`, `COMFYUI_URL`.
