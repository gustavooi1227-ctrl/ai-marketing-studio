"use client";
import { useEffect, useState } from "react";
import type { ModeloVideo } from "./catalogo-core";

export type RespostaModelos = {
  modelos: ModeloVideo[]; online: boolean; atualizadoEm: string; erro?: string;
  conta: { saldoUsd?: number; usadoUsd?: number; erro?: string };
  limitePorGeracaoUsd: number;
};

export function useCatalogo() {
  const [dados, setDados] = useState<RespostaModelos | null>(null);
  const [carregando, setCarregando] = useState(true);
  const recarregar = () => {
    setCarregando(true);
    fetch("/api/modelos").then((r) => r.json()).then(setDados).finally(() => setCarregando(false));
  };
  useEffect(recarregar, []);
  return { dados, carregando, recarregar };
}
