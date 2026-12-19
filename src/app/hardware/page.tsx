"use client";
import { useCallback, useEffect, useState } from "react";
import Titulo from "@/components/Titulo";
import type { Hardware } from "@/lib/hardware/tipos";
import type { Diagnostico, Avaliacao } from "@/lib/hardware/recomendar";

type Resp = { hardware: Hardware; diagnostico: Diagnostico; tarefa: { descricao: string } | null };
type Voz = { chave: string; nome: string; qualidade: string; tamanhoMB: number; licencaUrl: string | null };

const TIPOS: [Avaliacao["modelo"]["tipo"], string][] = [["texto", "📝 Texto (roteiros)"], ["transcricao", "🎙️ Transcrição (legendas)"], ["narracao", "🔊 Narração"], ["imagem", "🖼️ Imagem"], ["video", "🎞️ Vídeo"]];
const INSTRUCOES: Record<string, string> = {
  "whisper.cpp": "Instalação manual por enquanto: baixe o whisper.cpp (github.com/ggml-org/whisper.cpp) e o arquivo do modelo ggml. A integração automática chega na fase 8 (legendas).",
  Piper: "Instalação manual por enquanto: baixe o Piper (github.com/OHF-Voice/piper1-gpl) e uma voz pt_BR abaixo, conferindo a licença no cartão do modelo.",
  ComfyUI: "Instale o ComfyUI (comfy.org) e baixe os pesos oficiais pelo próprio ComfyUI. O estúdio só detecta e usa o ComfyUI; não baixa pesos de terceiros automaticamente.",
};

function Card({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return <div className="card p-4"><div className="text-xs uppercase tracking-wide text-white/40">{titulo}</div><div className="mt-1 text-sm">{children}</div></div>;
}

export default function MeuHardware() {
  const [d, setD] = useState<Resp | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [confirmar, setConfirmar] = useState<Avaliacao | null>(null);
  const [progresso, setProgresso] = useState<{ texto: string; pct?: number } | null>(null);
  const [teste, setTeste] = useState<Record<string, string>>({});
  const [vozes, setVozes] = useState<{ vozes: Voz[]; erro?: string } | null>(null);
  const [controle, setControle] = useState<AbortController | null>(null);

  const diagnosticar = useCallback(() => {
    setCarregando(true);
    fetch("/api/hardware").then((r) => r.json()).then((x) => { setD(x); localStorage.setItem("diagnosticoFeito", "1"); }).finally(() => setCarregando(false));
  }, []);
  useEffect(diagnosticar, [diagnosticar]);

  async function instalar(a: Avaliacao) {
    setConfirmar(null);
    const ctrl = new AbortController(); setControle(ctrl);
    setProgresso({ texto: `Iniciando download de ${a.modelo.nome}...` });
    try {
      const r = await fetch("/api/hardware/ollama", { method: "POST", signal: ctrl.signal, body: JSON.stringify({ acao: "instalar", modelo: a.modelo.id, confirmado: true }) });
      if (!r.ok || !r.body) throw new Error((await r.json()).erro);
      const leitor = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "";
      for (;;) {
        const { value, done } = await leitor.read();
        if (done) break;
        buf += value;
        const linhas = buf.split("\n"); buf = linhas.pop() ?? "";
        for (const l of linhas.filter(Boolean)) {
          const p = JSON.parse(l);
          if (p.error) throw new Error(p.error);
          setProgresso({ texto: p.status, pct: p.total ? Math.round((p.completed ?? 0) / p.total * 100) : undefined });
        }
      }
      setProgresso({ texto: `✅ ${a.modelo.nome} instalado.` });
      diagnosticar();
    } catch (e) {
      setProgresso({ texto: (e as Error).name === "AbortError" ? "Download cancelado." : `❌ ${(e as Error).message}` });
    } finally { setControle(null); }
  }

  async function testar(a: Avaliacao) {
    setTeste({ ...teste, [a.modelo.id]: "Testando (pode levar alguns segundos)..." });
    const r = await fetch("/api/hardware/ollama", { method: "POST", body: JSON.stringify({ acao: "testar", modelo: a.modelo.id, confirmado: true }) });
    const x = await r.json();
    setTeste((t) => ({ ...t, [a.modelo.id]: x.erro ? `❌ ${x.erro}` : `${x.tokensPorSegundo ?? "?"} tokens/s — ${x.veredito}. Resposta: “${x.resposta?.trim().slice(0, 120)}”` }));
  }

  async function cancelar() {
    controle?.abort();
    await fetch("/api/hardware/ollama", { method: "DELETE" });
  }

  if (!d) return <div><Titulo titulo="Meu Hardware" sub="Diagnóstico do computador para escolher modelos gratuitos locais." /><div className="card animate-pulse text-white/60">{carregando ? "Analisando o computador (somente leitura)..." : "—"}</div></div>;
  const { hardware: h, diagnostico: g } = d;
  const corNivel = g.nivel === "Avançado" ? "text-emerald-300" : g.nivel === "Intermediário" ? "text-sky-300" : "text-amber-300";

  return (
    <div>
      <Titulo titulo="Meu Hardware" sub="Diagnóstico somente leitura: nada é instalado ou alterado sem a sua autorização." />
      {h.avisos.map((a) => <div key={a} className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">{a}</div>)}

      <div className="card mb-6 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-br from-fuchsia-600/15 to-violet-600/5">
        <div>
          <div className="text-xs uppercase tracking-wide text-white/40">Classificação</div>
          <div className={`text-3xl font-bold ${corNivel}`}>{g.nivel}</div>
          <ul className="mt-2 text-xs text-white/60">{g.explicacaoNivel.map((e) => <li key={e}>• {e}</li>)}</ul>
        </div>
        <div className="text-right">
          <div className="text-xs text-white/40">Espaço necessário para a configuração recomendada</div>
          <div className="text-2xl font-semibold">{g.espacoNecessarioGB} GB</div>
          <div className="text-xs text-white/40">Livre: {h.discoLivreGB ?? "?"} GB em {h.discoCaminho}</div>
          <button className="btn-ghost mt-2 text-xs" onClick={diagnosticar} disabled={carregando}>{carregando ? "Analisando..." : "🔄 Refazer diagnóstico"}</button>
        </div>
      </div>

      <h2 className="mb-3 font-semibold">Hardware encontrado</h2>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card titulo="Sistema">{h.so.nome}<div className="text-xs text-white/50">versão {h.so.versao}{h.so.build && ` · build ${h.so.build}`} · {h.so.arquitetura}</div></Card>
        <Card titulo="Processador">{h.cpu.modelo}<div className="text-xs text-white/50">{h.cpu.nucleos} núcleos · {h.cpu.threads} threads</div></Card>
        <Card titulo="Memória RAM">{h.ramDisponivelGB} GB disponíveis<div className="text-xs text-white/50">de {h.ramTotalGB} GB</div>
          <div className="mt-2 h-1.5 rounded bg-white/10"><div className="h-1.5 rounded bg-fuchsia-500" style={{ width: `${Math.round(100 - h.ramDisponivelGB / h.ramTotalGB * 100)}%` }} /></div></Card>
        <Card titulo="Disco">{h.discoLivreGB ?? "?"} GB livres<div className="text-xs text-white/50">{h.discoCaminho}</div></Card>
        <Card titulo="Placa de vídeo">{h.gpus.length ? h.gpus.map((x) => (
          <div key={x.nome} className="mb-1">{x.nome}<div className="text-xs text-white/50">VRAM: {x.vramTotalGB !== null ? `${x.vramTotalGB} GB` : "não informada"}{x.vramLivreGB !== null && ` (${x.vramLivreGB} livres)`} · {x.dedicada ? "dedicada" : "integrada"} · fonte: {x.fonte}</div></div>
        )) : "Nenhuma GPU detectada"}</Card>
        <Card titulo="Aceleração de IA">{h.aceleracao.detalhes}<div className="text-xs text-white/50">CUDA {h.aceleracao.cuda ? "✅" : "—"} · Metal {h.aceleracao.metal ? "✅" : "—"} · DirectML {h.aceleracao.directml ? "✅" : "—"}</div></Card>
        <Card titulo="Ollama">{h.ollama.rodando ? `🟢 v${h.ollama.versao}` : h.ollama.instalado ? "🟡 instalado, fechado" : "⚪ não instalado"}<div className="text-xs text-white/50">{h.ollama.motivo}</div></Card>
        <Card titulo="ComfyUI">{h.comfyui.rodando ? "🟢 em execução" : "⚪ não encontrado"} · compatibilidade {h.comfyui.compatibilidade}<div className="text-xs text-white/50">{h.comfyui.motivo}</div></Card>
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h2 className="mb-2 font-semibold">Funcionalidades neste computador</h2>
          <ul className="space-y-1 text-sm">{g.funcionalidades.map((f) => <li key={f.nome}>{f.disponivel ? "✅" : "⛔"} <b>{f.nome}</b> <span className="text-white/50">— {f.detalhe}</span></li>)}</ul>
        </div>
        <div className="card">
          <h2 className="mb-2 font-semibold">Melhor configuração gratuita</h2>
          <ul className="space-y-1 text-sm">{g.melhorConfiguracao.map((m) => <li key={m}>⭐ {m}</li>)}</ul>
          <h3 className="mb-1 mt-4 text-sm font-semibold">Limitações</h3>
          <ul className="space-y-1 text-xs text-white/60">{g.limitacoes.map((l) => <li key={l}>• {l}</li>)}</ul>
        </div>
      </div>

      {(progresso || d.tarefa) && (
        <div className="card mb-6 border-fuchsia-500/40">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm">{progresso?.texto ?? d.tarefa?.descricao}</div>
            {controle && <button className="btn-ghost text-xs" onClick={cancelar}>Cancelar</button>}
          </div>
          {progresso?.pct !== undefined && <div className="mt-2 h-2 rounded bg-white/10"><div className="h-2 rounded bg-fuchsia-500 transition-all" style={{ width: `${progresso.pct}%` }} /></div>}
        </div>
      )}

      <h2 className="mb-3 font-semibold">Modelos recomendados e incompatíveis</h2>
      <div className="space-y-6">
        {TIPOS.map(([tipo, rotulo]) => (
          <div key={tipo}>
            <h3 className="mb-2 text-sm text-white/70">{rotulo}</h3>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {g.avaliacoes.filter((a) => a.modelo.tipo === tipo).map((a) => (
                <div key={a.modelo.id} className={`card p-4 ${a.recomendado ? "border-fuchsia-500/60" : ""} ${!a.compativel ? "opacity-60" : ""}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold">{a.modelo.nome}</div>
                    <span className="chip text-[10px]">{a.recomendado ? "⭐ recomendado" : a.compativel ? "compatível" : "incompatível"}</span>
                  </div>
                  <div className="mt-1 text-xs text-white/50">{a.modelo.motor} · {a.modelo.aproximado ? "≈ " : ""}{a.modelo.tamanhoGB >= 1 ? `${a.modelo.tamanhoGB} GB` : `${Math.round(a.modelo.tamanhoGB * 1000)} MB`} · RAM {a.modelo.ramMinGB} GB{a.modelo.vramMinGB ? ` · VRAM ${a.modelo.vramMinGB} GB` : ""} · {a.modelo.licenca}</div>
                  <p className="mt-2 text-xs text-white/70">{a.modelo.nota}</p>
                  <p className={`mt-1 text-xs ${a.compativel ? "text-emerald-300/80" : "text-red-300/80"}`}>{a.motivo}</p>
                  {a.modelo.instalavelPeloApp ? (
                    <div className="mt-3 flex gap-2">
                      {a.instalado
                        ? <><span className="text-xs text-emerald-300">✅ instalado</span><button className="btn-ghost text-xs" disabled={!!controle} onClick={() => testar(a)}>Testar desempenho</button></>
                        : <button className="btn text-xs" disabled={!a.compativel || !h.ollama.rodando || !!controle} onClick={() => setConfirmar(a)}>{h.ollama.rodando ? "Instalar" : "Abra o Ollama para instalar"}</button>}
                    </div>
                  ) : <p className="mt-3 text-[11px] text-white/40">{INSTRUCOES[a.modelo.motor]}</p>}
                  {teste[a.modelo.id] && <p className="mt-2 text-xs text-white/70">{teste[a.modelo.id]}</p>}
                  {a.modelo.motor === "Piper" && (
                    <div className="mt-2">
                      {!vozes ? <button className="btn-ghost text-xs" onClick={() => fetch("/api/hardware/piper").then((r) => r.json()).then(setVozes)}>Ver vozes pt_BR e licenças</button>
                        : vozes.erro ? <p className="text-xs text-amber-200">{vozes.erro}</p>
                        : <ul className="text-xs">{vozes.vozes.map((v) => <li key={v.chave}>{v.nome} ({v.qualidade}, {v.tamanhoMB} MB) {v.licencaUrl && <a className="text-fuchsia-300 underline" href={v.licencaUrl} target="_blank" rel="noreferrer">licença</a>}</li>)}</ul>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {confirmar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true">
          <div className="card w-full max-w-md bg-[#12121c]! shadow-2xl">
            <h2 className="text-lg font-bold">Autorizar instalação</h2>
            <dl className="mt-3 space-y-1 text-sm">
              {[["Modelo", confirmar.modelo.nome], ["Motor", "Ollama (local, gratuito)"], ["Download", `${confirmar.modelo.tamanhoGB} GB`], ["RAM necessária", `${confirmar.modelo.ramMinGB} GB livres`], ["Disco livre", `${h.discoLivreGB ?? "?"} GB`], ["Licença", confirmar.modelo.licenca], ["Avaliação", confirmar.motivo]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4"><dt className="text-white/50">{k}</dt><dd className="text-right">{v}</dd></div>))}
            </dl>
            <p className="mt-3 text-xs text-white/50">O download é feito pelo Ollama a partir da biblioteca oficial. Pode ser cancelado a qualquer momento. Nenhum outro modelo pesado roda ao mesmo tempo.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => setConfirmar(null)}>Cancelar</button>
              <button className="btn" onClick={() => instalar(confirmar)}>Autorizar e instalar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
