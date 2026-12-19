"use client";
import type { ModeloVideo } from "@/lib/catalogo-core";

export type ResumoGeracao = {
  modelo: ModeloVideo; duracao: number; resolucao?: string; formato: string; audio: boolean; comImagem: boolean;
  custoUsd: number | null; saldoUsd?: number; bloqueio?: string | null;
};

export default function ConfirmarCusto({ r, onConfirmar, onCancelar }: { r: ResumoGeracao; onConfirmar: () => void; onCancelar: () => void }) {
  const linhas: [string, string][] = [
    ["Modelo", `${r.modelo.nome} · ${r.modelo.empresa}`],
    ["Modo", r.comImagem ? "Imagem → vídeo" : "Texto → vídeo"],
    ["Duração", `${r.duracao} s`],
    ["Resolução", r.resolucao ?? "padrão do modelo"],
    ["Proporção", r.comImagem ? "da imagem (adaptive)" : r.formato],
    ["Áudio", r.audio && r.modelo.audio ? "sim" : "não"],
  ];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true">
      <div className="card w-full max-w-md bg-[#12121c]! shadow-2xl">
        <h2 className="text-lg font-bold">Confirmar geração paga</h2>
        <dl className="mt-4 space-y-1 text-sm">
          {linhas.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-white/50">{k}</dt><dd className="text-right">{v}</dd></div>)}
        </dl>
        <div className="mt-4 rounded-xl bg-fuchsia-600/15 p-3">
          <div className="text-xs text-white/50">Custo estimado (cobrado no seu AI Gateway)</div>
          <div className="text-2xl font-bold">{r.custoUsd !== null ? `US$ ${r.custoUsd.toFixed(2)}` : "Não informado"}</div>
          {r.custoUsd === null && <p className="mt-1 text-xs text-amber-200">Este modelo cobra por tokens; o valor exato só é conhecido depois. Não há estimativa oficial por segundo.</p>}
          {r.saldoUsd !== undefined && <div className="mt-1 text-xs text-white/50">Saldo atual: US$ {r.saldoUsd.toFixed(2)}</div>}
        </div>
        {r.bloqueio && <p className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">{r.bloqueio}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn-ghost" onClick={onCancelar}>Cancelar</button>
          <button className="btn" disabled={!!r.bloqueio} onClick={onConfirmar}>Confirmar e gerar</button>
        </div>
      </div>
    </div>
  );
}
