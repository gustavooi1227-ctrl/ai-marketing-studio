// Personalização do vídeo de um estilo: tirar cenas da estrutura e acrescentar elementos.
// Tudo aqui muda o roteiro de verdade (roteiroModelo) e o que o agente local monta; nada é só enfeite.
import type { Estilo } from "./estilos";

export type GrupoElemento = "Cenas extras" | "Texto na tela" | "Marca e oferta" | "Áudio";
export type Elemento = {
  id: string;
  nome: string;
  descricao: string;
  grupo: GrupoElemento;
  /** cena: entra como cena nova antes do fechamento; camada: aparece sobre cenas; audio: trilha e voz */
  tipo: "cena" | "camada" | "audio";
  /** para "cena": nome da etapa inserida */
  cena?: string;
};

export const ELEMENTOS: Elemento[] = [
  { id: "depoimento", nome: "Depoimento de cliente", descricao: "Uma pessoa conta o resultado que teve.", grupo: "Cenas extras", tipo: "cena", cena: "Depoimento de cliente" },
  { id: "comparacao", nome: "Comparação", descricao: "Lado a lado com a alternativa comum.", grupo: "Cenas extras", tipo: "cena", cena: "Comparação com a alternativa" },
  { id: "detalhe", nome: "Close de detalhe", descricao: "Textura, acabamento ou embalagem de perto.", grupo: "Cenas extras", tipo: "cena", cena: "Close de detalhe" },
  { id: "garantia", nome: "Garantia e troca", descricao: "Tira o medo de comprar.", grupo: "Cenas extras", tipo: "cena", cena: "Garantia e troca" },
  { id: "entrega", nome: "Entrega e frete", descricao: "Prazo, frete ou retirada.", grupo: "Cenas extras", tipo: "cena", cena: "Entrega e frete" },
  { id: "bastidores", nome: "Bastidores", descricao: "Como é feito ou embalado.", grupo: "Cenas extras", tipo: "cena", cena: "Bastidores" },

  { id: "legendas", nome: "Legendas da fala", descricao: "A fala inteira escrita na tela (bom para quem assiste sem som).", grupo: "Texto na tela", tipo: "camada" },
  { id: "gancho_grande", nome: "Gancho em letras grandes", descricao: "Frase de impacto no primeiro segundo.", grupo: "Texto na tela", tipo: "camada" },
  { id: "numeracao", nome: "Numeração das cenas", descricao: "1/5, 2/5… para prender até o fim.", grupo: "Texto na tela", tipo: "camada" },

  { id: "preco", nome: "Preço na tela", descricao: "Usa o preço cadastrado no produto.", grupo: "Marca e oferta", tipo: "camada" },
  { id: "oferta", nome: "Selo de oferta", descricao: "“Oferta por tempo limitado” no fechamento.", grupo: "Marca e oferta", tipo: "camada" },
  { id: "logo", nome: "Logo no final", descricao: "Assinatura da marca na última cena.", grupo: "Marca e oferta", tipo: "camada" },
  { id: "marca_dagua", nome: "Marca d'água", descricao: "Logo discreto no canto em todas as cenas.", grupo: "Marca e oferta", tipo: "camada" },
  { id: "link", nome: "Link ou @ na tela", descricao: "Onde comprar, na chamada final.", grupo: "Marca e oferta", tipo: "camada" },

  { id: "narracao", nome: "Narração em off", descricao: "A fala vira voz de narrador, sem pessoa falando na câmera.", grupo: "Áudio", tipo: "audio" },
  { id: "musica", nome: "Música de fundo", descricao: "Sugestão de trilha conforme o tom escolhido.", grupo: "Áudio", tipo: "audio" },
  { id: "efeitos", nome: "Efeitos sonoros", descricao: "Whoosh e pop nas trocas de cena.", grupo: "Áudio", tipo: "audio" },
];

export const GRUPOS: GrupoElemento[] = ["Cenas extras", "Texto na tela", "Marca e oferta", "Áudio"];
const POR_ID = new Map(ELEMENTOS.map((e) => [e.id, e]));
export const elemento = (id: string) => POR_ID.get(id);

/** Limites: o agente local aceita até 20 cenas; menos de 2 não é anúncio. */
export const MIN_CENAS = 2;
export const MAX_CENAS = 20;

export type Personalizacao = { remover: number[]; extras: string[] };
export const SEM_PERSONALIZACAO: Personalizacao = { remover: [], extras: [] };

/** Corrige escolhas inválidas (índices fora da estrutura, ids desconhecidos, mínimo de cenas). */
export function normalizar(estilo: Estilo, p: Personalizacao): Personalizacao {
  const n = estilo.estrutura.length;
  const extras = [...new Set(p.extras)].filter((id) => POR_ID.has(id));
  let remover = [...new Set(p.remover)].filter((i) => Number.isInteger(i) && i >= 0 && i < n).sort((a, b) => a - b);
  const cenasExtras = extras.filter((id) => POR_ID.get(id)!.tipo === "cena").length;
  while (n - remover.length + cenasExtras < MIN_CENAS && remover.length) remover = remover.slice(0, -1);
  return { remover, extras };
}

/** Etapas finais do vídeo: as que ficaram + as cenas extras, inseridas antes do fechamento. */
export function estruturaFinal(estilo: Estilo, p: Personalizacao): string[] {
  const { remover, extras } = normalizar(estilo, p);
  const base = estilo.estrutura.filter((_, i) => !remover.includes(i));
  const novas = extras.map((id) => POR_ID.get(id)!).filter((e) => e.tipo === "cena").map((e) => e.cena!);
  const fechamentoFicou = !remover.includes(estilo.estrutura.length - 1);
  const pos = fechamentoFicou && base.length ? base.length - 1 : base.length;
  return [...base.slice(0, pos), ...novas, ...base.slice(pos)].slice(0, MAX_CENAS);
}

/** Para levar a escolha na URL: ?sem=1.3&add=legendas.preco */
export function paraParams(p: Personalizacao): Record<string, string> {
  const r: Record<string, string> = {};
  if (p.remover.length) r.sem = p.remover.join(".");
  if (p.extras.length) r.add = p.extras.join(".");
  return r;
}
export function deParams(estilo: Estilo, q: URLSearchParams): Personalizacao {
  const lista = (k: string) => (q.get(k) ?? "").split(".").filter(Boolean);
  return normalizar(estilo, { remover: lista("sem").map(Number), extras: lista("add") });
}

export function resumo(estilo: Estilo, p: Personalizacao) {
  const { remover, extras } = normalizar(estilo, p);
  const partes: string[] = [];
  if (remover.length) partes.push(`sem ${remover.map((i) => estilo.estrutura[i]).join(", ")}`);
  if (extras.length) partes.push(`com ${extras.map((id) => POR_ID.get(id)!.nome.toLowerCase()).join(", ")}`);
  return partes.join(" · ");
}

const TRILHAS: Record<string, string> = {
  Divertido: "pop animado, 120–128 BPM", Emocional: "piano e cordas suaves, crescendo no final", Profissional: "corporativo leve, batida discreta",
  Luxuoso: "lounge elegante, graves suaves", Urgente: "batida eletrônica rápida, 130+ BPM", Inspirador: "épico leve com crescendo",
  Descontraído: "lo-fi tranquilo", Didático: "instrumental neutro e baixo, para não competir com a fala",
};
export const trilhaPara = (tom: string) => TRILHAS[tom] ?? "instrumental leve";
