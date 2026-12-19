"use client";
import { useState } from "react";
import Titulo from "@/components/Titulo";
import FotoUpload from "@/components/FotoUpload";
import { useLista, uid, type Produto } from "@/lib/store";

const vazio = (): Produto => ({ id: "", nome: "", descricao: "", preco: "", publico: "", foto: undefined });

export default function Produtos() {
  const { itens, adicionar, remover } = useLista<Produto>("produtos");
  const [p, setP] = useState<Produto>(vazio());
  return (
    <div>
      <Titulo titulo="Produtos" sub="Envie a foto do produto: ela vira referência visual para os vídeos." />
      <div className="card mb-8 grid gap-5 md:grid-cols-[220px_1fr]">
        <FotoUpload valor={p.foto} onChange={(foto) => setP({ ...p, foto })} texto="Foto do produto" />
        <div className="grid gap-3">
          <div><label className="label">Nome do produto</label><input className="input" value={p.nome} onChange={(e) => setP({ ...p, nome: e.target.value })} placeholder="Ex.: Sérum Vitamina C 30ml" /></div>
          <div><label className="label">Descrição e benefícios</label><textarea className="input min-h-24" value={p.descricao} onChange={(e) => setP({ ...p, descricao: e.target.value })} placeholder="O que é, para que serve, diferenciais..." /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">Preço</label><input className="input" value={p.preco} onChange={(e) => setP({ ...p, preco: e.target.value })} placeholder="R$ 89,90" /></div>
            <div><label className="label">Público-alvo</label><input className="input" value={p.publico} onChange={(e) => setP({ ...p, publico: e.target.value })} placeholder="Mulheres 25-40 que cuidam da pele" /></div>
          </div>
          <div><button className="btn" disabled={!p.nome} onClick={() => { adicionar({ ...p, id: p.id || uid() }); setP(vazio()); }}>💾 Salvar produto</button></div>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {itens.map((x) => (
          <div key={x.id} className="card p-3">
            {x.foto ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={x.foto} alt="" className="aspect-square w-full rounded-xl object-cover" />
              : <div className="flex aspect-square items-center justify-center rounded-xl bg-white/5 text-4xl">📦</div>}
            <div className="mt-2 font-semibold">{x.nome}</div>
            <div className="text-xs text-white/50">{x.preco}</div>
            <div className="mt-2 flex gap-3">
              <button className="text-xs text-fuchsia-300" onClick={() => setP(x)}>Editar</button>
              <button className="text-xs text-red-400" onClick={() => remover(x.id)}>Excluir</button>
            </div>
          </div>
        ))}
        {!itens.length && <p className="text-sm text-white/40">Nenhum produto ainda.</p>}
      </div>
    </div>
  );
}
