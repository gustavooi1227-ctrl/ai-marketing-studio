// Montagem audiovisual de um roteiro com FFmpeg: um cartão por cena com o texto na tela e a fala,
// na duração de cada cena. Não é vídeo gerado por IA, e o resultado é descrito assim.
// Segurança: argumentos fixos (sem shell), textos sempre em arquivo com expansion=none.
import { writeFile, mkdtemp, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

export const LIMITES = { cenas: 20, texto: 400, duracaoTotal: 180 };
const FORMATOS = { "9:16": [720, 1280], "16:9": [1280, 720], "1:1": [1080, 1080], "4:5": [864, 1080] };
const FONTES = [
  "C:/Windows/Fonts/arialbd.ttf", "C:/Windows/Fonts/arial.ttf",
  "/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/Library/Fonts/Arial.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
];

export function acharFonte(preferida) {
  return [preferida, ...FONTES].find((f) => f && existsSync(f)) ?? null;
}

/** "6s–12s" → 6. Aceita traço comum ou meia-risca. */
export function duracaoDaCena(tempo) {
  const m = /(\d+(?:\.\d+)?)\s*s?\s*[–-]\s*(\d+(?:\.\d+)?)/.exec(String(tempo ?? ""));
  const d = m ? Number(m[2]) - Number(m[1]) : NaN;
  return Number.isFinite(d) && d > 0 ? Math.min(d, 60) : 3;
}

/** Valida a entrada vinda da fila. Lança erro com mensagem clara. */
export function validarRoteiro(r) {
  if (!r || typeof r !== "object" || !Array.isArray(r.cenas) || !r.cenas.length) throw new Error("roteiro sem cenas");
  if (r.cenas.length > LIMITES.cenas) throw new Error(`no máximo ${LIMITES.cenas} cenas`);
  const txt = (v) => String(v ?? "").slice(0, LIMITES.texto);
  const cenas = r.cenas.map((c) => ({ duracao: duracaoDaCena(c?.tempo), tela: txt(c?.texto_tela), fala: txt(c?.fala) }));
  const total = cenas.reduce((s, c) => s + c.duracao, 0);
  if (total > LIMITES.duracaoTotal) throw new Error(`duração acima de ${LIMITES.duracaoTotal}s`);
  const formato = FORMATOS[r.formato] ? r.formato : "9:16";
  return { cenas, formato, total };
}

export function quebrarLinhas(texto, largura) {
  const linhas = []; let atual = "";
  for (const p of String(texto).split(/\s+/).filter(Boolean)) {
    if ((atual + " " + p).trim().length > largura && atual) { linhas.push(atual); atual = p; } else atual = (atual + " " + p).trim();
  }
  if (atual) linhas.push(atual);
  return linhas.join("\n");
}

// Caminhos dentro de um filtro do FFmpeg: barras normais e ":" escapado (C:/ no Windows).
const caminhoFiltro = (p) => p.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");

/** Monta os argumentos do FFmpeg e grava os textos em arquivos temporários. */
export async function prepararRender(roteiro, saida, { fonte, threads = 2 } = {}) {
  const { cenas, formato, total } = validarRoteiro(roteiro);
  const f = acharFonte(fonte);
  if (!f) throw new Error("nenhuma fonte encontrada; defina AGENTE_FONTE com o caminho de um .ttf");
  const [w, h] = FORMATOS[formato];
  const pasta = await mkdtemp(path.join(tmpdir(), "ams-render-"));
  const args = ["-hide_banner", "-loglevel", "error", "-y"];
  const filtros = [];
  for (const [i, c] of cenas.entries()) {
    args.push("-f", "lavfi", "-t", String(c.duracao), "-i", `color=c=0x0a0a0a:s=${w}x${h}:r=30`);
    const tela = path.join(pasta, `tela-${i}.txt`), fala = path.join(pasta, `fala-${i}.txt`);
    await writeFile(tela, quebrarLinhas(c.tela, 18));
    await writeFile(fala, quebrarLinhas(c.fala, 30));
    const base = `fontfile='${caminhoFiltro(f)}':expansion=none:x=(w-text_w)/2`;
    filtros.push(`[${i}:v]drawbox=x=0:y=0:w=iw:h=12:color=0xc8f560:t=fill,` +
      `drawtext=${base}:textfile='${caminhoFiltro(tela)}':fontcolor=0xc8f560:fontsize=${Math.round(w / 13)}:y=h*0.18:line_spacing=12,` +
      `drawtext=${base}:textfile='${caminhoFiltro(fala)}':fontcolor=white:fontsize=${Math.round(w / 22)}:y=h*0.55:line_spacing=14,format=yuv420p[v${i}]`);
  }
  args.push("-f", "lavfi", "-t", String(total), "-i", "anullsrc=r=44100:cl=stereo");
  filtros.push(`${cenas.map((_, i) => `[v${i}]`).join("")}concat=n=${cenas.length}:v=1:a=0[v]`);
  args.push("-filter_complex", filtros.join(";"), "-map", "[v]", "-map", `${cenas.length}:a`,
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-c:a", "aac", "-b:a", "96k",
    "-threads", String(threads), "-movflags", "+faststart", "-shortest", saida);
  return { args, pasta, total, formato, limpar: () => rm(pasta, { recursive: true, force: true }) };
}
