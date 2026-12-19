import { generateText } from "ai";
import { ESTILOS } from "@/data/estilos";
import { MODELOS_TEXTO } from "@/lib/modelos";
import { erroIA } from "@/lib/erroIA";

export const maxDuration = 120;

type Body = {
  estiloId: string; duracao: number; tom: string; objetivo: string; modelo?: string; extra?: string;
  produto?: { nome: string; descricao: string; preco: string; publico: string };
  personagem?: string;
};

function roteiroLocal(b: Body) {
  const e = ESTILOS.find((x) => x.id === b.estiloId) ?? ESTILOS[0];
  const nome = b.produto?.nome || "seu produto";
  const fatia = Math.max(1, Math.round(b.duracao / e.estrutura.length));
  return {
    titulo: `${e.nome} — ${nome}`,
    gancho: `Para tudo! Você precisa conhecer ${nome}.`,
    cenas: e.estrutura.map((etapa, i) => ({
      tempo: `${i * fatia}s–${Math.min(b.duracao, (i + 1) * fatia)}s`,
      visual: `${etapa}: ${b.personagem ? "personagem" : "cena"} com ${nome} em destaque.`,
      fala: i === 0 ? `Para tudo! Você precisa conhecer ${nome}.` : i === e.estrutura.length - 1 ? `Corre no link e garante o seu ${nome}!` : `${etapa} — ${b.produto?.descricao || "veja como é simples"}.`,
      texto_tela: etapa.toUpperCase(),
      prompt_video: `${e.descricao} ${etapa}. ${b.personagem ?? ""} Product: ${nome}. Vertical marketing video, ${b.tom} tone, cinematic lighting.`,
    })),
    cta: `Garanta já o seu ${nome}!`,
    legenda: `${nome}: ${b.produto?.descricao || ""}`.trim(),
    hashtags: ["#marketing", "#publi", "#oferta"],
    aviso: "Roteiro modelo (configure AI_GATEWAY_API_KEY para roteiros gerados por IA).",
  };
}

export async function POST(req: Request) {
  const b = (await req.json()) as Body;
  const e = ESTILOS.find((x) => x.id === b.estiloId);
  if (!e) return Response.json({ erro: "Estilo não encontrado" }, { status: 400 });

  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN) {
    return Response.json(roteiroLocal(b));
  }

  const modelo = MODELOS_TEXTO.some((m) => m.id === b.modelo) ? b.modelo! : MODELOS_TEXTO[0].id;
  const prompt = `Você é um roteirista sênior de vídeos de marketing para redes sociais no Brasil.
Crie um roteiro em português do Brasil.

ESTILO: ${e.nome} (${e.categoria}) — ${e.descricao}
ESTRUTURA OBRIGATÓRIA DAS CENAS: ${e.estrutura.join(" > ")}
DURAÇÃO TOTAL: ${b.duracao} segundos | FORMATO: ${e.formato}
TOM: ${b.tom} | OBJETIVO: ${b.objetivo}
PRODUTO: ${b.produto ? `${b.produto.nome} — ${b.produto.descricao}. Preço: ${b.produto.preco || "não informado"}. Público: ${b.produto.publico || "geral"}` : "não informado"}
PERSONAGEM: ${b.personagem || "sem personagem fixo"}
${b.extra ? `INSTRUÇÕES EXTRAS: ${b.extra}` : ""}

Responda APENAS com JSON válido (sem markdown) neste formato:
{"titulo":"","gancho":"","cenas":[{"tempo":"0s–3s","visual":"descrição da cena","fala":"fala do personagem/narração","texto_tela":"texto curto na tela","prompt_video":"prompt detalhado EM INGLÊS para gerar esta cena em IA de vídeo, descrevendo personagem (sempre igual), produto, câmera, luz e movimento"}],"cta":"","legenda":"legenda para o post","hashtags":["#..."]}
Uma cena por etapa da estrutura. Falas naturais e curtas que caibam no tempo.`;

  try {
    const { text } = await generateText({ model: modelo, prompt, maxRetries: 1 });
    const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    return Response.json(json);
  } catch (err) {
    return Response.json({ ...roteiroLocal(b), aviso: `IA indisponível: ${await erroIA(err)} Mostrando roteiro modelo.` });
  }
}
