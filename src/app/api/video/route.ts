import { experimental_generateVideo as generateVideo } from "ai";
import { gateway } from "@ai-sdk/gateway";
import { put } from "@vercel/blob";
import { obterModelo } from "@/lib/catalogo";
import { estimarCusto, duracaoValida } from "@/lib/catalogo-core";
import { erroIA } from "@/lib/erroIA";

export const maxDuration = 800;

type Body = {
  prompt: string; modelo: string; duracao: number; formato: string; resolucao?: string;
  imagem?: string; audio: boolean;
  confirmado: boolean; custoAceitoUsd: number | null;
};

export async function POST(req: Request) {
  const b = (await req.json()) as Body;
  const m = await obterModelo(b.modelo);
  if (!m) return Response.json({ erro: "Modelo não encontrado no catálogo atual do AI Gateway." }, { status: 400 });
  if (!b.prompt?.trim()) return Response.json({ erro: "Escreva um prompt" }, { status: 400 });
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN) {
    return Response.json({ erro: "Configure a variável AI_GATEWAY_API_KEY (Vercel AI Gateway) para gerar vídeos." }, { status: 501 });
  }

  const duracao = duracaoValida(m, b.duracao);
  const resolucao = b.resolucao && m.resolucoes.includes(b.resolucao) ? b.resolucao : undefined;
  const comImagem = !!(m.aceitaImagem && b.imagem);
  const estimado = estimarCusto(m, { duracao, resolucao, audio: b.audio, comImagem });

  // Proteções contra gasto não autorizado (o servidor recalcula; não confia no navegador).
  if (!b.confirmado) return Response.json({ erro: "Geração paga exige confirmação do usuário." }, { status: 400 });
  if (estimado !== null && (b.custoAceitoUsd === null || estimado > b.custoAceitoUsd + 0.0001)) {
    return Response.json({ erro: `O custo mudou para US$ ${estimado.toFixed(2)}. Confirme novamente.` }, { status: 409 });
  }
  const teto = Number(process.env.LIMITE_USD_POR_GERACAO ?? 5);
  if (estimado !== null && estimado > teto) {
    return Response.json({ erro: `Custo estimado (US$ ${estimado.toFixed(2)}) acima do limite por geração do servidor (US$ ${teto.toFixed(2)}).` }, { status: 403 });
  }

  const imagem = comImagem ? new Uint8Array(Buffer.from(b.imagem!.split(",")[1], "base64")) : undefined;
  const inicio = Date.now();
  try {
    const r = await generateVideo({
      model: m.id,
      prompt: imagem ? { image: imagem, text: b.prompt } : b.prompt,
      aspectRatio: (imagem ? "adaptive" : b.formato) as `${number}:${number}`,
      duration: duracao,
      ...(resolucao ? { resolution: resolucao as `${number}x${number}` } : {}),
      ...(m.audio ? { generateAudio: b.audio } : {}),
      maxRetries: 0, // nunca repetir automaticamente uma geração paga
    });

    // Custo real informado pelo Gateway, quando disponível.
    let custoRealUsd: number | null = null;
    const genId = (r.providerMetadata as Record<string, Record<string, unknown>> | undefined)?.gateway?.generationId;
    if (typeof genId === "string") {
      try { custoRealUsd = (await gateway.getGenerationInfo({ id: genId })).totalCost; } catch {}
    }

    let url = `data:video/mp4;base64,${r.video.base64}`;
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`videos/${Date.now()}.mp4`, Buffer.from(r.video.uint8Array), {
        access: "public", contentType: "video/mp4", addRandomSuffix: true,
      });
      url = blob.url;
    }
    return Response.json({ url, duracao, resolucao, custoEstimadoUsd: estimado, custoRealUsd, segundos: Math.round((Date.now() - inicio) / 1000) });
  } catch (err) {
    return Response.json({ erro: await erroIA(err), custoEstimadoUsd: estimado }, { status: 500 });
  }
}
