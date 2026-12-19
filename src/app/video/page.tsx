"use client";
import { useEffect, useMemo, useState } from "react";
import Titulo from "@/components/Titulo";
import FotoUpload from "@/components/FotoUpload";
import { ESTILOS } from "@/data/estilos";
import { MODELOS_VIDEO } from "@/lib/modelos";
import { useLista, uid, descreverPersonagem, type Personagem, type Produto, type VideoGerado } from "@/lib/store";

const FORMATOS = [{ v: "9:16", n: "Vertical 9:16 (Reels/TikTok)" }, { v: "16:9", n: "Horizontal 16:9 (YouTube)" }, { v: "1:1", n: "Quadrado 1:1 (Feed)" }];

export default function VideoPrompt() {
  const produtos = useLista<Produto>("produtos").itens;
  const personagens = useLista<Personagem>("personagens").itens;
  const { adicionar } = useLista<VideoGerado>("videos");
  const [prompt, setPrompt] = useState("");
  const [estiloId, setEstiloId] = useState("");
  const [produtoId, setProdutoId] = useState("");
  const [personagemId, setPersonagemId] = useState("");
  const [refImg, setRefImg] = useState<"produto" | "personagem" | "upload" | "nenhuma">("produto");
  const [upload, setUpload] = useState<string>();
  const [modelo, setModelo] = useState(MODELOS_VIDEO[0].id);
  const [duracao, setDuracao] = useState(8);
  const [formato, setFormato] = useState("9:16");
  const [audio, setAudio] = useState(true);
  const [estado, setEstado] = useState<"" | "gerando" | "pronto" | "erro">("");
  const [segundos, setSegundos] = useState(0);
  const [resultado, setResultado] = useState<{ url?: string; erro?: string }>({});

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

  const m = MODELOS_VIDEO.find((x) => x.id === modelo)!;
  useEffect(() => { if (!m.duracoes.includes(duracao)) setDuracao(m.duracoes[m.duracoes.length - 1]); }, [m, duracao]);
  const produto = produtos.find((p) => p.id === produtoId);
  const personagem = personagens.find((p) => p.id === personagemId);
  const estilo = ESTILOS.find((e) => e.id === estiloId);
  const imagem = refImg === "produto" ? produto?.foto : refImg === "personagem" ? personagem?.foto : refImg === "upload" ? upload : undefined;

  const promptFinal = useMemo(() => [
    prompt.trim(),
    estilo && `Style: ${estilo.nome} — ${estilo.descricao}`,
    personagem && `Main character (keep identical in every shot): ${descreverPersonagem(personagem)}`,
    produto && `Product featured: ${produto.nome} — ${produto.descricao}. Show the product clearly, exactly as in the reference image.`,
    audio && m.audio && "Dialogue in Brazilian Portuguese.",
  ].filter(Boolean).join("\n"), [prompt, estilo, personagem, produto, audio, m]);

  async function gerar() {
    setEstado("gerando"); setSegundos(0); setResultado({});
    try {
      const r = await fetch("/api/video", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: promptFinal, modelo, duracao, formato, imagem: m.imagem ? imagem : undefined, audio }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.erro || "Falha ao gerar");
      setResultado({ url: d.url }); setEstado("pronto");
      if (d.url.startsWith("http")) adicionar({ id: uid(), criadoEm: Date.now(), url: d.url, prompt: promptFinal, modelo: m.nome, duracao });
    } catch (e) { setResultado({ erro: (e as Error).message }); setEstado("erro"); }
  }

  return (
    <div>
      <Titulo titulo="Vídeo por Prompt" sub="Descreva a cena, escolha personagem, produto, duração e a IA de vídeo." />
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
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
            <label className="label">Escolha a IA de vídeo</label>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {MODELOS_VIDEO.map((x) => (
                <button key={x.id} onClick={() => setModelo(x.id)}
                  className={`rounded-xl border p-3 text-left text-sm transition ${modelo === x.id ? "border-fuchsia-500 bg-fuchsia-600/15" : "border-white/10 hover:bg-white/5"}`}>
                  <div className="font-semibold">{x.nome}</div>
                  <div className="text-xs text-white/40">{x.empresa}</div>
                  <div className="mt-1 flex flex-wrap gap-1 text-[10px] text-white/60">
                    {x.imagem && <span className="rounded bg-white/10 px-1.5">📷 imagem</span>}
                    {x.audio && <span className="rounded bg-white/10 px-1.5">🔊 áudio</span>}
                    <span className="rounded bg-white/10 px-1.5">⏱ até {Math.max(...x.duracoes)}s</span>
                  </div>
                  {x.destaque && <div className="mt-1 text-[11px] text-fuchsia-300">{x.destaque}</div>}
                </button>
              ))}
            </div>
          </div>

          <details className="card text-xs text-white/50"><summary className="cursor-pointer text-sm text-white/70">Ver prompt final enviado à IA</summary><pre className="mt-2 whitespace-pre-wrap">{promptFinal || "—"}</pre></details>
        </div>

        <div className="space-y-4">
          <div className="card space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Duração</label>
                <select className="input" value={duracao} onChange={(e) => setDuracao(+e.target.value)}>
                  {m.duracoes.map((d) => <option key={d} value={d}>{d} segundos</option>)}
                </select></div>
              <div><label className="label">Formato</label>
                <select className="input" value={formato} onChange={(e) => setFormato(e.target.value)}>
                  {FORMATOS.map((f) => <option key={f.v} value={f.v}>{f.n}</option>)}
                </select></div>
            </div>
            <div>
              <label className="label">Imagem de referência</label>
              {m.imagem ? (
                <>
                  <div className="mb-2 flex flex-wrap gap-2">
                    {(["produto", "personagem", "upload", "nenhuma"] as const).map((o) => (
                      <button key={o} onClick={() => setRefImg(o)} className={`chip ${refImg === o ? "border-fuchsia-500 bg-fuchsia-600/20" : ""}`}>
                        {{ produto: "📦 Produto", personagem: "🧑 Personagem", upload: "⬆️ Enviar", nenhuma: "Nenhuma" }[o]}
                      </button>))}
                  </div>
                  {refImg === "upload" ? <div className="w-40"><FotoUpload valor={upload} onChange={setUpload} /></div>
                    : imagem ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={imagem} alt="" className="h-40 rounded-xl object-cover" />
                    : refImg !== "nenhuma" && <p className="text-xs text-white/40">Selecione um {refImg} com foto.</p>}
                </>
              ) : <p className="text-xs text-white/40">Este modelo gera só a partir do texto. Escolha um modelo com 📷 para usar a foto do produto.</p>}
            </div>
            {m.audio && (
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={audio} onChange={(e) => setAudio(e.target.checked)} /> Gerar áudio e falas</label>
            )}
            <p className="text-xs text-white/60">💰 Custo estimado: {m.preco
              ? <b className="text-white">US$ {(duracao * m.preco[audio && m.audio ? 1 : 0]).toFixed(2)}</b>
              : <b className="text-white">varia (cobrado por tokens)</b>} <span className="text-white/40">· cobrado no seu AI Gateway</span></p>
            <button className="btn w-full py-3" disabled={!prompt.trim() || estado === "gerando"} onClick={gerar}>
              {estado === "gerando" ? `⏳ Gerando... ${segundos}s` : `🎬 Gerar vídeo com ${m.nome}`}
            </button>
            {estado === "gerando" && <p className="text-xs text-white/40">Vídeos com IA levam de 1 a 5 minutos. Não feche a página.</p>}
          </div>

          {estado === "erro" && <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">{resultado.erro}</div>}
          {resultado.url && (
            <div className="card">
              <video src={resultado.url} controls autoPlay loop className="w-full rounded-xl" />
              <a href={resultado.url} download="video-marketing.mp4" className="btn mt-3 w-full">⬇️ Baixar vídeo</a>
              {!resultado.url.startsWith("http") && <p className="mt-2 text-xs text-white/40">Baixe agora: configure o Vercel Blob para salvar na biblioteca.</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
