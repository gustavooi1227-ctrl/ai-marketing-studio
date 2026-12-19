// Painel lateral de um estilo: linha do tempo, tirar/repor cenas, acrescentar elementos e prévia ao vivo.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, Check, Clock, Film, Plus, RotateCcw, Star, Undo2, X } from "lucide-react";
import { ESTILOS, type Estilo } from "@core/estilos";
import { ELEMENTOS, GRUPOS, MIN_CENAS, SEM_PERSONALIZACAO, estruturaFinal, normalizar, paraParams, resumo, type Personalizacao } from "@core/personalizacao";
import { roteiroModelo } from "@core/roteiro";
import { PreviaMontagem } from "@/components/PreviaMontagem";
import { botao } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ICONE_ELEMENTO } from "./icones";

type Props = {
  estilo: Estilo;
  favorito: boolean;
  alternarFavorito: () => void;
  aoFechar: () => void;
  aoTrocar: (id: string) => void;
  /** escolhas trazidas da página do roteiro (para alterar) */
  inicial?: Personalizacao;
};

export function PainelEstilo({ estilo, favorito, alternarFavorito, aoFechar, aoTrocar, inicial }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const corpo = useRef<HTMLDivElement>(null);
  const [p, setP] = useState<Personalizacao>(inicial ?? SEM_PERSONALIZACAO);
  const [previa, setPrevia] = useState(false);

  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  // trocar de estilo começa do padrão e volta ao topo
  const primeiro = useRef(true);
  useEffect(() => {
    if (primeiro.current) { primeiro.current = false; return; }
    setP(SEM_PERSONALIZACAO); setPrevia(false); corpo.current?.scrollTo(0, 0);
  }, [estilo.id]);

  const chave = JSON.stringify(p);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const norm = useMemo(() => normalizar(estilo, p), [estilo, chave]);
  const final = estruturaFinal(estilo, norm);
  const cenasExtras = new Set(ELEMENTOS.filter((e) => e.tipo === "cena" && norm.extras.includes(e.id)).map((e) => e.cena!));
  const porCena = estilo.duracao / final.length;
  const alterado = norm.remover.length > 0 || norm.extras.length > 0;
  const podeRemover = final.length > MIN_CENAS;
  const parecidos = useMemo(() => ESTILOS.filter((e) => e.categoria === estilo.categoria && e.id !== estilo.id).slice(0, 4), [estilo]);
  const roteiro = useMemo(() => previa ? roteiroModelo({ estiloId: estilo.id, duracao: estilo.duracao, tom: "Divertido", objetivo: "Vender agora", personalizacao: norm }) : null,
    [previa, estilo, norm]);
  const destino = `/app/roteiro?${new URLSearchParams({ estilo: estilo.id, ...paraParams(norm) })}`;

  const alternarCena = (i: number) => setP((x) => ({ ...x, remover: x.remover.includes(i) ? x.remover.filter((y) => y !== i) : [...x.remover, i] }));
  const alternarExtra = (id: string) => setP((x) => ({ ...x, extras: x.extras.includes(id) ? x.extras.filter((y) => y !== id) : [...x.extras, id] }));
  const fechar = () => { ref.current?.close(); aoFechar(); };

  return (
    <dialog ref={ref} aria-labelledby="painel-titulo" onCancel={(e) => { e.preventDefault(); fechar(); }}
      onClick={(e) => { if (e.target === ref.current) fechar(); }}
      className="painel-estilo fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-[600px] border-l border-linha bg-fundo p-0 text-texto backdrop:bg-black/60 backdrop:backdrop-blur-sm">
      <div className="flex h-full flex-col">
        {/* Cabeçalho */}
        <header className="flex items-start gap-4 border-b border-linha p-5">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-grafite-2 text-2xl" aria-hidden>{estilo.emoji}</span>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-suave">{estilo.categoria}</p>
            <h2 id="painel-titulo" className="font-display text-xl font-semibold tracking-tight">{estilo.nome}</h2>
            <p className="mt-1 text-sm text-suave">{estilo.descricao}</p>
          </div>
          <button type="button" onClick={alternarFavorito} aria-pressed={favorito} aria-label={favorito ? "Tirar dos favoritos" : "Favoritar"} className="rounded-lg p-2 text-suave hover:bg-grafite-2 hover:text-texto">
            <Star className={cn("size-5", favorito && "fill-acento text-acento")} />
          </button>
          <button type="button" onClick={fechar} aria-label="Fechar" className="rounded-lg p-2 text-suave hover:bg-grafite-2 hover:text-texto"><X className="size-5" /></button>
        </header>

        <div ref={corpo} className="flex-1 space-y-8 overflow-y-auto p-5">
          {/* Linha do tempo */}
          <section aria-labelledby="t-linha">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h3 id="t-linha" className="font-medium">Linha do tempo</h3>
              <p className="text-xs text-suave tabular-nums"><Film className="inline size-3.5" aria-hidden /> {final.length} cenas · <Clock className="inline size-3.5" aria-hidden /> ~{estilo.duracao}s · {estilo.formato}</p>
            </div>
            <div className="flex h-9 gap-1 overflow-hidden rounded-lg" aria-hidden>
              {final.map((c, i) => (
                <div key={`${c}-${i}`} title={c} className={cn("linha-seg flex min-w-0 flex-1 items-center justify-center truncate px-1 text-[10px]",
                  cenasExtras.has(c) ? "bg-acento/25 text-acento" : i === 0 ? "bg-texto/15" : "bg-grafite-2 text-suave")} style={{ animationDelay: `${i * 40}ms` }}>{i + 1}</div>
              ))}
            </div>
            <ol className="mt-4 space-y-1.5">
              {final.map((etapa, pos) => {
                const extra = cenasExtras.has(etapa) ? ELEMENTOS.find((e) => e.cena === etapa)! : null;
                const original = estilo.estrutura.indexOf(etapa);
                return (
                  <li key={`${etapa}-${pos}`} className={cn("flex items-center gap-3 rounded-lg border px-3 py-2 text-sm", extra ? "border-acento/40 bg-acento/5" : "border-linha bg-grafite")}>
                    <span className={cn("w-5 text-xs tabular-nums", extra ? "text-acento" : "text-suave")}>{pos + 1}</span>
                    <span className="flex-1">{etapa}{extra && <span className="text-xs text-acento"> · nova</span>}</span>
                    <span className="text-xs text-suave tabular-nums">{Math.round(pos * porCena)}–{Math.round((pos + 1) * porCena)}s</span>
                    <button type="button" onClick={() => (extra ? alternarExtra(extra.id) : alternarCena(original))} disabled={!extra && !podeRemover}
                      className={cn(botao({ variante: "fantasma", tamanho: "p" }), "h-7")}
                      title={!extra && !podeRemover ? `O vídeo precisa de pelo menos ${MIN_CENAS} cenas` : undefined}><X /> Tirar</button>
                  </li>
                );
              })}
              {norm.remover.map((i) => (
                <li key={`fora-${i}`} className="flex items-center gap-3 rounded-lg border border-dashed border-linha px-3 py-2 text-sm text-suave/60">
                  <span className="w-5 text-xs">–</span>
                  <span className="flex-1 line-through">{estilo.estrutura[i]}</span>
                  <button type="button" onClick={() => alternarCena(i)} className={cn(botao({ variante: "contorno", tamanho: "p" }), "h-7")}><Undo2 /> Repor</button>
                </li>
              ))}
            </ol>
          </section>

          {/* Acrescentar */}
          <section aria-labelledby="t-acrescentar">
            <h3 id="t-acrescentar" className="font-medium">Acrescentar ao vídeo</h3>
            <p className="mt-1 text-xs text-suave">Cada escolha muda o roteiro: cenas novas entram antes do fechamento, textos aparecem sobre as cenas e o áudio vai junto com o roteiro.</p>
            {GRUPOS.map((g) => (
              <div key={g} className="mt-4">
                <p className="mb-2 text-[11px] font-medium tracking-wider text-suave uppercase">{g}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {ELEMENTOS.filter((e) => e.grupo === g).map((e) => {
                    const on = norm.extras.includes(e.id);
                    const Icone = ICONE_ELEMENTO[e.id] ?? Plus;
                    return (
                      <button key={e.id} type="button" aria-pressed={on} onClick={() => alternarExtra(e.id)}
                        className={cn("group flex items-start gap-3 rounded-xl border p-3 text-left transition-all active:scale-[.98]",
                          on ? "border-acento bg-acento/10" : "border-linha hover:border-suave/50 hover:bg-grafite")}>
                        <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg transition-colors", on ? "bg-acento text-fundo" : "bg-grafite-2 text-suave group-hover:text-texto")}>
                          {on ? <Check className="size-4" /> : <Icone className="size-4" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">{e.nome}</span>
                          <span className="block text-xs text-suave">{e.descricao}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>

          {/* Prévia */}
          <section aria-labelledby="t-previa">
            <div className="flex items-center justify-between gap-2">
              <h3 id="t-previa" className="font-medium">Prévia da montagem</h3>
              <button type="button" onClick={() => setPrevia((x) => !x)} className={botao({ variante: "contorno", tamanho: "p" })} aria-expanded={previa}>{previa ? "Esconder" : "Ver prévia"}</button>
            </div>
            {roteiro && <div className="mt-4"><PreviaMontagem roteiro={roteiro} formato={estilo.formato} /></div>}
          </section>

          {parecidos.length > 0 && (
            <section aria-labelledby="t-parecidos">
              <h3 id="t-parecidos" className="mb-3 font-medium">Parecidos em {estilo.categoria}</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {parecidos.map((e) => (
                  <button key={e.id} type="button" onClick={() => aoTrocar(e.id)} className="rounded-xl border border-linha p-3 text-left transition-colors hover:border-suave/50 hover:bg-grafite">
                    <span className="block text-sm font-medium">{e.emoji} {e.nome}</span>
                    <span className="line-clamp-1 block text-xs text-suave">{e.descricao}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Rodapé fixo */}
        <footer className="border-t border-linha bg-grafite/80 p-4 backdrop-blur">
          <p className="mb-3 min-h-4 text-xs text-suave" aria-live="polite">{alterado ? `Personalizado: ${resumo(estilo, norm)}` : "Estrutura original do estilo."}</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setP(SEM_PERSONALIZACAO)} disabled={!alterado} className={botao({ variante: "contorno" })}><RotateCcw /> Padrão</button>
            <Link to={destino} className={botao({ className: "group flex-1" })}>Criar roteiro<span className="hidden sm:inline"> com estas escolhas</span> <ArrowRight className="transition-transform group-hover:translate-x-0.5" /></Link>
          </div>
        </footer>
      </div>
    </dialog>
  );
}
