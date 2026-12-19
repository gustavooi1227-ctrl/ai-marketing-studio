import { detectarHardware, OLLAMA_URL } from "@/lib/hardware/detectar";
import { avaliar, MODELOS_LOCAIS } from "@/lib/hardware/recomendar";
import { iniciarTarefa, finalizarTarefa, cancelarTarefa } from "@/lib/hardware/tarefa";

export const maxDuration = 800;

type Body = { acao: "instalar" | "testar"; modelo: string; confirmado?: boolean };

export async function POST(req: Request) {
  const b = (await req.json()) as Body;
  const m = MODELOS_LOCAIS.find((x) => x.id === b.modelo && x.motor === "Ollama");
  if (!m) return Response.json({ erro: "Modelo não está no catálogo local do estúdio." }, { status: 400 });
  if (!b.confirmado) return Response.json({ erro: "Esta ação exige a sua autorização." }, { status: 400 });

  const h = await detectarHardware();
  if (h.ambiente === "nuvem") return Response.json({ erro: "Instalação local só funciona com o app rodando no seu computador." }, { status: 400 });
  if (!h.ollama.rodando) return Response.json({ erro: "O Ollama não está aberto. Instale/abra o Ollama (gratuito, ollama.com) e tente de novo." }, { status: 400 });
  const av = avaliar(m, h);
  if (!av.compativel) return Response.json({ erro: `Incompatível com este computador: ${av.motivo}` }, { status: 400 });

  const t = iniciarTarefa(`${b.acao === "instalar" ? "Instalando" : "Testando"} ${m.nome}`);
  if (!t) return Response.json({ erro: "Já existe uma tarefa pesada em andamento. Aguarde ou cancele." }, { status: 409 });
  const sinal = AbortSignal.any([t.controle.signal, req.signal]);

  if (b.acao === "testar") {
    try {
      const r = await fetch(`${OLLAMA_URL}/api/generate`, {
        method: "POST", signal: sinal,
        body: JSON.stringify({ model: m.id, stream: false, prompt: "Escreva um gancho de 1 frase para um anúncio de garrafa térmica.", options: { num_predict: 64 } }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? `HTTP ${r.status}`);
      const tps = d.eval_count && d.eval_duration ? d.eval_count / (d.eval_duration / 1e9) : null;
      return Response.json({
        resposta: d.response, tokensPorSegundo: tps && Math.round(tps * 10) / 10,
        segundosCarga: d.load_duration ? Math.round(d.load_duration / 1e8) / 10 : null,
        veredito: tps === null ? "sem medição" : tps >= 15 ? "rápido" : tps >= 5 ? "aceitável" : "lento para este computador",
      });
    } catch (e) {
      return Response.json({ erro: (e as Error).name === "AbortError" ? "Teste cancelado." : (e as Error).message }, { status: 500 });
    } finally { finalizarTarefa(t.id); }
  }

  // Instalação: repassa o progresso do Ollama em NDJSON (uma linha por atualização).
  const up = await fetch(`${OLLAMA_URL}/api/pull`, { method: "POST", signal: sinal, body: JSON.stringify({ model: m.id, stream: true }) })
    .catch((e) => e as Error);
  if (up instanceof Error || !up.ok || !up.body) {
    finalizarTarefa(t.id);
    return Response.json({ erro: up instanceof Error ? up.message : `Ollama respondeu HTTP ${up.status}` }, { status: 502 });
  }
  const corpo = up.body.pipeThrough(new TransformStream({ flush() { finalizarTarefa(t.id); } }));
  sinal.addEventListener("abort", () => finalizarTarefa(t.id));
  return new Response(corpo, { headers: { "Content-Type": "application/x-ndjson" } });
}

export async function DELETE() {
  return Response.json({ cancelado: cancelarTarefa() });
}
