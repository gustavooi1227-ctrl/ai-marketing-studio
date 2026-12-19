import { describe, it, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { prepararRender, validarRoteiro, duracaoDaCena, quebrarLinhas } from "./src/render.mjs";
import { rodar } from "./src/executar.mjs";
import { processarTarefa, config } from "./src/agente.mjs";

const roteiro = {
  formato: "9:16",
  cenas: [
    { tempo: "0s–2s", texto_tela: "GANCHO", fala: "Para tudo! Você precisa conhecer o Sérum." },
    { tempo: "2s–4s", texto_tela: "100% %{pts} 'aspas' : dois-pontos \\ barra", fala: "Texto com caracteres especiais; não pode executar nada." },
  ],
};
const temFfmpeg = (() => { try { execFileSync("ffmpeg", ["-version"]); return true; } catch { return false; } })();

describe("render (FFmpeg real)", () => {
  it("valida e limita a entrada", () => {
    expect(duracaoDaCena("6s–12s")).toBe(6);
    expect(duracaoDaCena("lixo")).toBe(3);
    expect(() => validarRoteiro({ cenas: [] })).toThrow(/sem cenas/);
    expect(() => validarRoteiro({ cenas: Array(21).fill({ tempo: "0-1" }) })).toThrow(/20 cenas/);
    expect(() => validarRoteiro({ cenas: Array(4).fill({ tempo: "0s–60s" }) })).toThrow(/duração/);
    expect(quebrarLinhas("um dois três quatro", 9)).toBe("um dois\ntrês\nquatro");
  });

  it.skipIf(!temFfmpeg)("gera um MP4 vertical com a duração do roteiro, com textos literais", async () => {
    const saida = path.join(tmpdir(), `ams-teste-${Date.now()}.mp4`);
    const r = await prepararRender(roteiro, saida, {});
    expect(r.args.join(" ")).not.toContain("Para tudo"); // textos nunca vão na linha de comando
    expect(r.args.filter((a) => a.includes("expansion=none")).length).toBe(1);
    await rodar("ffmpeg", r.args, { timeoutMs: 120_000 });
    await r.limpar();
    const info = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,width,height:format=duration", "-of", "json", saida], { encoding: "utf8" }));
    expect(Number(info.format.duration)).toBeCloseTo(4, 0);
    expect(info.streams.find((s) => s.codec_type === "video")).toMatchObject({ width: 720, height: 1280 });
    expect(info.streams.some((s) => s.codec_type === "audio")).toBe(true);
    expect(existsSync(r.pasta)).toBe(false);
    rmSync(saida);
  }, 120_000);
});

describe("agente", () => {
  it("exige HTTPS e token forte", () => {
    expect(() => config({ AGENTE_API_URL: "http://exemplo.com", AGENTE_TOKEN: "x".repeat(30) })).toThrow(/https/);
    expect(() => config({ AGENTE_API_URL: "https://api.exemplo.com", AGENTE_TOKEN: "curto" })).toThrow(/TOKEN/);
  });

  it.skipIf(!temFfmpeg)("processa a tarefa: renderiza, envia pelo link assinado e conclui", async () => {
    const chamadas = [];
    const api = async (caminho, corpo) => {
      chamadas.push([caminho, corpo]);
      return caminho.endsWith("/upload") ? { url: "https://storage.teste/upload?token=t", caminho: "u/resultados/t1.mp4", tipo: "video/mp4" } : { ok: true };
    };
    let enviado = 0;
    const f = async (url, init) => { enviado = init.body.length; return new Response("{}", { status: 200 }); };
    await processarTarefa({ id: "t1", tipo: "render_ffmpeg", entrada: { roteiro } }, { c: { ffmpeg: "ffmpeg", threads: 2 }, api, f, registrar: () => {} });
    expect(enviado).toBeGreaterThan(1000);
    expect(chamadas.at(-1)[1]).toMatchObject({ ok: true, resultado: { arquivo: "u/resultados/t1.mp4", tipo: "montagem_audiovisual" } });
  }, 120_000);

  it("tipo desconhecido ou roteiro inválido vira falha informada (créditos voltam)", async () => {
    const chamadas = [];
    const api = async (caminho, corpo) => { chamadas.push([caminho, corpo]); return {}; };
    await processarTarefa({ id: "t2", tipo: "video_ia", entrada: {} }, { c: {}, api, registrar: () => {} });
    await processarTarefa({ id: "t3", tipo: "render_ffmpeg", entrada: { roteiro: { cenas: [] } } }, { c: {}, api, registrar: () => {} });
    expect(chamadas).toEqual([
      ["/agente/tarefas/t2/concluir", { ok: false, erro: "tipo video_ia não suportado por este agente" }],
      ["/agente/tarefas/t3/concluir", { ok: false, erro: "roteiro sem cenas" }],
    ]);
  });
});
