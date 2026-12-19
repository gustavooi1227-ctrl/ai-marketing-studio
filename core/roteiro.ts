// Roteiro-modelo: montado por regras a partir da estrutura do estilo, sem IA.
// Serve de alternativa gratuita e é sempre identificado como "modelo" para o usuário.
import { ESTILOS } from "./estilos";

export type Cena = { tempo: string; visual: string; fala: string; texto_tela: string; prompt_video: string };
export type RoteiroGerado = {
  titulo: string; gancho: string; cenas: Cena[]; cta: string; legenda: string; hashtags: string[]; aviso?: string;
};
export type PedidoRoteiro = {
  estiloId: string; duracao: number; tom: string; objetivo: string; modelo?: string; extra?: string;
  produto?: { nome: string; descricao: string; preco: string; publico: string };
  personagem?: string;
};

export const TONS = ["Divertido", "Emocional", "Profissional", "Luxuoso", "Urgente", "Inspirador", "Descontraído", "Didático"];
export const OBJETIVOS = ["Vender agora", "Gerar seguidores", "Lançamento", "Reconhecimento de marca", "Captar leads", "Engajamento"];
export const DURACOES = [6, 10, 15, 20, 25, 30, 45, 60, 90];

export const AVISO_MODELO = "Roteiro modelo, montado por regras a partir da estrutura do estilo (sem IA). Revise as falas antes de usar.";

export function roteiroModelo(b: PedidoRoteiro): RoteiroGerado {
  const e = ESTILOS.find((x) => x.id === b.estiloId) ?? ESTILOS[0];
  const nome = b.produto?.nome || "seu produto";
  const n = e.estrutura.length;
  const fatia = Math.max(1, Math.round(b.duracao / n));
  return {
    titulo: `${e.nome} — ${nome}`,
    gancho: `Para tudo! Você precisa conhecer ${nome}.`,
    cenas: e.estrutura.map((etapa, i) => ({
      tempo: `${Math.min(b.duracao, i * fatia)}s–${i === n - 1 ? b.duracao : Math.min(b.duracao, (i + 1) * fatia)}s`,
      visual: `${etapa}: ${b.personagem ? "personagem" : "cena"} com ${nome} em destaque.`,
      fala: i === 0 ? `Para tudo! Você precisa conhecer ${nome}.` : i === n - 1 ? `Corre no link e garante o seu ${nome}!` : `${etapa} — ${b.produto?.descricao || "veja como é simples"}.`,
      texto_tela: etapa.toUpperCase(),
      prompt_video: `${e.descricao} ${etapa}. ${b.personagem ?? ""} Product: ${nome}. ${e.formato === "9:16" ? "Vertical" : e.formato} marketing video, ${b.tom} tone, cinematic lighting.`.replace(/\s+/g, " "),
    })),
    cta: `Garanta já o seu ${nome}!`,
    legenda: `${nome}: ${b.produto?.descricao || ""}`.trim(),
    hashtags: ["#marketing", "#publi", "#oferta"],
    aviso: AVISO_MODELO,
  };
}

/** Texto pronto para copiar. */
export function roteiroComoTexto(r: RoteiroGerado) {
  return `${r.titulo}\n\n${r.cenas.map((c) => `[${c.tempo}] ${c.visual}\nFala: ${c.fala}\nTela: ${c.texto_tela}`).join("\n\n")}\n\nCTA: ${r.cta}\n\n${r.legenda}\n${r.hashtags.join(" ")}`;
}

/** "6s–12s" → 6 segundos (mesma regra do agente local, apps/agent/src/render.mjs). */
export function duracaoDaCena(tempo: string) {
  const m = /(\d+(?:\.\d+)?)\s*s?\s*[–-]\s*(\d+(?:\.\d+)?)/.exec(tempo ?? "");
  const d = m ? Number(m[2]) - Number(m[1]) : NaN;
  return Number.isFinite(d) && d > 0 ? Math.min(d, 60) : 3;
}
