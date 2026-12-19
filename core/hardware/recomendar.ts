import type { Hardware } from "./tipos";

// Catálogo de modelos LOCAIS e GRATUITOS.
// Tamanhos: Ollama = tamanho publicado na biblioteca ollama.com; Whisper = arquivos ggml do whisper.cpp;
// ComfyUI = soma aproximada dos arquivos oficiais (o tamanho exato é confirmado no download).
export type ModeloLocal = {
  id: string; nome: string; tipo: "texto" | "transcricao" | "narracao" | "imagem" | "video";
  motor: "Ollama" | "whisper.cpp" | "Piper" | "ComfyUI";
  tamanhoGB: number; aproximado?: boolean;
  ramMinGB: number;       // para rodar na CPU
  vramMinGB?: number;     // obrigatório quando só roda em GPU
  exigeCuda?: boolean;
  qualidade: 1 | 2 | 3 | 4 | 5;
  licenca: string;
  nota: string;
  instalavelPeloApp: boolean; // true = o app instala (com sua autorização); false = instruções manuais
};

export const MODELOS_LOCAIS: ModeloLocal[] = [
  // Texto (roteiros) — via Ollama
  { id: "gemma3:1b", nome: "Gemma 3 1B", tipo: "texto", motor: "Ollama", tamanhoGB: 0.8, ramMinGB: 2, qualidade: 2, licenca: "Gemma Terms of Use", nota: "O mais leve. Roteiros simples.", instalavelPeloApp: true },
  { id: "llama3.2:3b", nome: "Llama 3.2 3B", tipo: "texto", motor: "Ollama", tamanhoGB: 2.0, ramMinGB: 4, qualidade: 3, licenca: "Llama 3.2 Community License", nota: "Bom equilíbrio para máquinas modestas.", instalavelPeloApp: true },
  { id: "qwen2.5:3b", nome: "Qwen 2.5 3B", tipo: "texto", motor: "Ollama", tamanhoGB: 1.9, ramMinGB: 4, qualidade: 3, licenca: "Qwen Research License", nota: "Multilíngue; bom em português e em JSON estruturado.", instalavelPeloApp: true },
  { id: "gemma3:4b", nome: "Gemma 3 4B", tipo: "texto", motor: "Ollama", tamanhoGB: 3.3, ramMinGB: 6, qualidade: 4, licenca: "Gemma Terms of Use", nota: "Superior: só com recursos suficientes.", instalavelPeloApp: true },
  { id: "qwen2.5:7b", nome: "Qwen 2.5 7B", tipo: "texto", motor: "Ollama", tamanhoGB: 4.7, ramMinGB: 8, qualidade: 4, licenca: "Apache 2.0", nota: "Superior: roteiros mais criativos e consistentes.", instalavelPeloApp: true },
  { id: "gemma3:12b", nome: "Gemma 3 12B", tipo: "texto", motor: "Ollama", tamanhoGB: 8.1, ramMinGB: 16, vramMinGB: 10, qualidade: 5, licenca: "Gemma Terms of Use", nota: "Superior: exige GPU com ≥ 10 GB ou 16 GB de RAM livre.", instalavelPeloApp: true },
  // Transcrição — whisper.cpp (VRAM/RAM conforme README oficial do Whisper)
  { id: "whisper-tiny", nome: "Whisper tiny", tipo: "transcricao", motor: "whisper.cpp", tamanhoGB: 0.075, ramMinGB: 1, qualidade: 1, licenca: "MIT", nota: "Rápido, menos preciso em português.", instalavelPeloApp: false },
  { id: "whisper-base", nome: "Whisper base", tipo: "transcricao", motor: "whisper.cpp", tamanhoGB: 0.142, ramMinGB: 1, qualidade: 2, licenca: "MIT", nota: "Legendas aceitáveis em áudio limpo.", instalavelPeloApp: false },
  { id: "whisper-small", nome: "Whisper small", tipo: "transcricao", motor: "whisper.cpp", tamanhoGB: 0.466, ramMinGB: 2, qualidade: 3, licenca: "MIT", nota: "Boa precisão em português.", instalavelPeloApp: false },
  { id: "whisper-medium", nome: "Whisper medium", tipo: "transcricao", motor: "whisper.cpp", tamanhoGB: 1.5, ramMinGB: 5, qualidade: 4, licenca: "MIT", nota: "Alta precisão; lento sem GPU.", instalavelPeloApp: false },
  // Narração — Piper (vozes pt_BR: lista e licença lidas ao vivo do repositório oficial)
  { id: "piper", nome: "Piper TTS (vozes pt_BR)", tipo: "narracao", motor: "Piper", tamanhoGB: 0.07, aproximado: true, ramMinGB: 1, qualidade: 3, licenca: "MIT (motor); cada voz tem licença própria", nota: "Roda bem até em CPU fraca. Verifique a licença da voz para uso comercial.", instalavelPeloApp: false },
  // Imagem/vídeo — ComfyUI
  { id: "sd15", nome: "Stable Diffusion 1.5", tipo: "imagem", motor: "ComfyUI", tamanhoGB: 4.3, aproximado: true, ramMinGB: 8, vramMinGB: 4, qualidade: 2, licenca: "CreativeML OpenRAIL-M", nota: "Imagens 512px; leve.", instalavelPeloApp: false },
  { id: "sdxl", nome: "Stable Diffusion XL", tipo: "imagem", motor: "ComfyUI", tamanhoGB: 6.9, aproximado: true, ramMinGB: 16, vramMinGB: 8, qualidade: 4, licenca: "CreativeML OpenRAIL++-M", nota: "Imagens 1024px, ótimas para capas e storyboard.", instalavelPeloApp: false },
  { id: "wan21-t2v-1.3b", nome: "Wan 2.1 T2V 1.3B", tipo: "video", motor: "ComfyUI", tamanhoGB: 10, aproximado: true, ramMinGB: 16, vramMinGB: 8.2, exigeCuda: true, qualidade: 3, licenca: "Apache 2.0", nota: "Vídeo por IA local (480p, ~5 s). Oficial: 8,19 GB de VRAM.", instalavelPeloApp: false },
  { id: "wan22-ti2v-5b", nome: "Wan 2.2 TI2V 5B", tipo: "video", motor: "ComfyUI", tamanhoGB: 16, aproximado: true, ramMinGB: 32, vramMinGB: 24, exigeCuda: true, qualidade: 4, licenca: "Apache 2.0", nota: "Texto/imagem→vídeo 720p. Oficial: GPU tipo RTX 4090 (24 GB).", instalavelPeloApp: false },
];

export type Nivel = "Básico" | "Intermediário" | "Avançado";
export type Avaliacao = { modelo: ModeloLocal; compativel: boolean; motivo: string; instalado: boolean; recomendado: boolean };

export type Diagnostico = {
  nivel: Nivel;
  pontos: { gpu: number; ram: number; cpu: number; disco: number; total: number };
  explicacaoNivel: string[];
  avaliacoes: Avaliacao[];
  espacoNecessarioGB: number;
  funcionalidades: { nome: string; disponivel: boolean; detalhe: string }[];
  limitacoes: string[];
  melhorConfiguracao: string[];
};

const vramCuda = (h: Hardware) => Math.max(0, ...h.gpus.filter((g) => g.fabricante === "NVIDIA").map((g) => g.vramTotalGB ?? 0));

/** Classifica considerando GPU/VRAM, RAM DISPONÍVEL, CPU e disco — não só a RAM total. */
export function classificar(h: Hardware) {
  const vram = vramCuda(h);
  const explic: string[] = [];
  let gpu = 0;
  if (h.aceleracao.cuda && vram >= 12) { gpu = 3; explic.push(`GPU NVIDIA com ${vram} GB de VRAM (+3)`); }
  else if (h.aceleracao.cuda && vram >= 6) { gpu = 2; explic.push(`GPU NVIDIA com ${vram} GB de VRAM (+2)`); }
  else if (h.aceleracao.metal && h.ramTotalGB >= 16) { gpu = 2; explic.push("Apple Silicon com ≥ 16 GB de memória unificada (+2)"); }
  else if (h.gpus.some((g) => g.dedicada)) { gpu = 1; explic.push("GPU dedicada sem CUDA ou com pouca VRAM (+1)"); }
  else explic.push("Sem GPU dedicada (+0)");
  const ram = h.ramDisponivelGB >= 16 ? 2 : h.ramDisponivelGB >= 8 ? 1 : 0;
  explic.push(`${h.ramDisponivelGB} GB de RAM disponível (+${ram})`);
  const cpu = h.cpu.nucleos >= 8 ? 1 : 0;
  explic.push(`${h.cpu.nucleos} núcleos de CPU (+${cpu})`);
  const disco = h.discoLivreGB === null ? 0 : h.discoLivreGB >= 50 ? 1 : 0;
  explic.push(h.discoLivreGB === null ? "Espaço em disco desconhecido (+0)" : `${h.discoLivreGB} GB livres em disco (+${disco})`);
  const total = gpu + ram + cpu + disco;
  let nivel: Nivel = total >= 6 && gpu >= 3 ? "Avançado" : total >= 3 ? "Intermediário" : "Básico";
  if (h.discoLivreGB !== null && h.discoLivreGB < 10) { nivel = "Básico"; explic.push("Menos de 10 GB livres: limitado a Básico"); }
  return { nivel, pontos: { gpu, ram, cpu, disco, total }, explicacaoNivel: explic };
}

export function avaliar(m: ModeloLocal, h: Hardware): { compativel: boolean; motivo: string } {
  const vram = vramCuda(h);
  const livre = h.discoLivreGB ?? Infinity;
  if (m.tamanhoGB + 2 > livre) return { compativel: false, motivo: `Precisa de ~${m.tamanhoGB} GB e há ${h.discoLivreGB} GB livres.` };
  if (m.exigeCuda && !h.aceleracao.cuda) return { compativel: false, motivo: "Exige GPU NVIDIA com CUDA." };
  if (m.motor === "ComfyUI" && m.vramMinGB) {
    const v = h.aceleracao.cuda ? vram : h.aceleracao.metal ? h.ramTotalGB * 0.6 : 0;
    if (v < m.vramMinGB) return { compativel: false, motivo: `Exige ${m.vramMinGB} GB de VRAM; disponível: ${v ? v.toFixed(1) + " GB" : "nenhuma"}.` };
    return { compativel: true, motivo: `VRAM suficiente (${v.toFixed(1)} GB).` };
  }
  const naGpu = !!m.vramMinGB && vram >= m.vramMinGB;
  if (naGpu) return { compativel: true, motivo: `Roda na GPU (${vram} GB de VRAM).` };
  if (h.ramDisponivelGB < m.ramMinGB) return { compativel: false, motivo: `Precisa de ${m.ramMinGB} GB de RAM livre; há ${h.ramDisponivelGB} GB.` };
  if (m.motor === "Ollama" && !h.ollama.compativel) return { compativel: false, motivo: h.ollama.motivo };
  return { compativel: true, motivo: `RAM livre suficiente (${h.ramDisponivelGB} GB).` };
}

/** A alternativa mais leve que entrega qualidade aceitável (qualidade ≥ alvo), ou a melhor compatível abaixo disso. */
function escolher(lista: Avaliacao[], alvo: number) {
  const ok = lista.filter((a) => a.compativel).sort((a, b) => a.modelo.tamanhoGB - b.modelo.tamanhoGB);
  return ok.find((a) => a.modelo.qualidade >= alvo) ?? ok.sort((a, b) => b.modelo.qualidade - a.modelo.qualidade)[0];
}

export function diagnosticar(h: Hardware): Diagnostico {
  const c = classificar(h);
  const instalados = new Set(h.ollama.modelos.map((m) => m.nome));
  const av: Avaliacao[] = MODELOS_LOCAIS.map((m) => ({ modelo: m, ...avaliar(m, h), instalado: instalados.has(m.id), recomendado: false }));
  const porTipo = (t: ModeloLocal["tipo"]) => av.filter((a) => a.modelo.tipo === t);
  // Qualidade-alvo cresce com o nível, mas sempre a opção MAIS LEVE que atinge o alvo.
  const alvo = c.nivel === "Avançado" ? 4 : 3;
  const escolhas = [
    escolher(porTipo("texto"), alvo), escolher(porTipo("transcricao"), 3), escolher(porTipo("narracao"), 1),
    escolher(porTipo("imagem"), c.nivel === "Avançado" ? 4 : 2), escolher(porTipo("video"), 3),
  ].filter(Boolean) as Avaliacao[];
  for (const e of escolhas) e.recomendado = true;

  const temVideo = escolhas.some((e) => e.modelo.tipo === "video");
  const temImagem = escolhas.some((e) => e.modelo.tipo === "imagem");
  const texto = escolhas.find((e) => e.modelo.tipo === "texto");
  const limitacoes: string[] = [];
  if (!temVideo) limitacoes.push("Este computador não suporta geração local de vídeo por IA. Alternativa gratuita: montagem audiovisual (imagens, animações, textos, transições e narração) — isso NÃO é vídeo gerado por IA e será identificado assim.");
  if (!temImagem) limitacoes.push("Sem geração local de imagens: use as fotos reais do produto.");
  if (!h.aceleracao.cuda && !h.aceleracao.metal) limitacoes.push("Sem aceleração de GPU: modelos de texto rodam na CPU (respostas em dezenas de segundos).");
  if (h.ramDisponivelGB < 4) limitacoes.push("Pouca RAM livre: feche outros programas antes de gerar.");
  limitacoes.push("Apenas um modelo pesado roda por vez, para não sobrecarregar o computador.");
  if (h.ambiente === "nuvem") limitacoes.unshift("Diagnóstico feito no servidor da nuvem, não no seu computador.");

  return {
    ...c,
    avaliacoes: av,
    espacoNecessarioGB: Math.round(escolhas.filter((e) => !e.instalado).reduce((s, e) => s + e.modelo.tamanhoGB, 0) * 10) / 10,
    funcionalidades: [
      { nome: "Roteiros com IA local", disponivel: !!texto, detalhe: texto ? `${texto.modelo.nome} via Ollama` : "Nenhum modelo de texto compatível" },
      { nome: "Legendas automáticas (transcrição)", disponivel: !!escolhas.find((e) => e.modelo.tipo === "transcricao"), detalhe: escolhas.find((e) => e.modelo.tipo === "transcricao")?.modelo.nome ?? "—" },
      { nome: "Narração (voz sintética)", disponivel: !!escolhas.find((e) => e.modelo.tipo === "narracao"), detalhe: "Piper, vozes pt_BR" },
      { nome: "Imagens com IA (capas, storyboard)", disponivel: temImagem, detalhe: escolhas.find((e) => e.modelo.tipo === "imagem")?.modelo.nome ?? "Hardware insuficiente" },
      { nome: "Vídeo gerado por IA local", disponivel: temVideo, detalhe: escolhas.find((e) => e.modelo.tipo === "video")?.modelo.nome ?? "Hardware insuficiente" },
      { nome: "Montagem audiovisual (não é IA de vídeo)", disponivel: false, detalhe: `Em desenvolvimento (fase 8 — editor). ${h.ferramentas.ffmpeg ? `FFmpeg ${h.ferramentas.ffmpeg} já encontrado.` : "Vai exigir FFmpeg (gratuito)."}` },
    ],
    limitacoes,
    melhorConfiguracao: escolhas.map((e) => `${e.modelo.nome} (${e.modelo.motor}) — ${e.modelo.nota}`),
  };
}
