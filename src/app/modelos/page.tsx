"use client";
import { useMemo, useState } from "react";
import Titulo from "@/components/Titulo";
import { useCatalogo } from "@/lib/useCatalogo";
import { CRITERIOS, rankearModelos, estimarCusto, type Criterio } from "@/lib/catalogo-core";

const OPS: Record<string, string> = {
  "text-to-video": "Texto→vídeo", "image-to-video": "Imagem→vídeo", "first-last-frame": "1º/último quadro",
  "reference-to-video": "Referências", "video-to-video": "Vídeo→vídeo", "video-extension": "Estender vídeo", "motion-control": "Controle de movimento",
};

export default function Modelos() {
  const { dados, carregando, recarregar } = useCatalogo();
  const [criterio, setCriterio] = useState<Criterio>("qualidade");
  const [empresa, setEmpresa] = useState("");
  const lista = useMemo(() => dados ? rankearModelos(dados.modelos, criterio, { duracao: 8, audio: false, comImagem: false })
    .filter((m) => !empresa || m.empresa === empresa) : [], [dados, criterio, empresa]);
  const empresas = [...new Set(dados?.modelos.map((m) => m.empresa))].sort();
  return (
    <div>
      <Titulo titulo="Modelos de IA" sub="Lista oficial e atualizada do Vercel AI Gateway. Nada aqui é inventado: capacidades e preços vêm do provedor." />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="card p-4"><div className="text-xs text-white/50">Status da API</div>
          <div className="mt-1 font-semibold">{carregando ? "…" : dados?.online ? "🟢 Online" : "🔴 Indisponível"}</div>
          <div className="text-xs text-white/40">{dados && `Atualizado ${new Date(dados.atualizadoEm).toLocaleTimeString("pt-BR")}`} · <button className="underline" onClick={recarregar}>atualizar</button></div></div>
        <div className="card p-4"><div className="text-xs text-white/50">Saldo do AI Gateway</div>
          <div className="mt-1 font-semibold">{dados?.conta.saldoUsd !== undefined ? `US$ ${dados.conta.saldoUsd.toFixed(2)}` : "—"}</div>
          {dados?.conta.erro && <div className="text-xs text-amber-200">{dados.conta.erro}</div>}</div>
        <div className="card p-4"><div className="text-xs text-white/50">Modelos de vídeo conectados</div>
          <div className="mt-1 font-semibold">{dados?.modelos.length ?? "…"}</div>
          <div className="text-xs text-white/40">Limite por geração no servidor: US$ {dados?.limitePorGeracaoUsd ?? "…"}</div></div>
      </div>
      <p className="mb-3 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs text-white/50">
        Disponibilidade depende do seu plano: na conta grátis do AI Gateway os modelos aparecem aqui, mas a geração é recusada até você comprar créditos.
      </p>
      <div className="mb-4 flex flex-wrap gap-2">
        {(Object.keys(CRITERIOS) as Criterio[]).map((c) => (
          <button key={c} onClick={() => setCriterio(c)} className={`chip ${criterio === c ? "border-fuchsia-500 bg-fuchsia-600/20" : ""}`}>{CRITERIOS[c].nome}</button>))}
        <select className="input w-auto py-1 text-xs" value={empresa} onChange={(e) => setEmpresa(e.target.value)}>
          <option value="">Todos os provedores</option>{empresas.map((e) => <option key={e}>{e}</option>)}
        </select>
      </div>
      <p className="mb-4 text-xs text-white/40">Ordenado por: {CRITERIOS[criterio].explica}</p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {lista.map((m, i) => {
          const c720 = estimarCusto(m, { duracao: 8, resolucao: m.resolucoes.includes("720p") ? "720p" : m.resolucoes[0], audio: m.audio, comImagem: false });
          return (
            <div key={m.id} className="card flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div><div className="font-semibold">{i < 3 && "⭐ "}{m.nome}</div><div className="text-xs text-white/40">{m.empresa} · <code>{m.id}</code></div></div>
              </div>
              <p className="mt-2 line-clamp-3 text-xs text-white/60">{m.descricao}</p>
              <div className="mt-3 flex flex-wrap gap-1 text-[10px]">
                {m.operacoes.map((o) => <span key={o} className="rounded bg-white/10 px-1.5 py-0.5">{OPS[o] ?? o}</span>)}
                {m.audio && <span className="rounded bg-emerald-500/20 px-1.5 py-0.5">🔊 áudio</span>}
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                <dt className="text-white/40">Duração</dt><dd>{Math.min(...m.duracoes)}–{Math.max(...m.duracoes)} s</dd>
                <dt className="text-white/40">Resolução</dt><dd>{m.resolucoes.join(", ")}</dd>
                <dt className="text-white/40">Proporções</dt><dd className="truncate" title={m.formatos.join(", ")}>{m.formatos.join(", ")}</dd>
                <dt className="text-white/40">Imagens de ref.</dt><dd>{m.maxImagens || "não"}</dd>
                <dt className="text-white/40">Preço (8 s)</dt><dd>{c720 !== null ? `≈ US$ ${c720.toFixed(2)}` : m.cobradoPorToken ? "por tokens" : "não informado"}</dd>
              </dl>
            </div>
          );
        })}
      </div>
    </div>
  );
}
