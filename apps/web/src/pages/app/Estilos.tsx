import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowRight, ChevronLeft, ChevronRight, Clock, Film, Monitor, Search, SlidersHorizontal, Smartphone, Star, X } from "lucide-react";
import { CATEGORIAS, ESTILOS, type Estilo } from "@core/estilos";
import { ELEMENTOS, deParams } from "@core/personalizacao";
import { PainelEstilo } from "@/components/estilos/PainelEstilo";
import { botao } from "@/components/ui/button";
import { useFavoritos } from "@/lib/store";
import { cn } from "@/lib/utils";

const FAV = "__favoritos";
const FORMATOS = [["", "Todos"], ["9:16", "Vertical 9:16"], ["16:9", "Horizontal 16:9"]] as const;
const DURACOES = [["", "Qualquer duração"], ["curto", "Até 20s"], ["medio", "25 a 30s"], ["longo", "45s ou mais"]] as const;
const ORDENS = [["", "Em destaque"], ["curtos", "Mais curtos primeiro"], ["cenas", "Menos cenas primeiro"], ["nome", "Nome (A–Z)"]] as const;
const naFaixa = (d: number, f: string) => !f || (f === "curto" ? d <= 20 : f === "medio" ? d >= 25 && d <= 30 : d >= 45);
const totalPorCategoria = Object.fromEntries(CATEGORIAS.map((c) => [c.nome, c.total]));

/** Miniatura do estilo: quadro no formato do vídeo + linha do tempo das cenas, que “toca” ao passar o mouse. */
function Miniatura({ e }: { e: Estilo }) {
  const vertical = e.formato === "9:16";
  return (
    <div className="relative flex h-32 items-center gap-4 overflow-hidden rounded-xl bg-[radial-gradient(120%_120%_at_0%_0%,#1f2a12_0%,#141414_55%)] px-4">
      <div className={cn("relative shrink-0 overflow-hidden rounded-md border border-white/15 bg-black/50 shadow-lg shadow-black/40 transition-transform duration-500 group-hover:-rotate-3 group-hover:scale-105",
        vertical ? "h-24 w-[54px]" : "h-[54px] w-24")}>
        <span className="absolute inset-0 grid place-items-center text-2xl" aria-hidden>{e.emoji}</span>
        <span className="absolute inset-x-1.5 bottom-1.5 h-0.5 overflow-hidden rounded bg-white/15"><span className="mini-play block h-full w-full origin-left bg-acento" /></span>
      </div>
      <ol className="min-w-0 flex-1 space-y-1" aria-label="Cenas">
        {e.estrutura.slice(0, 5).map((s, i) => (
          <li key={i} className="mini-cena flex items-center gap-2 text-[11px] text-white/55" style={{ animationDelay: `${i * 0.35}s` }}>
            <span className="grid size-4 shrink-0 place-items-center rounded bg-white/10 text-[9px] tabular-nums">{i + 1}</span>
            <span className="truncate">{s}</span>
          </li>
        ))}
        {e.estrutura.length > 5 && <li className="pl-6 text-[10px] text-white/40">+{e.estrutura.length - 5} cenas</li>}
      </ol>
    </div>
  );
}

export default function Estilos() {
  const [params, setParams] = useSearchParams();
  const cat = params.get("cat") ?? "";
  const formato = params.get("formato") ?? "";
  const faixa = params.get("duracao") ?? "";
  const ordem = params.get("ordem") ?? "";
  const ver = ESTILOS.find((e) => e.id === params.get("ver"));
  const [busca, setBusca] = useState("");
  const { ids, alternar } = useFavoritos();
  const trilho = useRef<HTMLDivElement>(null);
  const campoBusca = useRef<HTMLInputElement>(null);
  const [setas, setSetas] = useState({ esq: false, dir: false });

  const mudar = (k: string, v: string) => setParams((q) => { const n = new URLSearchParams(q); if (v) n.set(k, v); else n.delete(k); return n; }, { replace: k !== "ver" });
  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    const l = ESTILOS.filter((e) => (cat === FAV ? ids.includes(e.id) : !cat || e.categoria === cat) &&
      (!formato || e.formato === formato) && naFaixa(e.duracao, faixa) &&
      (!q || `${e.nome} ${e.descricao} ${e.categoria} ${e.estrutura.join(" ")}`.toLowerCase().includes(q)));
    if (ordem === "curtos") return [...l].sort((a, b) => a.duracao - b.duracao);
    if (ordem === "cenas") return [...l].sort((a, b) => a.estrutura.length - b.estrutura.length);
    if (ordem === "nome") return [...l].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    return l;
  }, [busca, cat, ids, formato, faixa, ordem]);
  const filtrosAtivos = [formato, faixa, ordem, busca].filter(Boolean).length + (cat ? 1 : 0);

  // setas do trilho de categorias só aparecem quando há o que rolar
  useEffect(() => {
    const t = trilho.current!;
    const f = () => setSetas({ esq: t.scrollLeft > 4, dir: t.scrollLeft + t.clientWidth < t.scrollWidth - 4 });
    f(); t.addEventListener("scroll", f, { passive: true }); addEventListener("resize", f);
    return () => { t.removeEventListener("scroll", f); removeEventListener("resize", f); };
  }, []);
  // atalho "/" para buscar
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === "/" && !(e.target as HTMLElement).closest("input,textarea,select,dialog")) { e.preventDefault(); campoBusca.current?.focus(); } };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }, []);
  // categoria escolhida fica visível no trilho
  useEffect(() => { trilho.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest", inline: "center" }); }, [cat]);

  const chip = (v: string, rotulo: React.ReactNode, n?: number) => (
    <button key={v} type="button" aria-pressed={cat === v} onClick={() => mudar("cat", v)}
      className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs whitespace-nowrap transition-all active:scale-95",
        cat === v ? "border-acento bg-acento text-fundo" : "border-linha text-suave hover:border-suave/50 hover:text-texto")}>
      {rotulo}{n !== undefined && <span className={cn("tabular-nums", cat === v ? "text-fundo/60" : "text-suave/60")}>{n}</span>}
    </button>
  );
  const segmento = (k: string, atual: string, opcoes: readonly (readonly [string, string])[], icones?: Record<string, React.ReactNode>) => (
    <div className="flex shrink-0 rounded-lg border border-linha p-0.5" role="group">
      {opcoes.map(([v, t]) => (
        <button key={v} type="button" aria-pressed={atual === v} onClick={() => mudar(k, v)}
          className={cn("inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs whitespace-nowrap transition-colors", atual === v ? "bg-grafite-2 text-texto" : "text-suave hover:text-texto")}>
          {icones?.[v]}{t}
        </button>
      ))}
    </div>
  );

  return (
    <div>
      {/* Cabeçalho */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">Estilos de vídeo</h1>
          <p className="mt-2 max-w-xl text-sm text-suave">Escolha a estrutura do anúncio. Abra um estilo para ver a linha do tempo, tirar cenas e acrescentar legendas, preço, narração, música e mais.</p>
        </div>
        <dl className="flex gap-6 text-sm">
          <div><dt className="text-xs text-suave">Estilos</dt><dd className="font-display text-2xl font-semibold tabular-nums">{ESTILOS.length}</dd></div>
          <div><dt className="text-xs text-suave">Categorias</dt><dd className="font-display text-2xl font-semibold tabular-nums">{CATEGORIAS.length}</dd></div>
          <div><dt className="text-xs text-suave">Elementos extras</dt><dd className="font-display text-2xl font-semibold tabular-nums">{ELEMENTOS.length}</dd></div>
        </dl>
      </div>

      {/* Barra de filtros fixa */}
      <div className="sticky top-0 z-10 -mx-5 mb-5 space-y-3 border-b border-linha/60 bg-fundo/85 px-5 py-3 backdrop-blur-xl md:-mx-8 md:px-8">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-suave" aria-hidden />
          <input ref={campoBusca} value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, cena ou ideia: unboxing, antes e depois, luxo…" aria-label="Buscar estilo"
            className="h-11 w-full rounded-xl border border-linha bg-grafite pr-20 pl-10 text-sm outline-none placeholder:text-suave/70 focus:border-acento/60" />
          {busca ? (
            <button type="button" onClick={() => setBusca("")} aria-label="Limpar busca" className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-suave hover:text-texto"><X className="size-4" /></button>
          ) : <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-linha px-1.5 text-[10px] text-suave sm:block">/</kbd>}
        </div>

        <div className="relative">
          <div ref={trilho} className="sem-barra flex gap-2 overflow-x-auto scroll-smooth">
            {chip("", "Todos", ESTILOS.length)}
            {chip(FAV, <><Star className={cn("size-3", cat === FAV ? "fill-fundo" : "")} aria-hidden /> Favoritos</>, ids.length)}
            {CATEGORIAS.map((c) => chip(c.nome, `${c.emoji} ${c.nome}`, totalPorCategoria[c.nome]))}
          </div>
          {setas.esq && <button type="button" aria-label="Categorias anteriores" onClick={() => trilho.current!.scrollBy({ left: -320 })}
            className="absolute inset-y-0 left-0 hidden w-14 items-center bg-gradient-to-r from-fundo via-fundo/90 to-transparent text-suave hover:text-texto sm:flex"><ChevronLeft className="size-5" /></button>}
          {setas.dir && <button type="button" aria-label="Mais categorias" onClick={() => trilho.current!.scrollBy({ left: 320 })}
            className="absolute inset-y-0 right-0 hidden w-14 items-center justify-end bg-gradient-to-l from-fundo via-fundo/90 to-transparent text-suave hover:text-texto sm:flex"><ChevronRight className="size-5" /></button>}
        </div>

        <div className="sem-barra flex items-center gap-2 overflow-x-auto">
          <SlidersHorizontal className="size-4 shrink-0 text-suave" aria-hidden />
          {segmento("formato", formato, FORMATOS, { "9:16": <Smartphone className="size-3.5" aria-hidden />, "16:9": <Monitor className="size-3.5" aria-hidden /> })}
          {segmento("duracao", faixa, DURACOES)}
          <select value={ordem} onChange={(e) => mudar("ordem", e.target.value)} aria-label="Ordenar"
            className="h-8 shrink-0 rounded-lg border border-linha bg-fundo px-2 text-xs text-suave outline-none hover:text-texto">
            {ORDENS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
          {filtrosAtivos > 0 && (
            <button type="button" onClick={() => { setBusca(""); setParams({}, { replace: true }); }} className={cn(botao({ variante: "fantasma", tamanho: "p" }), "shrink-0")}><X /> Limpar filtros</button>
          )}
        </div>
      </div>

      <p className="mb-4 text-xs text-suave" aria-live="polite">{lista.length} {lista.length === 1 ? "estilo encontrado" : "estilos encontrados"}</p>
      {cat === FAV && !ids.length && <p className="rounded-xl border border-dashed border-linha p-8 text-center text-sm text-suave">Toque na estrela de um estilo para guardá-lo aqui.</p>}
      {!lista.length && cat !== FAV && (
        <div className="rounded-xl border border-dashed border-linha p-10 text-center text-sm text-suave">
          Nenhum estilo com esses filtros.{" "}
          <button type="button" className="text-acento underline" onClick={() => { setBusca(""); setParams({}, { replace: true }); }}>Limpar filtros</button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {lista.map((e, n) => {
          const fav = ids.includes(e.id);
          return (
            <article key={e.id} className="card-estilo group relative flex flex-col rounded-2xl border border-linha bg-grafite p-3 transition-all duration-300 hover:-translate-y-1 hover:border-acento/40 hover:shadow-[0_20px_50px_-20px_rgba(200,245,96,.25)]"
              style={{ animationDelay: `${Math.min(n, 12) * 35}ms` }}>
              <Miniatura e={e} />
              <div className="flex flex-1 flex-col px-2 pt-4 pb-1">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display text-base leading-tight font-semibold">
                    {/* o título abre o painel; a área do cartão inteira é clicável */}
                    <button type="button" onClick={() => mudar("ver", e.id)} className="text-left after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none">{e.nome}</button>
                  </h2>
                  <button type="button" onClick={() => alternar(e.id)} aria-pressed={fav} aria-label={fav ? `Tirar ${e.nome} dos favoritos` : `Favoritar ${e.nome}`}
                    className="relative z-[1] -m-1 rounded-lg p-1.5 text-suave transition-transform hover:text-texto active:scale-75">
                    <Star className={cn("size-4", fav && "fill-acento text-acento")} />
                  </button>
                </div>
                <p className="mt-1 text-xs text-suave">{e.emoji} {e.categoria}</p>
                <p className="mt-3 line-clamp-2 text-sm text-suave">{e.descricao}</p>
                <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] text-suave">
                  <span className="inline-flex items-center gap-1 rounded-md bg-grafite-2 px-2 py-1"><Clock className="size-3" aria-hidden />{e.duracao}s</span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-grafite-2 px-2 py-1">{e.formato === "9:16" ? <Smartphone className="size-3" aria-hidden /> : <Monitor className="size-3" aria-hidden />}{e.formato}</span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-grafite-2 px-2 py-1"><Film className="size-3" aria-hidden />{e.estrutura.length} cenas</span>
                </div>
                <div className="relative z-[1] mt-auto flex gap-2 pt-4">
                  <button type="button" onClick={() => mudar("ver", e.id)} className={botao({ variante: "contorno", tamanho: "p", className: "flex-1" })}><SlidersHorizontal /> Personalizar</button>
                  <Link to={`/app/roteiro?estilo=${e.id}`} className={botao({ tamanho: "p", className: "group/b flex-1" })}>Usar <ArrowRight className="transition-transform group-hover/b:translate-x-0.5" /></Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {ver && (
        <PainelEstilo key="painel" estilo={ver} favorito={ids.includes(ver.id)} alternarFavorito={() => alternar(ver.id)}
          inicial={deParams(ver, params)}
          aoFechar={() => setParams((q) => { const n = new URLSearchParams(q); ["ver", "sem", "add"].forEach((k) => n.delete(k)); return n; })}
          aoTrocar={(id) => setParams((q) => { const n = new URLSearchParams(q); n.set("ver", id); n.delete("sem"); n.delete("add"); return n; }, { replace: true })} />
      )}
    </div>
  );
}
