"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ESTILOS, CATEGORIAS } from "@/data/estilos";
import Titulo from "@/components/Titulo";

export default function Estilos() {
  const [busca, setBusca] = useState("");
  const [cat, setCat] = useState("");
  useEffect(() => { setCat(new URLSearchParams(location.search).get("cat") ?? ""); }, []);
  const lista = useMemo(() => {
    const q = busca.toLowerCase();
    return ESTILOS.filter((e) => (!cat || e.categoria === cat) &&
      (!q || `${e.nome} ${e.descricao} ${e.categoria}`.toLowerCase().includes(q)));
  }, [busca, cat]);
  return (
    <div>
      <Titulo titulo={`Estilos de vídeo (${ESTILOS.length})`} sub="Escolha um estilo e gere o roteiro adaptado ao seu produto e personagem." />
      <input className="input mb-3" placeholder="🔎 Buscar estilo (ex.: unboxing, antes e depois, luxo...)" value={busca} onChange={(e) => setBusca(e.target.value)} />
      <div className="mb-5 flex gap-2 overflow-x-auto pb-2">
        <button onClick={() => setCat("")} className={`chip ${!cat ? "bg-fuchsia-600 border-fuchsia-600" : ""}`}>Todos</button>
        {CATEGORIAS.map((c) => (
          <button key={c.nome} onClick={() => setCat(c.nome)} className={`chip ${cat === c.nome ? "bg-fuchsia-600 border-fuchsia-600" : ""}`}>{c.emoji} {c.nome}</button>
        ))}
      </div>
      <p className="mb-3 text-xs text-white/40">{lista.length} estilos</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {lista.map((e) => (
          <div key={e.id} className="card flex flex-col">
            <div className="flex items-start justify-between gap-2">
              <div className="font-semibold">{e.emoji} {e.nome}</div>
              <span className="chip text-white/50">{e.formato}</span>
            </div>
            <div className="mt-1 text-xs text-fuchsia-300/80">{e.categoria} · {e.duracao}s</div>
            <p className="mt-2 text-sm text-white/60">{e.descricao}</p>
            <ol className="mt-3 flex flex-wrap gap-1 text-[11px] text-white/50">
              {e.estrutura.map((s, i) => <li key={i} className="rounded bg-white/5 px-2 py-0.5">{i + 1}. {s}</li>)}
            </ol>
            <Link href={`/roteiro?estilo=${e.id}`} className="btn mt-4 w-full">Usar este estilo</Link>
          </div>
        ))}
      </div>
    </div>
  );
}
