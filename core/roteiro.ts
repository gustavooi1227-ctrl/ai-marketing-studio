// Roteiro-modelo: montado por regras a partir da estrutura do estilo, sem IA.
// Serve de alternativa gratuita e é sempre identificado como "modelo" para o usuário.
import { ESTILOS } from "./estilos";
import { SEM_PERSONALIZACAO, estruturaFinal, normalizar, trilhaPara, type Personalizacao } from "./personalizacao";

export type Cena = {
  tempo: string; visual: string; fala: string; texto_tela: string; prompt_video: string;
  /** elementos sobre a cena: legenda, preço, logo… */
  camadas?: string[];
};
export type RoteiroGerado = {
  titulo: string; gancho: string; cenas: Cena[]; cta: string; legenda: string; hashtags: string[]; aviso?: string;
  /** trilha, narração e efeitos escolhidos */
  audio?: string[];
};
export type PedidoRoteiro = {
  estiloId: string; duracao: number; tom: string; objetivo: string; modelo?: string; extra?: string;
  produto?: { nome: string; descricao: string; preco: string; publico: string };
  personagem?: string;
  personalizacao?: Personalizacao;
};

export const TONS = ["Divertido", "Emocional", "Profissional", "Luxuoso", "Urgente", "Inspirador", "Descontraído", "Didático"];
export const OBJETIVOS = ["Vender agora", "Gerar seguidores", "Lançamento", "Reconhecimento de marca", "Captar leads", "Engajamento"];
export const DURACOES = [6, 10, 15, 20, 25, 30, 45, 60, 90];

export const AVISO_MODELO = "Roteiro modelo, montado por regras a partir da estrutura do estilo (sem IA). Revise as falas antes de usar.";

export function roteiroModelo(b: PedidoRoteiro): RoteiroGerado {
  const e = ESTILOS.find((x) => x.id === b.estiloId) ?? ESTILOS[0];
  const pers = normalizar(e, b.personalizacao ?? SEM_PERSONALIZACAO);
  const tem = (id: string) => pers.extras.includes(id);
  const estrutura = estruturaFinal(e, pers);
  const nome = b.produto?.nome || "seu produto";
  const preco = b.produto?.preco?.trim();
  const n = estrutura.length;
  const fatia = Math.max(1, Math.round(b.duracao / n));
  const gancho = `Para tudo! Você precisa conhecer ${nome}.`;
  const cenas: Cena[] = estrutura.map((etapa, i) => {
    const ultima = i === n - 1;
    let fala = i === 0 ? gancho : ultima ? `Corre no link e garante o seu ${nome}!` : `${etapa} — ${b.produto?.descricao || "veja como é simples"}.`;
    if (tem("narracao")) fala = `(voz em off) ${fala}`;
    const falaLimpa = fala.replace(/^\(voz em off\) /, "");
    const camadas: string[] = [];
    if (tem("gancho_grande") && i === 0) camadas.push(`Gancho grande: "${gancho.toUpperCase()}"`);
    if (tem("legendas")) camadas.push(`Legenda: ${falaLimpa}`);
    if (tem("numeracao")) camadas.push(`Contador: ${i + 1}/${n}`);
    if (tem("preco") && (ultima || i === Math.floor(n / 2))) camadas.push(preco ? `Preço: ${preco}` : "Preço: (cadastre o preço no produto)");
    if (tem("oferta") && ultima) camadas.push("Selo: OFERTA POR TEMPO LIMITADO");
    if (tem("logo") && ultima) camadas.push("Logo da marca centralizado");
    if (tem("marca_dagua")) camadas.push("Marca d'água: logo discreto no canto");
    if (tem("link") && ultima) camadas.push("Onde comprar: link ou @ da loja");
    const visual = `${etapa}: ${b.personagem && !tem("narracao") ? "personagem" : "cena"} com ${nome} em destaque.`;
    return {
      tempo: `${Math.min(b.duracao, i * fatia)}s–${ultima ? b.duracao : Math.min(b.duracao, (i + 1) * fatia)}s`,
      visual,
      fala,
      texto_tela: tem("legendas") ? falaLimpa : tem("gancho_grande") && i === 0 ? gancho.toUpperCase() : etapa.toUpperCase(),
      prompt_video: `${e.descricao} ${etapa}. ${tem("narracao") ? "" : b.personagem ?? ""} Product: ${nome}. ${e.formato === "9:16" ? "Vertical" : e.formato} marketing video, ${b.tom} tone, cinematic lighting.`.replace(/\s+/g, " "),
      ...(camadas.length ? { camadas } : {}),
    };
  });
  const audio: string[] = [];
  if (tem("narracao")) audio.push("Narração em off em todas as cenas");
  if (tem("musica")) audio.push(`Música de fundo: ${trilhaPara(b.tom)}`);
  if (tem("efeitos")) audio.push("Efeitos sonoros nas trocas de cena (whoosh, pop)");
  return {
    titulo: `${e.nome} — ${nome}`,
    gancho,
    cenas,
    cta: `Garanta já o seu ${nome}!`,
    legenda: `${nome}: ${b.produto?.descricao || ""}`.trim(),
    hashtags: ["#marketing", "#publi", "#oferta"],
    aviso: AVISO_MODELO,
    ...(audio.length ? { audio } : {}),
  };
}

/** Texto pronto para copiar. */
export function roteiroComoTexto(r: RoteiroGerado) {
  const cenas = r.cenas.map((c) => `[${c.tempo}] ${c.visual}\nFala: ${c.fala}\nTela: ${c.texto_tela}${c.camadas?.length ? `\nNa tela também: ${c.camadas.join("; ")}` : ""}`).join("\n\n");
  const audio = r.audio?.length ? `\n\nÁudio: ${r.audio.join("; ")}` : "";
  return `${r.titulo}\n\n${cenas}${audio}\n\nCTA: ${r.cta}\n\n${r.legenda}\n${r.hashtags.join(" ")}`;
}

/** "6s–12s" → 6 segundos (mesma regra do agente local, apps/agent/src/render.mjs). */
export function duracaoDaCena(tempo: string) {
  const m = /(\d+(?:\.\d+)?)\s*s?\s*[–-]\s*(\d+(?:\.\d+)?)/.exec(tempo ?? "");
  const d = m ? Number(m[2]) - Number(m[1]) : NaN;
  return Number.isFinite(d) && d > 0 ? Math.min(d, 60) : 3;
}
