export type GPU = {
  nome: string;
  fabricante: "NVIDIA" | "AMD" | "Intel" | "Apple" | "Outro";
  vramTotalGB: number | null; // null = desconhecido (ex.: Windows informa no máx. 4 GB para algumas placas)
  vramLivreGB: number | null;
  dedicada: boolean;
  fonte: string; // de onde veio a informação (nvidia-smi, CIM, ComfyUI...)
};

export type Hardware = {
  ambiente: "local" | "nuvem";
  so: { plataforma: string; nome: string; versao: string; build?: string; arquitetura: string };
  cpu: { modelo: string; nucleos: number; threads: number };
  ramTotalGB: number;
  ramDisponivelGB: number;
  gpus: GPU[];
  discoLivreGB: number | null;
  discoCaminho: string;
  aceleracao: { cuda: boolean; metal: boolean; directml: boolean; detalhes: string };
  ollama: { instalado: boolean; rodando: boolean; versao?: string; modelos: { nome: string; tamanhoGB: number }[]; compativel: boolean; motivo: string };
  comfyui: { rodando: boolean; url: string; versao?: string; vramGB?: number | null; compatibilidade: "boa" | "limitada" | "incompativel"; motivo: string };
  ferramentas: { python?: string; ffmpeg?: string };
  detectadoEm: string;
  avisos: string[];
};
