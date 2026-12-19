// Agente local do AI Marketing Studio.
// - Só faz conexões de SAÍDA para a API (HTTPS). Nenhuma porta do PC fica aberta.
// - Só executa os tipos de tarefa fixos daqui; nunca recebe comandos livres.
// - Uma tarefa por vez, com prioridade baixa, tempo limite e Ctrl+C para cancelar.
import { readFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prepararRender } from "./render.mjs";
import { rodar } from "./executar.mjs";

export function config(env = process.env) {
  const c = {
    api: (env.AGENTE_API_URL ?? "").replace(/\/$/, ""),
    token: env.AGENTE_TOKEN ?? "",
    ffmpeg: env.AGENTE_FFMPEG ?? "ffmpeg",
    fonte: env.AGENTE_FONTE,
    intervaloMs: Number(env.AGENTE_INTERVALO_MS ?? 10_000),
    threads: Number(env.AGENTE_THREADS ?? 2),
  };
  if (!/^https:\/\//.test(c.api) && !/^http:\/\/(localhost|127\.0\.0\.1)/.test(c.api)) throw new Error("AGENTE_API_URL precisa ser https:// (ou localhost em desenvolvimento)");
  if (c.token.length < 24) throw new Error("AGENTE_TOKEN ausente ou curto demais");
  return c;
}

export function clienteApi(c, f = fetch) {
  return async (caminho, corpo) => {
    const r = await f(`${c.api}${caminho}`, { method: "POST", headers: { Authorization: `Bearer ${c.token}`, "Content-Type": "application/json" }, body: JSON.stringify(corpo ?? {}) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.erro ?? `API respondeu ${r.status}`);
    return d;
  };
}

/** Executa uma tarefa já reservada e informa o resultado. Erros viram "falhou" (créditos voltam). */
export async function processarTarefa(t, { c, api, f = fetch, sinal, registrar = console.log }) {
  try {
    if (t.tipo !== "render_ffmpeg") throw new Error(`tipo ${t.tipo} não suportado por este agente`);
    const saida = path.join(tmpdir(), `ams-${t.id}.mp4`);
    const r = await prepararRender(t.entrada?.roteiro, saida, { fonte: c.fonte, threads: c.threads });
    try {
      registrar(`Montando ${r.total}s em ${r.formato}…`);
      await rodar(c.ffmpeg, r.args, { timeoutMs: Math.max(60_000, r.total * 20_000), sinal });
    } finally { await r.limpar(); }
    const up = await api(`/agente/tarefas/${t.id}/upload`, { extensao: "mp4" });
    const bytes = await readFile(saida);
    const envio = await f(up.url, { method: "PUT", headers: { "Content-Type": up.tipo }, body: bytes });
    if (!envio.ok) throw new Error(`upload recusado (${envio.status})`);
    await api(`/agente/tarefas/${t.id}/concluir`, { ok: true, resultado: { arquivo: up.caminho, bytes: (await stat(saida)).size, segundos: r.total, tipo: "montagem_audiovisual" } });
    registrar(`Tarefa ${t.id} concluída.`);
  } catch (e) {
    registrar(`Tarefa ${t.id} falhou: ${e.message}`);
    await api(`/agente/tarefas/${t.id}/concluir`, { ok: false, erro: e.message }).catch(() => {});
  }
}

export async function laco({ c, api, sinal, registrar = console.log }) {
  registrar(`Agente ligado. Consultando ${c.api} a cada ${c.intervaloMs / 1000}s. Ctrl+C para parar.`);
  while (!sinal.aborted) {
    try {
      const { tarefa } = await api("/agente/proxima", { tipos: ["render_ffmpeg"] });
      if (tarefa) { await processarTarefa(tarefa, { c, api, sinal, registrar }); continue; }
    } catch (e) { registrar(`Sem conexão com a API: ${e.message}`); }
    await new Promise((r) => { const t = setTimeout(r, c.intervaloMs); sinal.addEventListener("abort", () => { clearTimeout(t); r(); }, { once: true }); });
  }
  registrar("Agente parado.");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const c = config();
  const ctrl = new AbortController();
  process.on("SIGINT", () => ctrl.abort());
  await laco({ c, api: clienteApi(c), sinal: ctrl.signal });
}
