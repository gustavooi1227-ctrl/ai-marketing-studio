"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Titulo from "@/components/Titulo";
import FotoUpload from "@/components/FotoUpload";
import ConfirmarCusto, { type ResumoGeracao } from "@/components/ConfirmarCusto";
import { ESTILOS } from "@/data/estilos";
import { CRITERIOS, rankearModelos, estimarCusto, duracaoValida, type Criterio } from "@/lib/catalogo-core";
import { useCatalogo } from "@/lib/useCatalogo";
import { bloqueioPorLimite, registrarGasto } from "@/lib/custos";
import { useLista, uid, descreverPersonagem, type Personagem, type Produto, type VideoGerado } from "@/lib/store";

const FORMATOS = [
  { v: "9:16", n: "9:16 · TikTok / Reels / Shorts" }, { v: "4:5", n: "4:5 · Feed Instagram" },
  { v: "1:1", n: "1:1 · Feed quadrado" }, { v: "16:9", n: "16:9 · YouTube" },
];

export default function VideoPrompt() {
  const { dados, carregando } = useCatalogo();
  const produtos = useLista<Produto>("produtos").itens;
  const personagens = useLista<Personagem>("personagens").itens;
  const { adicionar } = useLista<VideoGerado>("videos");
  const [prompt, setPrompt] = useState("");
  const [estiloId, setEstiloId] = useState("");
  const [produtoId, setProdutoId] = useState("");
  const [personagemId, setPersonagemId] = useState("");
  const [refImg, setRefImg] = useState<"produto" | "personagem" | "upload" | "nenhuma">("produto");
  const [upload, setUpload] = useState<string>();
  const [criterio, setCriterio] = useState<Criterio | "manual">("custo");
  const [modeloManual, setModeloManual] = useState("");
  const [duracao, setDuracao] = useState(8);
  const [resolucao, setResolucao] = useState("");
  const [formato, setFormato] = useState("9:16");
  const [audio, setAudio] = useState(true);
  const [confirmando, setConfirmando] = useState<ResumoGeracao | null>(null);
  const [estado, setEstado] = useState<"" | "gerando" | "pronto" | "erro">("");
  const [segundos, setSegundos] = useState(0);
  const [resultado, setResultado] = useState<{ url?: string; erro?: string; custoRealUsd?: number | null; custoEstimadoUsd?: number | null }>({});

  useEffect(() => {
    const r = sessionStorage.getItem("rascunhoVideo");
    if (r) {
      const d = JSON.parse(r); sessionStorage.removeItem("rascunhoVideo");
      setPrompt(d.prompt ?? ""); setProdutoId(d.produtoId ?? ""); setPersonagemId(d.personagemId ?? ""); if (d.formato) setFormato(d.formato);
    }
  }, []);
  useEffect(() => {
    if (estado !== "gerando") return;
    const t = setInterval(() => setSegundos((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [estado]);

  const produto = produtos.find((p) => p.id === produtoId);
  const personagem = personagens.find((p) => p.id === personagemId);
  const estilo = ESTILOS.find((e) => e.id === estiloId);
  const imagem = refImg === "produto" ? produto?.foto : refImg === "personagem" ? personagem?.foto : refImg === "upload" ? upload : undefined;

  const ranking = useMemo(() => dados ? rankearModelos(dados.modelos, criterio === "manual" ? "custo" : criterio,
    { duracao, audio, comImagem: !!imagem, formato }) : [], [dados, criterio, duracao, audio, imagem, formato]);
  const m = criterio === "manual" ? dados?.modelos.find((x) => x.id === modeloManual) ?? ranking[0] : ranking[0];
  const alternativas = ranking.filter((x) => x.id !== m?.id).slice(0, 3);
  const dur = m ? duracaoValida(m, duracao) : duracao;
  const res = m && m.resolucoes.includes(resolucao) ? resolucao : m?.resolucoes.includes("720p") ? "720p" : m?.resolucoes[0];
  const comImagem = !!(m?.aceitaImagem && imagem);
  const custo = m ? estimarCusto(m, { duracao: dur, resolucao: res, audio, comImagem }) : null;

  const promptFinal = useMemo(() => [
    prompt.trim(),
    estilo && `Style: ${estilo.nome} — ${estilo.descricao}`,
    personagem && `Main character (keep identical in every shot): ${descreverPersonagem(personagem)}`,
    produto && `Product featured: ${produto.nome} — ${produto.descricao}. Show the product clearly, exactly as in the reference image; do not change its shape, colors, logo or packaging.`,
    audio && m?.audio && "Dialogue in Brazilian Portuguese.",
  ].filter(Boolean).join("\n"), [prompt, estilo, personagem, produto, audio, m]);

  function pedirConfirmacao() {
    if (!m) return;
    const limiteServidor = dados?.limitePorGeracaoUsd ?? 5;
    const bloqueio = custo !== null && custo > limiteServidor
      ? `Acima do limite por geração do servidor (US$ ${limiteServidor.toFixed(2)}).`
      : bloqueioPorLimite(custo ?? 0);
    setConfirmando({ modelo: m, duracao: dur, resolucao: res, formato, audio, comImagem, custoUsd: custo, saldoUsd: dados?.conta.saldoUsd, bloqueio });
  }

  async function gerar() {
    if (!m) return;
    setConfirmando(null); setEstado("gerando"); setSegundos(0); setResultado({});
    const base = { id: uid(), criadoEm: Date.now(), modelo: m.id, modeloNome: m.nome, duracao: dur, resolucao: res, custoEstimadoUsd: custo };
    try {
      const r = await fetch("/api/video", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: promptFinal, modelo: m.id, duracao: dur, resolucao: res, formato, imagem: comImagem ? imagem : undefined, audio, confirmado: true, custoAceitoUsd: custo }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.erro || "Falha ao gerar");
      setResultado(d); setEstado("pronto");
      registrarGasto({ ...base, custoRealUsd: d.custoRealUsd ?? null, status: "sucesso" });
      if (d.url.startsWith("http")) adicionar({ id: uid(), criadoEm: Date.now(), url: d.url, prompt: promptFinal, modelo: m.nome, duracao: dur });
    } catch (e) {
      setResultado({ erro: (e as Error).message }); setEstado("erro");
      registrarGasto({ ...base, custoRealUsd: null, status: "falha", erro: (e as Error).message });
    }
  }

  return (
    <div>
      <Titulo titulo="Criar Vídeo com IA" sub="Descreva a cena, escolha personagem, produto, duração e a IA de vídeo. Nada é cobrado sem a sua confirmação." />
      {dados && !dados.online && <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">{dados.erro}</div>}
      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <div className="space-y-4">
          <div className="card">
            <label className="label">Prompt da cena</label>
            <textarea className="input min-h-32" value={prompt} onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ex.: A personagem abre a caixa do produto na cozinha iluminada pelo sol, sorri e diz: 'Gente, chegou!'. Câmera em close, movimento suave." />
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div><label className="label">Estilo (opcional)</label>
                <select className="input" value={estiloId} onChange={(e) => setEstiloId(e.target.value)}>
                  <option value="">— livre —</option>
                  {ESTILOS.map((e) => <option key={e.id} value={e.id}>{e.emoji} {e.nome}</option>)}
                </select></div>
              <div><label className="label">Personagem</label>
                <select className="input" value={personagemId} onChange={(e) => setPersonagemId(e.target.value)}>
                  <option value="">— nenhum —</option>
                  {personagens.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                </select></div>
              <div><label className="label">Produto</label>
                <select className="input" value={produtoId} onChange={(e) => setProdutoId(e.target.value)}>
                  <option value="">— nenhum —</option>
                  {produtos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                </select></div>
            </div>
          </div>

          <div className="card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <label className="label mb-0">Escolha da IA de vídeo</label>
              <Link href="/modelos" className="text-xs text-fuchsia-300">Ver todos os modelos →</Link>
            </div>
            <div className="mb-3 flex flex-wrap gap-2">
              {(Object.keys(CRITERIOS) as Criterio[]).map((c) => (
                <button key={c} onClick={() => setCriterio(c)} className={`chip ${criterio === c ? "border-fuchsia-500 bg-fuchsia-600/20" : ""}`}>{CRITERIOS[c].nome}</button>
              ))}
              <button onClick={() => { setCriterio("manual"); setModeloManual(m?.id ?? ""); }} className={`chip ${criterio === "manual" ? "border-fuchsia-500 bg-fuchsia-600/20" : ""}`}>Escolher manualmente</button>
            </div>
            {carregando && <p className="text-sm text-white/50">Consultando catálogo do AI Gateway...</p>}
            {criterio === "manual" && dados && (
              <select className="input mb-3" value={m?.id} onChange={(e) => setModeloManual(e.target.value)}>
                {dados.modelos.map((x) => <option key={x.id} value={x.id}>{x.nome} — {x.empresa}</option>)}
              </select>
            )}
            {!carregando && !m && <p className="text-sm text-amber-200">Nenhum modelo do catálogo atende a esta combinação (imagem, áudio, formato). Desative o áudio ou troque o formato.</p>}
            {m && (
              <div className="rounded-xl border border-fuchsia-500/40 bg-fuchsia-600/10 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="text-lg font-semibold">{m.nome} <span className="text-sm font-normal text-white/50">· {m.empresa}</span></div>
                  <div className="text-sm">{custo !== null ? <b>≈ US$ {custo.toFixed(2)}</b> : <span className="text-white/50">cobrado por tokens</span>}</div>
                </div>
                {criterio !== "manual" && <p className="mt-1 text-xs text-white/50">Critério: {CRITERIOS[criterio].explica}</p>}
                <p className="mt-2 line-clamp-2 text-xs text-white/60">{m.descricao}</p>
                {alternativas.length > 0 && (
                  <div className="mt-3 text-xs text-white/50">Alternativas compatíveis:{" "}
                    {alternativas.map((a) => <button key={a.id} className="ml-1 underline decoration-dotted hover:text-white" onClick={() => { setCriterio("manual"); setModeloManual(a.id); }}>{a.nome}</button>)}
                  </div>
                )}
              </div>
            )}
          </div>

          <details className="card text-xs text-white/50"><summary className="cursor-pointer text-sm text-white/70">Ver prompt final enviado à IA</summary><pre className="mt-2 whitespace-pre-wrap">{promptFinal || "—"}</pre></details>
        </div>

        <div className="space-y-4">
          <div className="card space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Duração</label>
                <select className="input" value={dur} onChange={(e) => setDuracao(+e.target.value)}>
                  {(m?.duracoes ?? [duracao]).map((d) => <option key={d} value={d}>{d} segundos</option>)}
                </select></div>
              <div><label className="label">Resolução</label>
                <select className="input" value={res} onChange={(e) => setResolucao(e.target.value)}>
                  {(m?.resolucoes ?? []).map((r) => <option key={r} value={r}>{r}</option>)}
                </select></div>
              <div className="col-span-2"><label className="label">Proporção</label>
                <select className="input" value={formato} onChange={(e) => setFormato(e.target.value)}>
                  {FORMATOS.map((f) => <option key={f.v} value={f.v}>{f.n}</option>)}
                </select></div>
            </div>
            <div>
              <label className="label">Imagem de referência</label>
              <div className="mb-2 flex flex-wrap gap-2">
                {(["produto", "personagem", "upload", "nenhuma"] as const).map((o) => (
                  <button key={o} onClick={() => setRefImg(o)} className={`chip ${refImg === o ? "border-fuchsia-500 bg-fuchsia-600/20" : ""}`}>
                    {{ produto: "📦 Produto", personagem: "🧑 Personagem", upload: "⬆️ Enviar", nenhuma: "Nenhuma" }[o]}
                  </button>))}
              </div>
              {refImg === "upload" ? <div className="w-40"><FotoUpload valor={upload} onChange={setUpload} /></div>
                : imagem ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={imagem} alt="" className="h-40 rounded-xl object-cover" />
                : refImg !== "nenhuma" && <p className="text-xs text-white/40">Selecione um {refImg} com foto.</p>}
              {imagem && m && !m.aceitaImagem && <p className="mt-1 text-xs text-amber-200">{m.nome} não aceita imagem; ela será ignorada.</p>}
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={audio} onChange={(e) => setAudio(e.target.checked)} /> Gerar áudio e falas</label>
            <button className="btn w-full py-3" disabled={!prompt.trim() || !m || estado === "gerando"} onClick={pedirConfirmacao}>
              {estado === "gerando" ? `⏳ Gerando... ${segundos}s` : `🎬 Revisar custo e gerar`}
            </button>
            {estado === "gerando" && <p className="text-xs text-white/40">Vídeos com IA levam de 1 a 5 minutos. Não feche a página.</p>}
          </div>

          {estado === "erro" && <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">{resultado.erro} <span className="block text-xs text-red-200/60">Falhas não são cobradas pelo AI Gateway.</span></div>}
          {resultado.url && (
            <div className="card">
              <video src={resultado.url} controls autoPlay loop className="w-full rounded-xl" />
              <p className="mt-2 text-xs text-white/50">Custo real: {resultado.custoRealUsd != null ? `US$ ${resultado.custoRealUsd.toFixed(4)}` : "não informado pelo provedor"} · estimado: {resultado.custoEstimadoUsd != null ? `US$ ${resultado.custoEstimadoUsd.toFixed(2)}` : "—"}</p>
              <a href={resultado.url} download="video-marketing.mp4" className="btn mt-3 w-full">⬇️ Baixar vídeo</a>
              {!resultado.url.startsWith("http") && <p className="mt-2 text-xs text-white/40">Baixe agora: configure o Vercel Blob para salvar na biblioteca.</p>}
            </div>
          )}
        </div>
      </div>
      {confirmando && <ConfirmarCusto r={confirmando} onConfirmar={gerar} onCancelar={() => setConfirmando(null)} />}
    </div>
  );
}
