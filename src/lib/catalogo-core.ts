// Núcleo puro (sem rede) do catálogo de modelos de vídeo.
// Os dados vêm do catálogo oficial do Vercel AI Gateway (/v1/models): nada aqui é inventado.

export type Operacao =
  | "text-to-video" | "image-to-video" | "first-last-frame" | "reference-to-video"
  | "video-to-video" | "video-extension" | "motion-control" | string;

export type FaixaPreco = { resolucao?: string; audio?: boolean; modo?: string; usdPorSegundo: number };

export type ModeloVideo = {
  id: string;
  nome: string;
  empresa: string;
  descricao: string;
  operacoes: Operacao[];
  resolucoes: string[];
  formatos: string[];
  duracoes: number[];
  audio: boolean;
  aceitaImagem: boolean;
  aceitaReferencia: boolean; // reference-to-video: melhor para consistência de personagem
  maxImagens: number;
  precos: FaixaPreco[];
  cobradoPorToken: boolean;
};

const EMPRESAS: Record<string, string> = {
  google: "Google", klingai: "Kling AI", bytedance: "ByteDance", alibaba: "Alibaba", minimax: "MiniMax",
  heygen: "HeyGen", meta: "Meta", bfl: "Black Forest Labs", spacexai: "xAI", topaz: "Topaz", runway: "Runway",
};

type Bruto = {
  id: string; name?: string; description?: string; owned_by?: string; type?: string;
  video_capabilities?: {
    supported_operations?: string[]; supported_resolutions?: string[]; supported_aspect_ratios?: string[];
    supported_durations_seconds?: number[]; generate_audio?: boolean;
    input_limits?: { image?: { max_count?: number } };
  };
  pricing?: {
    video_duration_pricing?: { resolution?: string; audio?: boolean; mode?: string; cost_per_second?: string; voice_control?: boolean; duration_over_seconds?: number }[];
    video_token_pricing?: unknown;
  };
};

/** Converte o catálogo bruto do Gateway em modelos de vídeo utilizáveis pelo estúdio. */
export function normalizarCatalogo(dados: Bruto[]): ModeloVideo[] {
  return dados
    .filter((m) => m.type === "video" && m.video_capabilities)
    .map((m) => {
      const vc = m.video_capabilities!;
      const ops = vc.supported_operations ?? [];
      const precos: FaixaPreco[] = (m.pricing?.video_duration_pricing ?? [])
        .filter((p) => p.cost_per_second && !p.voice_control && !p.duration_over_seconds)
        .map((p) => ({ resolucao: p.resolution, audio: p.audio, modo: p.mode, usdPorSegundo: Number(p.cost_per_second) }));
      return {
        id: m.id,
        nome: m.name ?? m.id,
        empresa: EMPRESAS[m.owned_by ?? ""] ?? m.owned_by ?? "",
        descricao: m.description ?? "",
        operacoes: ops,
        resolucoes: vc.supported_resolutions ?? [],
        formatos: vc.supported_aspect_ratios ?? [],
        duracoes: vc.supported_durations_seconds ?? [],
        audio: !!vc.generate_audio,
        aceitaImagem: ops.some((o) => ["image-to-video", "first-last-frame", "reference-to-video"].includes(o)),
        aceitaReferencia: ops.includes("reference-to-video"),
        maxImagens: vc.input_limits?.image?.max_count ?? (ops.includes("image-to-video") ? 1 : 0),
        precos,
        cobradoPorToken: !!m.pricing?.video_token_pricing,
      };
    })
    // O estúdio gera a partir de texto ou imagem; modelos só de upscale/edição ficam de fora por enquanto.
    .filter((m) => m.duracoes.length > 0 && m.operacoes.some((o) => o === "text-to-video" || o === "image-to-video"));
}

export type Pedido = { duracao: number; resolucao?: string; audio: boolean; comImagem: boolean };

/**
 * Estimativa conservadora: entre as faixas de preço compatíveis, usa a MAIS CARA
 * (ex.: Kling std/pro), para nunca mostrar um valor menor do que o cobrado.
 * Retorna null quando o provedor cobra por tokens e não há preço por segundo.
 */
export function estimarCusto(m: ModeloVideo, p: Pedido): number | null {
  if (!m.precos.length) return null;
  const modoAlvo = p.comImagem ? "image_to_video" : "text_to_video";
  const compat = m.precos.filter((f) =>
    (!f.resolucao || !p.resolucao || f.resolucao === p.resolucao) &&
    (f.audio === undefined || f.audio === (p.audio && m.audio)) &&
    (!f.modo || !f.modo.includes("_to_") || f.modo === modoAlvo));
  const faixas = compat.length ? compat : m.precos;
  const porSegundo = Math.max(...faixas.map((f) => f.usdPorSegundo));
  return Math.round(porSegundo * p.duracao * 10000) / 10000;
}

export function duracaoValida(m: ModeloVideo, d: number) {
  if (m.duracoes.includes(d)) return d;
  return m.duracoes.reduce((a, b) => (Math.abs(b - d) < Math.abs(a - d) ? b : a), m.duracoes[0]);
}

export const CRITERIOS = {
  custo: { nome: "Menor custo", explica: "Menor custo estimado para a duração pedida." },
  qualidade: { nome: "Melhor qualidade", explica: "Maior resolução disponível; empate decidido pelo modelo topo de linha (mais caro) do provedor." },
  velocidade: { nome: "Maior velocidade", explica: "Variantes rápidas declaradas pelo provedor (Fast, Flash, Lite, Turbo, Mini)." },
  personagem: { nome: "Consistência de personagem", explica: "Modelos com 'reference-to-video' e mais imagens de referência." },
  produto: { nome: "Fidelidade de produto", explica: "Modelos que partem da foto do produto (imagem→vídeo / referência)." },
  audio: { nome: "Melhor áudio", explica: "Modelos que geram áudio e falas sincronizadas; empate pelo topo de linha." },
} as const;
export type Criterio = keyof typeof CRITERIOS;

const ORDEM_RES = ["480p", "hd", "720p", "768p", "fhd", "1080p", "qhd", "2k", "uhd", "4k"];
const rankRes = (m: ModeloVideo) => Math.max(...m.resolucoes.map((r) => ORDEM_RES.indexOf(r)), -1);
const rapido = (m: ModeloVideo) => /fast|flash|lite|turbo|mini/i.test(m.id);

/** Ordena os modelos compatíveis com o pedido conforme o critério. Nunca inventa: só usa capacidades do catálogo. */
export function rankearModelos(lista: ModeloVideo[], criterio: Criterio, p: Pedido & { formato?: string }) {
  const custo = (m: ModeloVideo) => estimarCusto(m, { ...p, duracao: duracaoValida(m, p.duracao) }) ?? Infinity;
  const compat = lista.filter((m) =>
    (!p.comImagem || m.aceitaImagem) &&
    (!p.audio || m.audio) &&
    (!p.formato || m.formatos.includes(p.formato) || m.formatos.includes("adaptive")));
  const porCusto = (a: ModeloVideo, b: ModeloVideo) => custo(a) - custo(b);
  const caroPrimeiro = (a: ModeloVideo, b: ModeloVideo) => (custo(b) === Infinity ? -1 : custo(b)) - (custo(a) === Infinity ? -1 : custo(a));
  const ordenar: Record<Criterio, (a: ModeloVideo, b: ModeloVideo) => number> = {
    custo: porCusto,
    qualidade: (a, b) => rankRes(b) - rankRes(a) || caroPrimeiro(a, b),
    velocidade: (a, b) => Number(rapido(b)) - Number(rapido(a)) || porCusto(a, b),
    personagem: (a, b) => Number(b.aceitaReferencia) - Number(a.aceitaReferencia) || b.maxImagens - a.maxImagens || porCusto(a, b),
    produto: (a, b) => Number(b.aceitaImagem) - Number(a.aceitaImagem) || Number(b.aceitaReferencia) - Number(a.aceitaReferencia) || rankRes(b) - rankRes(a),
    audio: (a, b) => Number(b.audio) - Number(a.audio) || caroPrimeiro(a, b),
  };
  return [...compat].sort(ordenar[criterio]);
}
