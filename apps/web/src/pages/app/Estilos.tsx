import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Search, Star } from "lucide-react";
import { CATEGORIAS, ESTILOS } from "@core/estilos";
import { Titulo } from "@/components/Titulo";
import { Input } from "@/components/ui/campo";
import { botao } from "@/components/ui/button";
import { useFavoritos } from "@/lib/store";
import { cn } from "@/lib/utils";

const FAV = "__favoritos";

export default function Estilos() {
  const [params, setParams] = useSearchParams();
  const cat = params.get("cat") ?? "";
  const [busca, setBusca] = useState("");
  const { ids, alternar } = useFavoritos();
  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return ESTILOS.filter((e) => (cat === FAV ? ids.includes(e.id) : !cat || e.categoria === cat) &&
      (!q || `${e.nome} ${e.descricao} ${e.categoria}`.toLowerCase().includes(q)));
  }, [busca, cat, ids]);
  const filtro = (v: string, rotulo: React.ReactNode) => (
    <button key={v} type="button" aria-pressed={cat === v} onClick={() => setParams(v ? { cat: v } : {})}
      className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1 text-xs", cat === v ? "border-acento bg-acento text-fundo" : "border-linha text-suave hover:text-texto")}>{rotulo}</button>
  );

  return (
    <div>
      <Titulo titulo={`Estilos (${ESTILOS.length})`} sub="Escolha um estilo e gere o roteiro adaptado ao seu produto." />
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute top-3 left-3 size-4 text-suave" aria-hidden />
        <Input className="pl-9" placeholder="Buscar: unboxing, antes e depois, luxo…" aria-label="Buscar estilo" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>
      <div className="mb-5 flex gap-2 overflow-x-auto pb-2">
        {filtro("", "Todos")}
        {filtro(FAV, <><Star className="size-3" aria-hidden /> Favoritos ({ids.length})</>)}
        {CATEGORIAS.map((c) => filtro(c.nome, `${c.emoji} ${c.nome}`))}
      </div>
      <p className="mb-3 text-xs text-suave" aria-live="polite">{lista.length} {lista.length === 1 ? "estilo" : "estilos"}</p>
      {cat === FAV && !ids.length && <p className="text-sm text-suave">Toque na estrela de um estilo para guardá-lo aqui.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {lista.map((e) => {
          const fav = ids.includes(e.id);
          return (
            <div key={e.id} className="flex flex-col rounded-2xl border border-linha bg-grafite p-5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-medium">{e.emoji} {e.nome}</h2>
                <button type="button" onClick={() => alternar(e.id)} aria-pressed={fav} aria-label={fav ? `Tirar ${e.nome} dos favoritos` : `Favoritar ${e.nome}`}
                  className="-m-1 rounded p-1 text-suave hover:text-texto">
                  <Star className={cn("size-4", fav && "fill-acento text-acento")} />
                </button>
              </div>
              <p className="mt-1 text-xs text-suave">{e.categoria} · {e.duracao}s · {e.formato}</p>
              <p className="mt-3 text-sm text-suave">{e.descricao}</p>
              <ol className="mt-3 flex flex-wrap gap-1 text-[11px] text-suave">
                {e.estrutura.map((s, i) => <li key={i} className="rounded bg-grafite-2 px-2 py-0.5">{i + 1}. {s}</li>)}
              </ol>
              <div className="mt-auto pt-4"><Link to={`/app/roteiro?estilo=${e.id}`} className={botao({ variante: "contorno", className: "w-full" })}>Usar este estilo</Link></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
