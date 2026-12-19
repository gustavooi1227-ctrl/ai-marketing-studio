import { describe, it, expect } from "vitest";
import { classificar, diagnosticar, avaliar, MODELOS_LOCAIS } from "../core/hardware/recomendar";
import type { Hardware } from "../core/hardware/tipos";

function hw(p: Partial<Hardware> & { vram?: number; nvidia?: boolean }): Hardware {
  const { vram, nvidia, ...rest } = p;
  return {
    ambiente: "local", so: { plataforma: "win32", nome: "Windows 11", versao: "10.0.22631", build: "22631", arquitetura: "x64" },
    cpu: { modelo: "CPU", nucleos: 4, threads: 8 }, ramTotalGB: 8, ramDisponivelGB: 4,
    gpus: nvidia ? [{ nome: "NVIDIA GeForce RTX", fabricante: "NVIDIA", vramTotalGB: vram ?? 0, vramLivreGB: vram ?? 0, dedicada: true, fonte: "nvidia-smi" }]
      : [{ nome: "Intel(R) UHD Graphics", fabricante: "Intel", vramTotalGB: 1, vramLivreGB: null, dedicada: false, fonte: "CIM" }],
    discoLivreGB: 100, discoCaminho: "C:\\",
    aceleracao: { cuda: !!nvidia, metal: false, directml: true, detalhes: "" },
    ollama: { instalado: true, rodando: true, versao: "0.13.0", modelos: [], compativel: true, motivo: "" },
    comfyui: { rodando: false, url: "", compatibilidade: nvidia ? "boa" : "incompativel", motivo: "" },
    ferramentas: {}, detectadoEm: "", avisos: [], ...rest,
  };
}

const notebook = hw({ ramTotalGB: 8, ramDisponivelGB: 3.5 });
const intermediario = hw({ ramTotalGB: 16, ramDisponivelGB: 9, nvidia: true, vram: 6, cpu: { modelo: "", nucleos: 6, threads: 12 } });
const workstation = hw({ ramTotalGB: 64, ramDisponivelGB: 40, nvidia: true, vram: 24, cpu: { modelo: "", nucleos: 16, threads: 32 }, discoLivreGB: 800 });

describe("classificação de hardware", () => {
  it("considera GPU, RAM disponível, CPU e disco — não só RAM total", () => {
    expect(classificar(notebook).nivel).toBe("Básico");
    expect(classificar(intermediario).nivel).toBe("Intermediário");
    expect(classificar(workstation).nivel).toBe("Avançado");
    // muita RAM total mas pouca disponível não sobe de nível
    expect(classificar(hw({ ramTotalGB: 64, ramDisponivelGB: 2 })).nivel).toBe("Básico");
  });

  it("disco quase cheio limita a Básico", () => {
    expect(classificar({ ...workstation, discoLivreGB: 5 }).nivel).toBe("Básico");
  });
});

describe("seleção de modelos locais", () => {
  it("máquina básica: escolhe o texto mais leve possível e bloqueia vídeo local", () => {
    const d = diagnosticar(notebook);
    const texto = d.avaliacoes.find((a) => a.recomendado && a.modelo.tipo === "texto")!;
    expect(texto.modelo.id).toBe("gemma3:1b"); // 3,5 GB livres: os de 3B (4 GB) não cabem
    expect(d.avaliacoes.find((a) => a.modelo.id === "wan21-t2v-1.3b")!.compativel).toBe(false);
    expect(d.funcionalidades.find((f) => f.nome.startsWith("Vídeo"))!.disponivel).toBe(false);
    expect(d.limitacoes.join(" ")).toMatch(/NÃO é vídeo gerado por IA/);
  });

  it("modelos superiores só aparecem com recursos suficientes", () => {
    expect(avaliar(MODELOS_LOCAIS.find((m) => m.id === "gemma3:12b")!, intermediario).compativel).toBe(false);
    expect(avaliar(MODELOS_LOCAIS.find((m) => m.id === "gemma3:12b")!, workstation).compativel).toBe(true);
  });

  it("vídeo local exige CUDA e VRAM oficial mínima", () => {
    const wan = MODELOS_LOCAIS.find((m) => m.id === "wan21-t2v-1.3b")!;
    expect(avaliar(wan, intermediario).compativel).toBe(false); // 6 GB < 8,2 GB
    expect(avaliar(wan, workstation).compativel).toBe(true);
  });

  it("escolhe a alternativa mais leve com qualidade aceitável", () => {
    const d = diagnosticar(intermediario);
    expect(d.avaliacoes.find((a) => a.recomendado && a.modelo.tipo === "texto")!.modelo.id).toBe("qwen2.5:3b");
    expect(d.avaliacoes.find((a) => a.recomendado && a.modelo.tipo === "transcricao")!.modelo.id).toBe("whisper-small");
  });

  it("não recomenda nada que não caiba no disco", () => {
    const d = diagnosticar({ ...workstation, discoLivreGB: 4 });
    expect(d.avaliacoes.filter((a) => a.recomendado).every((a) => a.modelo.tamanhoGB + 2 <= 4)).toBe(true);
  });

  it("Windows antigo não é compatível com Ollama", () => {
    const velho = hw({ ollama: { ...notebook.ollama, compativel: false, motivo: "O Ollama exige Windows 10 22H2" } , ramDisponivelGB: 8 });
    expect(avaliar(MODELOS_LOCAIS.find((m) => m.id === "qwen2.5:3b")!, velho).compativel).toBe(false);
  });
});
