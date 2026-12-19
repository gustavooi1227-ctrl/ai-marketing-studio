"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Titulo from "@/components/Titulo";
import { ESTILOS } from "@/data/estilos";
import { MODELOS_TEXTO } from "@/lib/modelos";
import { useLista, uid, descreverPersonagem, type Personagem, type Produto, type Roteiro } from "@/lib/store";

const TONS = ["Divertido", "Emocional", "Profissional", "Luxuoso", "Urgente", "Inspirador", "Descontraído", "Didático"];
const OBJETIVOS = ["Vender agora", "Gerar seguidores", "Lançamento", "Reconhecimento de marca", "Captar leads", "Engajamento"];

export default function RoteiroPage() {
  const router = useRouter();
  const produtos = useLista<Produto>("produtos").itens;
  const personagens = useLista<Personagem>("personagens").itens;
  const { adicionar } = useLista<Roteiro>("roteiros");
  const [estiloId, setEstiloId] = useState(ESTILOS[0].id);
  const [busca, setBusca] = useState("");
  const [produtoId, setProdutoId] = useState("");
  const [personagemId, setPersonagemId] = useState("");
  const [duracao, setDuracao] = useState(30);
  const [tom, setTom] = useState(TONS[0]);
  const [objetivo, setObjetivo] = useState(OBJETIVOS[0]);
  const [modelo, setModelo] = useState(MODELOS_TEXTO[0].id);
  const [extra, setExtra] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [res, setRes] = useState<(Omit<Roteiro, "id" | "criadoEm" | "estiloId" | "duracao"> & { aviso?: string }) | null>(null);
  const [salvo, setSalvo] = useState(false);
  const [locais, setLocais] = useState<string[]>([]);
  useEffect(() => {
    fetch("/api/hardware").then((r) => r.json()).then((d) => setLocais((d.hardware?.ollama?.modelos ?? []).map((m: { nome: string }) => m.nome))).catch(() => {});
  }, []);

  useEffect(() => {
    const e = new URLSearchParams(location.search).get("estilo");
    const est = ESTILOS.find((x) => x.id === e);
    if (est) { setEstiloId(est.id); setDuracao(est.duracao); }
  }, []);
  const estilo = ESTILOS.find((e) => e.id === estiloId)!;
  const filtrados = useMemo(() => ESTILOS.filter((e) => `${e.nome} ${e.categoria}`.toLowerCase().includes(busca.toLowerCase())), [busca]);
  const produto = produtos.find((p) => p.id === produtoId);
  const personagem = personagens.find((p) => p.id === personagemId);

  async function gerar() {
    setCarregando(true); setRes(null); setSalvo(false);
    const r = await fetch("/api/roteiro", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estiloId, duracao, tom, objetivo, modelo, extra, produto, personagem: descreverPersonagem(personagem) }),
    });
    setRes(await r.json()); setCarregando(false);
  }

  function paraVideo(prompt: string) {
    sessionStorage.setItem("rascunhoVideo", JSON.stringify({ prompt, produtoId, personagemId, formato: estilo.formato }));
    router.push("/video");
  }

  return (
    <div>
      <Titulo titulo="Criar Roteiro" sub="A IA monta o roteiro cena a cena no estilo escolhido, com falas e prompts prontos para gerar o vídeo." />
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <div className="card space-y-4 self-start">
          <div>
            <label className="label">Estilo</label>
            <input className="input mb-2" placeholder="Buscar estilo..." value={busca} onChange={(e) => setBusca(e.target.value)} />
            <select className="input" value={estiloId} onChange={(e) => { setEstiloId(e.target.value); setDuracao(ESTILOS.find((x) => x.id === e.target.value)!.duracao); }}>
              {filtrados.map((e) => <option key={e.id} value={e.id}>{e.emoji} {e.nome} — {e.categoria}</option>)}
            </select>
            <p className="mt-2 text-xs text-white/50">{estilo.descricao} <br />Estrutura: {estilo.estrutura.join(" → ")}</p>
          </div>
          <div>
            <label className="label">Produto</label>
            <select className="input" value={produtoId} onChange={(e) => setProdutoId(e.target.value)}>
              <option value="">— selecione —</option>
              {produtos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
            {!produtos.length && <a href="/produtos" className="text-xs text-fuchsia-300">+ cadastrar produto</a>}
          </div>
          <div>
            <label className="label">Personagem</label>
            <select className="input" value={personagemId} onChange={(e) => setPersonagemId(e.target.value)}>
              <option value="">— sem personagem / narrador —</option>
              {personagens.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Duração</label>
              <select className="input" value={duracao} onChange={(e) => setDuracao(+e.target.value)}>
                {[6, 10, 15, 20, 25, 30, 45, 60, 90].map((d) => <option key={d} value={d}>{d} segundos</option>)}
              </select></div>
            <div><label className="label">Tom</label>
              <select className="input" value={tom} onChange={(e) => setTom(e.target.value)}>{TONS.map((t) => <option key={t}>{t}</option>)}</select></div>
            <div><label className="label">Objetivo</label>
              <select className="input" value={objetivo} onChange={(e) => setObjetivo(e.target.value)}>{OBJETIVOS.map((t) => <option key={t}>{t}</option>)}</select></div>
            <div><label className="label">IA do roteiro</label>
              <select className="input" value={modelo} onChange={(e) => setModelo(e.target.value)}><optgroup label="Nuvem (AI Gateway, pago)">{MODELOS_TEXTO.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</optgroup>
                {locais.length > 0 && <optgroup label="Local (Ollama, gratuito)">{locais.map((n) => <option key={n} value={`ollama:${n}`}>{n}</option>)}</optgroup>}
              </select></div>
          </div>
          <div><label className="label">Instruções extras</label>
            <textarea className="input min-h-20" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Ex.: mencionar frete grátis, cupom VERAO10..." /></div>
          <button className="btn w-full" onClick={gerar} disabled={carregando}>{carregando ? "⏳ Escrevendo roteiro..." : "✨ Gerar roteiro"}</button>
        </div>

        <div>
          {!res && !carregando && <div className="card text-center text-white/40">O roteiro aparece aqui.</div>}
          {carregando && <div className="card animate-pulse text-center text-white/60">A IA está escrevendo seu roteiro...</div>}
          {res && (
            <div className="space-y-4">
              {res.aviso && <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">{res.aviso}</div>}
              <div className="card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold">{res.titulo}</h2>
                  <div className="flex gap-2">
                    <button className="btn-ghost" onClick={() => navigator.clipboard.writeText(
                      `${res.titulo}\n\n${res.cenas.map((c) => `[${c.tempo}] ${c.visual}\nFala: ${c.fala}\nTela: ${c.texto_tela}`).join("\n\n")}\n\nCTA: ${res.cta}\n\n${res.legenda}\n${res.hashtags.join(" ")}`)}>📋 Copiar</button>
                    <button className="btn" disabled={salvo} onClick={() => { adicionar({ ...res, id: uid(), criadoEm: Date.now(), estiloId, produtoId, personagemId, duracao }); setSalvo(true); }}>{salvo ? "✅ Salvo" : "💾 Salvar"}</button>
                  </div>
                </div>
                <p className="mt-2 text-sm"><b className="text-fuchsia-300">Gancho:</b> {res.gancho}</p>
              </div>
              {res.cenas.map((c, i) => (
                <div key={i} className="card">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="chip bg-fuchsia-600/20">Cena {i + 1} · {c.tempo}</span>
                    <button className="btn-ghost text-xs" onClick={() => paraVideo(c.prompt_video)}>🎥 Gerar vídeo desta cena</button>
                  </div>
                  <p className="text-sm"><b className="text-white/50">🎬 Visual:</b> {c.visual}</p>
                  <p className="mt-1 text-sm"><b className="text-white/50">🗣️ Fala:</b> “{c.fala}”</p>
                  <p className="mt-1 text-sm"><b className="text-white/50">🔤 Texto na tela:</b> {c.texto_tela}</p>
                  <details className="mt-2 text-xs text-white/40"><summary className="cursor-pointer">Prompt da IA de vídeo</summary><p className="mt-1">{c.prompt_video}</p></details>
                </div>
              ))}
              <div className="card text-sm">
                <p><b className="text-fuchsia-300">CTA:</b> {res.cta}</p>
                <p className="mt-2 whitespace-pre-wrap"><b className="text-white/50">Legenda:</b> {res.legenda}</p>
                <p className="mt-2 text-fuchsia-300/80">{res.hashtags?.join(" ")}</p>
                <button className="btn mt-4" onClick={() => paraVideo(`${estilo.descricao} ${res.cenas.map((c) => c.prompt_video).join(" Then: ")}`)}>🎥 Gerar vídeo do roteiro inteiro</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
