"use client";
import Titulo from "@/components/Titulo";
import { ESTILOS } from "@/data/estilos";
import { useLista, type Roteiro, type VideoGerado } from "@/lib/store";

export default function Biblioteca() {
  const rot = useLista<Roteiro>("roteiros");
  const vid = useLista<VideoGerado>("videos");
  return (
    <div>
      <Titulo titulo="Biblioteca" sub="Seus roteiros e vídeos salvos." />
      <h2 className="mb-3 font-semibold">🎥 Vídeos ({vid.itens.length})</h2>
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {vid.itens.map((v) => (
          <div key={v.id} className="card p-3">
            <video src={v.url} controls className="w-full rounded-xl" />
            <div className="mt-2 text-xs text-white/50">{v.modelo} · {v.duracao}s · {new Date(v.criadoEm).toLocaleString("pt-BR")}</div>
            <div className="mt-2 flex gap-3 text-xs"><a href={v.url} download className="text-fuchsia-300">Baixar</a><button className="text-red-400" onClick={() => vid.remover(v.id)}>Excluir</button></div>
          </div>
        ))}
        {!vid.itens.length && <p className="text-sm text-white/40">Nenhum vídeo salvo.</p>}
      </div>
      <h2 className="mb-3 font-semibold">📝 Roteiros ({rot.itens.length})</h2>
      <div className="space-y-3">
        {rot.itens.map((r) => (
          <details key={r.id} className="card">
            <summary className="cursor-pointer">
              <span className="font-semibold">{r.titulo}</span>
              <span className="ml-2 text-xs text-white/40">{ESTILOS.find((e) => e.id === r.estiloId)?.nome} · {r.duracao}s · {new Date(r.criadoEm).toLocaleDateString("pt-BR")}</span>
            </summary>
            <div className="mt-3 space-y-2 text-sm">
              <p><b>Gancho:</b> {r.gancho}</p>
              {r.cenas.map((c, i) => <p key={i} className="text-white/70"><b>[{c.tempo}]</b> {c.visual} — “{c.fala}”</p>)}
              <p><b>CTA:</b> {r.cta}</p>
              <button className="text-xs text-red-400" onClick={() => rot.remover(r.id)}>Excluir</button>
            </div>
          </details>
        ))}
        {!rot.itens.length && <p className="text-sm text-white/40">Nenhum roteiro salvo.</p>}
      </div>
    </div>
  );
}
