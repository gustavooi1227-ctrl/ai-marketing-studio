import { Link } from "react-router";
import { ArrowRight, BookOpen, Package, PenLine, Star, Users } from "lucide-react";
import { ESTILOS } from "@core/estilos";
import { Card } from "@/components/ui/card";
import { botao } from "@/components/ui/button";
import { Titulo } from "@/components/Titulo";
import { useFavoritos, useLista, type Personagem, type Produto, type Roteiro } from "@/lib/store";

export default function Painel() {
  const produtos = useLista<Produto>("produtos").itens;
  const personagens = useLista<Personagem>("personagens").itens;
  const roteiros = useLista<Roteiro>("roteiros").itens;
  const fav = useFavoritos().ids;
  const numeros = [
    ["Produtos", produtos.length, Package, "/app/produtos"],
    ["Personagens", personagens.length, Users, "/app/personagens"],
    ["Roteiros salvos", roteiros.length, BookOpen, "/app/biblioteca"],
    ["Estilos favoritos", fav.length, Star, "/app/estilos"],
  ] as const;
  const proximo = !produtos.length
    ? { t: "Cadastre seu primeiro produto", d: "A foto e os benefícios entram nos roteiros e nos prompts.", to: "/app/produtos" }
    : { t: "Crie um roteiro", d: `Escolha um dos ${ESTILOS.length} estilos e gere as cenas.`, to: "/app/roteiro" };

  return (
    <div>
      <Titulo titulo="Painel" sub="Seu estúdio, neste navegador." />
      <Card className="mb-6 flex flex-wrap items-center justify-between gap-4 border-acento/40">
        <div><h2 className="font-medium">{proximo.t}</h2><p className="text-sm text-suave">{proximo.d}</p></div>
        <Link to={proximo.to} className={botao()}>Começar <ArrowRight /></Link>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {numeros.map(([t, n, Icone, to]) => (
          <Link key={t} to={to} className="rounded-2xl border border-linha bg-grafite p-5 hover:border-suave">
            <Icone className="size-5 text-suave" aria-hidden />
            <p className="mt-4 text-3xl font-semibold tracking-tight">{n}</p>
            <p className="text-sm text-suave">{t}</p>
          </Link>
        ))}
      </div>
      {roteiros.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 font-medium">Últimos roteiros</h2>
          <ul className="divide-y divide-linha rounded-2xl border border-linha">
            {roteiros.slice(0, 5).map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <span className="truncate">{r.titulo}</span>
                <span className="shrink-0 text-xs text-suave">{new Date(r.criadoEm).toLocaleDateString("pt-BR")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Link to="/app/roteiro" className={botao({ variante: "contorno", className: "mt-10" })}><PenLine /> Novo roteiro</Link>
    </div>
  );
}
