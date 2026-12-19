import "server-only";
import os from "node:os";
import { execFile } from "node:child_process";
import { statfs, readFile } from "node:fs/promises";
import type { GPU, Hardware } from "./tipos";

// Somente LEITURA: nenhum comando aqui instala, altera ou grava nada no computador.

const GB = 1024 ** 3;
const r1 = (n: number) => Math.round(n * 10) / 10;
export const OLLAMA_URL = process.env.OLLAMA_URL ?? "http://127.0.0.1:11434";
export const COMFYUI_URL = process.env.COMFYUI_URL ?? "http://127.0.0.1:8188";

function rodar(cmd: string, args: string[], timeout = 8000): Promise<string | null> {
  return new Promise((ok) => {
    execFile(cmd, args, { timeout, windowsHide: true, maxBuffer: 4 * 1024 * 1024 }, (err, stdout) => ok(err ? null : String(stdout).trim()));
  });
}
const ps = (script: string) => rodar("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], 15000);

async function getJson<T>(url: string, ms = 2500): Promise<T | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(ms), cache: "no-store" });
    return r.ok ? ((await r.json()) as T) : null;
  } catch { return null; }
}

function fabricante(nome: string): GPU["fabricante"] {
  if (/nvidia|geforce|rtx|gtx|quadro|tesla/i.test(nome)) return "NVIDIA";
  if (/amd|radeon/i.test(nome)) return "AMD";
  if (/intel|iris|uhd|arc/i.test(nome)) return "Intel";
  if (/apple/i.test(nome)) return "Apple";
  return "Outro";
}

async function gpusNvidiaSmi(): Promise<GPU[]> {
  const out = await rodar("nvidia-smi", ["--query-gpu=name,memory.total,memory.free", "--format=csv,noheader,nounits"]);
  if (!out) return [];
  return out.split(/\r?\n/).filter(Boolean).map((l) => {
    const [nome, total, livre] = l.split(",").map((s) => s.trim());
    return { nome, fabricante: "NVIDIA", vramTotalGB: r1(+total / 1024), vramLivreGB: r1(+livre / 1024), dedicada: true, fonte: "nvidia-smi" };
  });
}

async function detectarWindows() {
  const json = await ps(
    "$o=Get-CimInstance Win32_OperatingSystem|Select-Object Caption,Version,BuildNumber;" +
    "$g=Get-CimInstance Win32_VideoController|Select-Object Name,AdapterRAM;" +
    // VRAM real (64 bits) fica no registro; AdapterRAM do CIM é limitado a 4 GB.
    "$r=Get-ItemProperty 'HKLM:\\SYSTEM\\ControlSet001\\Control\\Class\\{4d36e968-e325-11ce-bfc1-08002be10318}\\0*' -ErrorAction SilentlyContinue|Select-Object DriverDesc,'HardwareInformation.qwMemorySize';" +
    "@{os=$o;gpus=@($g);reg=@($r)}|ConvertTo-Json -Depth 4 -Compress");
  if (!json) return null;
  try {
    const d = JSON.parse(json);
    const reg: Record<string, number> = {};
    for (const x of d.reg ?? []) if (x?.DriverDesc && x["HardwareInformation.qwMemorySize"]) reg[x.DriverDesc] = Number(x["HardwareInformation.qwMemorySize"]);
    const gpus: GPU[] = (d.gpus ?? []).filter((g: { Name?: string }) => g?.Name && !/basic display|remote/i.test(g.Name)).map((g: { Name: string; AdapterRAM?: number }) => {
      const bytes = reg[g.Name] ?? g.AdapterRAM ?? 0;
      const fab = fabricante(g.Name);
      const integrada = fab === "Intel" && !/arc/i.test(g.Name) || /vega \d+ graphics|radeon\(tm\) graphics/i.test(g.Name);
      return { nome: g.Name, fabricante: fab, vramTotalGB: bytes ? r1(bytes / GB) : null, vramLivreGB: null, dedicada: !integrada, fonte: reg[g.Name] ? "Registro do Windows" : "CIM (máx. 4 GB)" };
    });
    return { os: d.os as { Caption: string; Version: string; BuildNumber: string }, gpus };
  } catch { return null; }
}

async function detectarMac(): Promise<GPU[]> {
  const out = await rodar("system_profiler", ["SPDisplaysDataType", "-json"]);
  if (!out) return [];
  try {
    const itens = JSON.parse(out).SPDisplaysDataType ?? [];
    return itens.map((g: { sppci_model?: string; spdisplays_vram?: string }) => {
      const nome = g.sppci_model ?? "GPU";
      const apple = /apple/i.test(nome);
      const vram = g.spdisplays_vram ? parseFloat(g.spdisplays_vram) / (/mb/i.test(g.spdisplays_vram) ? 1024 : 1) : null;
      // Apple Silicon usa memória unificada: a "VRAM" é parte da RAM.
      return { nome, fabricante: fabricante(nome), vramTotalGB: apple ? null : vram, vramLivreGB: null, dedicada: !apple, fonte: apple ? "memória unificada" : "system_profiler" };
    });
  } catch { return []; }
}

async function ramDisponivel(): Promise<number> {
  if (process.platform === "linux") {
    const m = (await readFile("/proc/meminfo", "utf8").catch(() => "")).match(/MemAvailable:\s+(\d+)/);
    if (m) return +m[1] / 1024 ** 2;
  }
  return os.freemem() / GB;
}

export async function detectarHardware(): Promise<Hardware> {
  const avisos: string[] = [];
  if (process.env.VERCEL) {
    avisos.push("O app está rodando na nuvem (Vercel). Os dados abaixo são do servidor, não do seu computador. Rode o app no seu computador para o diagnóstico real.");
  }
  const plataforma = process.platform;
  const cpus = os.cpus();
  const [win, nvidia, mac, ram, disco, ollamaVer, ollamaTags, ollamaBin, comfy, py, ff] = await Promise.all([
    plataforma === "win32" ? detectarWindows() : null,
    gpusNvidiaSmi(),
    plataforma === "darwin" ? detectarMac() : Promise.resolve([] as GPU[]),
    ramDisponivel(),
    statfs(plataforma === "win32" ? process.cwd().slice(0, 3) : os.homedir()).catch(() => null),
    getJson<{ version: string }>(`${OLLAMA_URL}/api/version`),
    getJson<{ models: { name: string; size: number }[] }>(`${OLLAMA_URL}/api/tags`),
    rodar("ollama", ["--version"]),
    getJson<{ system?: { comfyui_version?: string }; devices?: { name: string; type: string; vram_total: number; vram_free: number }[] }>(`${COMFYUI_URL}/system_stats`),
    rodar(plataforma === "win32" ? "python" : "python3", ["--version"]),
    rodar("ffmpeg", ["-version"]),
  ]);

  // GPUs: nvidia-smi é a fonte mais precisa para NVIDIA; completa com Windows/macOS.
  let gpus: GPU[] = [...nvidia];
  for (const g of [...(win?.gpus ?? []), ...mac]) if (!gpus.some((n) => n.nome === g.nome)) gpus.push(g);
  if (plataforma === "linux" && !gpus.length) {
    const lspci = await rodar("lspci", []);
    for (const l of lspci?.split("\n").filter((x) => /VGA|3D controller/i.test(x)) ?? []) {
      const nome = l.split(": ").slice(1).join(": ");
      gpus.push({ nome, fabricante: fabricante(nome), vramTotalGB: null, vramLivreGB: null, dedicada: !/intel/i.test(nome), fonte: "lspci" });
    }
  }
  // ComfyUI informa a VRAM real que ele enxerga.
  const devComfy = comfy?.devices?.find((d) => d.type !== "cpu");
  if (devComfy) gpus = gpus.map((g) => g.vramTotalGB === null && devComfy.name.includes(g.nome.split(" ").slice(-2).join(" "))
    ? { ...g, vramTotalGB: r1(devComfy.vram_total / GB), vramLivreGB: r1(devComfy.vram_free / GB), fonte: "ComfyUI" } : g);

  const cuda = gpus.some((g) => g.fabricante === "NVIDIA" && g.fonte === "nvidia-smi") || nvidia.length > 0;
  const metal = plataforma === "darwin" && os.arch() === "arm64";
  const directml = plataforma === "win32" && gpus.some((g) => g.dedicada || g.fabricante !== "Outro");

  const build = win?.os.BuildNumber;
  const winOk = plataforma !== "win32" || (build ? +build >= 19045 : true);
  const ollamaInst = !!(ollamaBin || ollamaVer);
  const vramMax = Math.max(0, ...gpus.map((g) => g.vramTotalGB ?? 0));

  let comfyCompat: Hardware["comfyui"]["compatibilidade"] = "incompativel";
  let comfyMotivo = "Sem GPU dedicada compatível: geração de imagem/vídeo local seria lenta demais na CPU.";
  if (cuda && vramMax >= 4) { comfyCompat = "boa"; comfyMotivo = `GPU NVIDIA com CUDA (${vramMax} GB de VRAM).`; }
  else if (metal) { comfyCompat = "limitada"; comfyMotivo = "Apple Silicon (Metal/MPS): funciona, mas modelos de vídeo são lentos e alguns não são suportados."; }
  else if (gpus.some((g) => g.fabricante === "AMD" && g.dedicada)) { comfyCompat = "limitada"; comfyMotivo = "GPU AMD: suporte via DirectML/ROCm, com desempenho e compatibilidade limitados."; }
  else if (cuda) { comfyCompat = "limitada"; comfyMotivo = "GPU NVIDIA com pouca VRAM (< 4 GB)."; }

  return {
    ambiente: process.env.VERCEL ? "nuvem" : "local",
    so: {
      plataforma,
      nome: win?.os.Caption ?? (plataforma === "darwin" ? "macOS" : plataforma === "linux" ? "Linux" : plataforma),
      versao: win?.os.Version ?? os.release(),
      build,
      arquitetura: os.arch(),
    },
    cpu: { modelo: cpus[0]?.model?.trim() ?? "desconhecido", nucleos: Math.max(1, Math.round(cpus.length / (/(intel|amd)/i.test(cpus[0]?.model ?? "") ? 2 : 1))), threads: cpus.length },
    ramTotalGB: r1(os.totalmem() / GB),
    ramDisponivelGB: r1(ram),
    gpus,
    discoLivreGB: disco ? r1((disco.bavail * disco.bsize) / GB) : null,
    discoCaminho: plataforma === "win32" ? process.cwd().slice(0, 3) : os.homedir(),
    aceleracao: {
      cuda, metal, directml,
      detalhes: cuda ? "NVIDIA CUDA disponível" : metal ? "Apple Metal disponível" : directml ? "DirectML provável (Windows com GPU DirectX 12)" : "Sem aceleração de GPU detectada: apenas CPU",
    },
    ollama: {
      instalado: ollamaInst,
      rodando: !!ollamaVer,
      versao: ollamaVer?.version ?? (ollamaBin?.match(/\d+\.\d+(\.\d+)?/)?.[0] || undefined),
      modelos: (ollamaTags?.models ?? []).map((m) => ({ nome: m.name, tamanhoGB: r1(m.size / GB) })),
      compativel: winOk && ["win32", "darwin", "linux"].includes(plataforma),
      motivo: !winOk ? "O Ollama exige Windows 10 22H2 (build 19045) ou mais novo." : ollamaVer ? "Ollama em execução." : ollamaInst ? "Ollama instalado, mas não está aberto." : "Compatível; Ollama ainda não instalado (download gratuito em ollama.com).",
    },
    comfyui: {
      rodando: !!comfy, url: COMFYUI_URL, versao: comfy?.system?.comfyui_version,
      vramGB: devComfy ? r1(devComfy.vram_total / GB) : null,
      compatibilidade: comfyCompat,
      motivo: (comfy ? "ComfyUI em execução. " : "ComfyUI não encontrado em " + COMFYUI_URL + ". ") + comfyMotivo,
    },
    ferramentas: { python: py?.replace(/^Python\s*/i, "") ?? undefined, ffmpeg: ff?.match(/ffmpeg version (\S+)/)?.[1] },
    detectadoEm: new Date().toISOString(),
    avisos,
  };
}
