// Modelos de vídeo disponíveis via Vercel AI Gateway
export type ModeloVideo = {
  id: string;
  nome: string;
  empresa: string;
  imagem: boolean; // aceita imagem de referência (produto/personagem)
  audio: boolean; // gera áudio/fala
  duracoes: number[];
  destaque?: string;
};

export const MODELOS_VIDEO: ModeloVideo[] = [
  { id: "google/veo-3.1-generate-001", nome: "Veo 3.1", empresa: "Google", imagem: true, audio: true, duracoes: [4, 6, 8], destaque: "Melhor qualidade + fala" },
  { id: "google/veo-3.1-fast-generate-001", nome: "Veo 3.1 Fast", empresa: "Google", imagem: true, audio: true, duracoes: [4, 6, 8], destaque: "Rápido com áudio" },
  { id: "google/veo-3.1-lite-generate-001", nome: "Veo 3.1 Lite", empresa: "Google", imagem: true, audio: true, duracoes: [4, 6, 8], destaque: "Mais barato" },
  { id: "klingai/kling-v3.0-t2v", nome: "Kling 3.0 (texto)", empresa: "Kling AI", imagem: false, audio: true, duracoes: [5, 10, 15] },
  { id: "klingai/kling-v3.0-i2v", nome: "Kling 3.0 (imagem)", empresa: "Kling AI", imagem: true, audio: true, duracoes: [5, 10, 15], destaque: "Ótimo com foto do produto" },
  { id: "klingai/kling-v2.6-t2v", nome: "Kling 2.6 (texto)", empresa: "Kling AI", imagem: false, audio: true, duracoes: [5, 10] },
  { id: "klingai/kling-v2.6-i2v", nome: "Kling 2.6 (imagem)", empresa: "Kling AI", imagem: true, audio: true, duracoes: [5, 10] },
  { id: "klingai/kling-v2.5-turbo-i2v", nome: "Kling 2.5 Turbo", empresa: "Kling AI", imagem: true, audio: false, duracoes: [5, 10] },
  { id: "bytedance/seedance-2.5", nome: "Seedance 2.5", empresa: "ByteDance", imagem: true, audio: true, duracoes: [5, 10, 15], destaque: "Movimentos realistas" },
  { id: "bytedance/seedance-2.5-flash", nome: "Seedance 2.5 Flash", empresa: "ByteDance", imagem: true, audio: true, duracoes: [5, 10] },
  { id: "bytedance/seedance-2.0", nome: "Seedance 2.0", empresa: "ByteDance", imagem: true, audio: true, duracoes: [5, 10, 15] },
  { id: "bytedance/seedance-2.0-fast", nome: "Seedance 2.0 Fast", empresa: "ByteDance", imagem: true, audio: true, duracoes: [5, 10] },
  { id: "bytedance/seedance-v1.0-pro", nome: "Seedance 1.0 Pro", empresa: "ByteDance", imagem: true, audio: false, duracoes: [5, 10] },
  { id: "alibaba/wan-v3.0-video", nome: "Wan 3.0", empresa: "Alibaba", imagem: true, audio: true, duracoes: [5, 10, 15] },
  { id: "alibaba/wan-v3.0-video-prime", nome: "Wan 3.0 Prime", empresa: "Alibaba", imagem: true, audio: true, duracoes: [5, 10, 15], destaque: "Alta definição" },
  { id: "alibaba/wan-v2.6-i2v", nome: "Wan 2.6 (imagem)", empresa: "Alibaba", imagem: true, audio: true, duracoes: [5, 10, 15] },
  { id: "alibaba/wan-v2.6-t2v", nome: "Wan 2.6 (texto)", empresa: "Alibaba", imagem: false, audio: true, duracoes: [5, 10, 15] },
];

export const MODELOS_TEXTO = [
  { id: "anthropic/claude-sonnet-5.5", nome: "Claude Sonnet 5.5" },
  { id: "openai/gpt-5.5", nome: "GPT-5.5" },
  { id: "google/gemini-3.5-flash", nome: "Gemini 3.5 Flash" },
];
