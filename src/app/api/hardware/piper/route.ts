// Lista as vozes pt_BR do repositório oficial do Piper (rhasspy/piper-voices), com tamanho real e link da licença.
const BASE = "https://huggingface.co/rhasspy/piper-voices/resolve/main";

export async function GET() {
  try {
    const r = await fetch(`${BASE}/voices.json`, { signal: AbortSignal.timeout(15000), next: { revalidate: 86400 } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const todas = (await r.json()) as Record<string, { name: string; quality: string; language: { code: string }; files: Record<string, { size_bytes: number }> }>;
    const vozes = Object.entries(todas)
      .filter(([, v]) => v.language?.code === "pt_BR")
      .map(([chave, v]) => {
        const arquivos = Object.entries(v.files);
        const card = arquivos.find(([f]) => f.endsWith("MODEL_CARD"))?.[0];
        return {
          chave, nome: v.name, qualidade: v.quality,
          tamanhoMB: Math.round(arquivos.reduce((s, [, f]) => s + f.size_bytes, 0) / 1e6),
          licencaUrl: card ? `${BASE}/${card}` : null,
        };
      });
    return Response.json({ vozes });
  } catch (e) {
    return Response.json({ vozes: [], erro: `Não foi possível consultar o repositório do Piper: ${(e as Error).message}` });
  }
}
