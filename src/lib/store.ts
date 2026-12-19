"use client";
import { useEffect, useState, useCallback } from "react";

export type Personagem = {
  id: string; nome: string; idade: string; genero: string; aparencia: string;
  roupa: string; personalidade: string; voz: string; foto?: string;
};
export type Produto = { id: string; nome: string; descricao: string; preco: string; publico: string; foto?: string };
export type Cena = { tempo: string; visual: string; fala: string; texto_tela: string; prompt_video: string };
export type Roteiro = {
  id: string; criadoEm: number; titulo: string; estiloId: string; produtoId?: string; personagemId?: string;
  duracao: number; gancho: string; cenas: Cena[]; cta: string; legenda: string; hashtags: string[];
};
export type VideoGerado = { id: string; criadoEm: number; url: string; prompt: string; modelo: string; duracao: number };

const evt = "studio-store";

export function useLista<T extends { id: string }>(chave: string) {
  const [itens, setItens] = useState<T[]>([]);
  const ler = useCallback(() => {
    try { setItens(JSON.parse(localStorage.getItem(chave) || "[]")); } catch { setItens([]); }
  }, [chave]);
  useEffect(() => {
    ler();
    const f = () => ler();
    window.addEventListener(evt, f);
    window.addEventListener("storage", f);
    return () => { window.removeEventListener(evt, f); window.removeEventListener("storage", f); };
  }, [ler]);
  const salvar = (novos: T[]) => {
    try {
      localStorage.setItem(chave, JSON.stringify(novos));
    } catch {
      alert("Armazenamento cheio: apague itens antigos (vídeos/fotos) para continuar.");
      return;
    }
    window.dispatchEvent(new Event(evt));
  };
  return {
    itens,
    adicionar: (i: T) => salvar([i, ...itens.filter((x) => x.id !== i.id)]),
    remover: (id: string) => salvar(itens.filter((x) => x.id !== id)),
  };
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

// Reduz imagem para caber no localStorage e enviar à IA
export function lerImagem(file: File, max = 768): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = reject;
      img.src = r.result as string;
    };
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

export function descreverPersonagem(p?: Personagem) {
  if (!p) return "";
  return `${p.nome}, ${p.genero}, ${p.idade} anos, ${p.aparencia}, vestindo ${p.roupa}. Personalidade: ${p.personalidade}. Voz: ${p.voz}.`;
}
