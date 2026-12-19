import { useEffect } from "react";
import { Link, useLocation } from "react-router";
import { CATEGORIAS, ESTILOS } from "@core/estilos";
import { botao } from "@/components/ui/button";

export default function EstilosPublico() {
  const { hash } = useLocation();
  useEffect(() => { if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView(); }, [hash]);
  return (
    <div className="mx-auto max-w-6xl px-5 py-14">
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{ESTILOS.length} estilos de anúncio</h1>
      <p className="mt-2 text-suave">Abra o app para buscar, favoritar e gerar o roteiro de qualquer um.</p>
      <Link to="/app/estilos" className={botao({ className: "mt-6" })}>Usar no app</Link>
      <div className="mt-12 space-y-12">
        {CATEGORIAS.map((c) => (
          <section key={c.nome} id={c.nome} className="scroll-mt-24">
            <h2 className="text-lg font-medium">{c.emoji} {c.nome} <span className="text-sm text-suave">· {c.total}</span></h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ESTILOS.filter((e) => e.categoria === c.nome).map((e) => (
                <li key={e.id} className="rounded-xl border border-linha p-4">
                  <div className="font-medium">{e.nome}</div>
                  <p className="mt-1 text-sm text-suave">{e.descricao}</p>
                  <p className="mt-2 text-xs text-suave">{e.duracao}s · {e.formato}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
