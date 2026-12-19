// ─────────────────────────────────────────────────────────────────────────────
// ÁREA CONFIGURÁVEL DO VÍDEO DA PÁGINA INICIAL
// Para usar outro vídeo, coloque os arquivos em apps/web/public/cinema/ e troque os nomes abaixo.
// Recomendado para a rolagem ficar fluida: H.264 sem áudio, quadro-chave a cada 1–5 quadros
//   ffmpeg -i seu.mp4 -an -c:v libx264 -crf 23 -g 3 -bf 0 -pix_fmt yuv420p -movflags +faststart paisagem.mp4
// O vídeo atual é motion design gerado pelo código (scripts/cinema/cena.js), não por IA:
//   node scripts/cinema/render.cjs
// ─────────────────────────────────────────────────────────────────────────────
const base = import.meta.env.BASE_URL;
const arq = (nome: string) => `${base}cinema/${nome}`;

export const CINEMA = {
  video: { paisagem: arq("paisagem.mp4"), retrato: arq("retrato.mp4") },
  cartaz: { paisagem: arq("cartaz-paisagem.jpg"), retrato: arq("cartaz-retrato.jpg") },
  /** Um quadro por cena, usado na versão sem animação (movimento reduzido, economia de dados ou falha). */
  quadros: {
    paisagem: [1, 2, 3, 4, 5].map((n) => arq(`cena${n}-paisagem.jpg`)),
    retrato: [1, 2, 3, 4, 5].map((n) => arq(`cena${n}-retrato.jpg`)),
  },
  /** Altura da sequência: quanto maior, mais rolagem para atravessar o vídeo. */
  altura: { desktop: "760vh", celular: "520svh" },
  /** Suavização (0–1): menor = mais "cinematográfico", maior = mais colado ao dedo. */
  suavizacao: { desktop: 0.1, celular: 0.18 },
  tempoLimiteCarregamentoMs: 25_000,
};
