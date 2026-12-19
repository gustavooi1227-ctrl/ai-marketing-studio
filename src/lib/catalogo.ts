import "server-only";
import { normalizarCatalogo, type ModeloVideo } from "./catalogo-core";

const URL_CATALOGO = "https://ai-gateway.vercel.sh/v1/models";

export type StatusCatalogo = { modelos: ModeloVideo[]; online: boolean; atualizadoEm: string; erro?: string };

let cache: { quando: number; dados: StatusCatalogo } | null = null;
const UMA_HORA = 60 * 60 * 1000;

/** Catálogo oficial e atualizado (cache de 1 hora). Se o Gateway estiver fora, devolve o último catálogo conhecido. */
export async function obterCatalogo(): Promise<StatusCatalogo> {
  if (cache && Date.now() - cache.quando < UMA_HORA) return cache.dados;
  try {
    const r = await fetch(URL_CATALOGO, { cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const { data } = await r.json();
    const dados = { modelos: normalizarCatalogo(data), online: true, atualizadoEm: new Date().toISOString() };
    cache = { quando: Date.now(), dados };
    return dados;
  } catch (e) {
    const erro = `Catálogo do AI Gateway indisponível: ${(e as Error).message}`;
    if (cache) return { ...cache.dados, online: false, erro };
    return { modelos: [], online: false, atualizadoEm: new Date().toISOString(), erro };
  }
}

export async function obterModelo(id: string) {
  return (await obterCatalogo()).modelos.find((m) => m.id === id);
}
