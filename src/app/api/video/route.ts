import { experimental_generateVideo as generateVideo } from "ai";
import { put } from "@vercel/blob";
import { MODELOS_VIDEO } from "@/lib/modelos";
import { erroIA } from "@/lib/erroIA";

export const maxDuration = 800;

type Body = { prompt: string; modelo: string; duracao: number; formato: string; imagem?: string; audio: boolean };

export async function POST(req: Request) {
  const b = (await req.json()) as Body;
  const m = MODELOS_VIDEO.find((x) => x.id === b.modelo);
  if (!m) return Response.json({ erro: "Modelo inválido" }, { status: 400 });
  if (!b.prompt?.trim()) return Response.json({ erro: "Escreva um prompt" }, { status: 400 });
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN) {
    return Response.json(
      { erro: "Configure a variável AI_GATEWAY_API_KEY (Vercel AI Gateway) para gerar vídeos de verdade." },
      { status: 501 },
    );
  }

  const duracao = m.duracoes.includes(b.duracao) ? b.duracao : m.duracoes[m.duracoes.length - 1];
  const usaImagem = m.imagem && b.imagem;
  const imagem = usaImagem ? Buffer.from(b.imagem!.split(",")[1], "base64") : undefined;

  try {
    const { video } = await generateVideo({
      model: m.id,
      prompt: imagem ? { image: new Uint8Array(imagem), text: b.prompt } : b.prompt,
      aspectRatio: (imagem ? "adaptive" : b.formato) as `${number}:${number}`,
      duration: duracao,
      maxRetries: 1,
      ...(m.audio ? { generateAudio: b.audio } : {}),
    });

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`videos/${Date.now()}.mp4`, Buffer.from(video.uint8Array), {
        access: "public", contentType: "video/mp4", addRandomSuffix: true,
      });
      return Response.json({ url: blob.url, duracao });
    }
    return Response.json({ url: `data:video/mp4;base64,${video.base64}`, duracao });
  } catch (err) {
    return Response.json({ erro: await erroIA(err) }, { status: 500 });
  }
}
