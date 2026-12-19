# 🎬 StudioAds — Roteiros e vídeos de marketing com IA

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
