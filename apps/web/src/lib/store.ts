// Armazenamento local (fase atual, sem conta). Na fase 3 isto passa para o Supabase com RLS.
import { useCallback, useEffect, useState } from "react";
import type { Cena } from "@core/roteiro";

export type Personagem = {
  id: string; nome: string; idade: string; genero: string; aparencia: string;
  roupa: string; personalidade: string; voz: string; foto?: string;
};
export type Produto = { id: string; nome: string; descricao: string; preco: string; publico: string; foto?: string };
export type Roteiro = {
  id: string; criadoEm: number; titulo: string; estiloId: string; produtoId?: string; personagemId?: string;
  duracao: number; gancho: string; cenas: Cena[]; cta: string; legenda: string; hashtags: string[];
};

const EVT = "studio-store";
const ler = <T,>(chave: string, padrao: T): T => {
  try { return JSON.parse(localStorage.getItem(chave) ?? "") as T; } catch { return padrao; }
};
function gravar(chave: string, valor: unknown) {
  try { localStorage.setItem(chave, JSON.stringify(valor)); }
  catch { alert("O armazenamento do navegador está cheio. Apague itens antigos (fotos ocupam mais espaço)."); return false; }
  window.dispatchEvent(new Event(EVT));
  return true;
}

function useChave<T>(chave: string, padrao: T) {
  const [v, setV] = useState<T>(() => ler(chave, padrao));
  const atualizar = useCallback(() => setV(ler(chave, padrao)), [chave]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    window.addEventListener(EVT, atualizar);
    window.addEventListener("storage", atualizar);
    return () => { window.removeEventListener(EVT, atualizar); window.removeEventListener("storage", atualizar); };
  }, [atualizar]);
  return [v, (novo: T) => gravar(chave, novo)] as const;
}

export function useLista<T extends { id: string }>(chave: string) {
  const [itens, salvar] = useChave<T[]>(chave, []);
  return {
    itens,
    adicionar: (i: T) => salvar([i, ...itens.filter((x) => x.id !== i.id)]),
    remover: (id: string) => salvar(itens.filter((x) => x.id !== id)),
  };
}

export function useFavoritos() {
  const [ids, salvar] = useChave<string[]>("favoritos", []);
  return { ids, alternar: (id: string) => salvar(ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids]) };
}

export const uid = () => crypto.randomUUID();

/** Reduz a imagem para caber no armazenamento local. Aceita só imagens até 15 MB. */
export function lerImagem(file: File, max = 768): Promise<string> {
  if (!file.type.startsWith("image/")) return Promise.reject(new Error("Envie um arquivo de imagem."));
  if (file.size > 15 * 1024 * 1024) return Promise.reject(new Error("Imagem acima de 15 MB."));
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Não foi possível ler a imagem.")); };
    img.src = url;
  });
}

export function descreverPersonagem(p?: Personagem) {
  if (!p) return "";
  return `${p.nome}, ${p.genero}, ${p.idade} anos, ${p.aparencia}, vestindo ${p.roupa}. Personalidade: ${p.personalidade}. Voz: ${p.voz}.`;
}
