"use client";
import { useEffect, useState } from "react";
import Titulo from "@/components/Titulo";
import { lerHistorico, lerLimites, salvarLimites, totais, valorGasto, type Limites, type RegistroGasto } from "@/lib/custos";
import { useCatalogo } from "@/lib/useCatalogo";

export default function Custos() {
  const { dados } = useCatalogo();
  const [hist, setHist] = useState<RegistroGasto[]>([]);
  const [lim, setLim] = useState<Limites>({ diarioUsd: 0, mensalUsd: 0 });
  const [salvo, setSalvo] = useState(false);
  const [t, setT] = useState({ hoje: 0, noMes: 0 });
  useEffect(() => {
    const ler = () => { const h = lerHistorico(); setHist(h); setT(totais(h)); setLim(lerLimites()); };
    ler(); window.addEventListener("studio-store", ler);
    return () => window.removeEventListener("studio-store", ler);
  }, []);
  return (
    <div>
      <Titulo titulo="Créditos e custos" sub="Controle de gastos com geração. Nenhuma geração paga acontece sem confirmação." />
      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        {[["Saldo AI Gateway", dados?.conta.saldoUsd], ["Gasto hoje", t.hoje], ["Gasto no mês", t.noMes], ["Total usado (Gateway)", dados?.conta.usadoUsd]].map(([k, v]) => (
          <div key={k as string} className="card p-4"><div className="text-xs text-white/50">{k}</div><div className="mt-1 text-xl font-semibold">{typeof v === "number" ? `US$ ${v.toFixed(2)}` : "—"}</div></div>
        ))}
      </div>
      <div className="card mb-6">
        <h2 className="mb-3 font-semibold">Limites de gasto</h2>
        <div className="grid max-w-md grid-cols-2 gap-3">
          <div><label className="label">Diário (US$)</label><input className="input" type="number" min={0} step={0.5} value={lim.diarioUsd} onChange={(e) => { setLim({ ...lim, diarioUsd: +e.target.value }); setSalvo(false); }} /></div>
          <div><label className="label">Mensal (US$)</label><input className="input" type="number" min={0} step={1} value={lim.mensalUsd} onChange={(e) => { setLim({ ...lim, mensalUsd: +e.target.value }); setSalvo(false); }} /></div>
        </div>
        <button className="btn mt-3" onClick={() => { salvarLimites(lim); setSalvo(true); }}>{salvo ? "✅ Salvo" : "Salvar limites"}</button>
        <p className="mt-2 text-xs text-white/40">O servidor também aplica um teto por geração (US$ {dados?.limitePorGeracaoUsd ?? "…"}, variável LIMITE_USD_POR_GERACAO).</p>
      </div>
      <h2 className="mb-3 font-semibold">Histórico de gerações</h2>
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-white/50"><tr>{["Data", "Modelo", "Duração", "Estimado", "Real", "Cobrado", "Status"].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
          <tbody>
            {hist.map((r) => (
              <tr key={r.id} className="border-t border-white/5">
                <td className="p-3 whitespace-nowrap">{new Date(r.criadoEm).toLocaleString("pt-BR")}</td>
                <td className="p-3">{r.modeloNome}</td>
                <td className="p-3">{r.duracao}s {r.resolucao}</td>
                <td className="p-3">{r.custoEstimadoUsd != null ? `US$ ${r.custoEstimadoUsd.toFixed(2)}` : "—"}</td>
                <td className="p-3">{r.custoRealUsd != null ? `US$ ${r.custoRealUsd.toFixed(4)}` : "—"}</td>
                <td className="p-3">US$ {valorGasto(r).toFixed(2)}</td>
                <td className="p-3">{r.status === "sucesso" ? "✅" : <span title={r.erro}>❌ falha (não cobrada)</span>}</td>
              </tr>
            ))}
            {!hist.length && <tr><td colSpan={7} className="p-4 text-center text-white/40">Nenhuma geração ainda.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
