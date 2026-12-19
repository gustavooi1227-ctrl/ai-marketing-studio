import { Link, NavLink, Outlet } from "react-router";
import { Logo } from "./Logo";
import { botao } from "./ui/button";
import { cn } from "@/lib/utils";
import { nuvemAtiva } from "@/lib/nuvem";

const links = [["/estilos", "Estilos"], ["/precos", "Preços"], ["/ajuda", "Ajuda"]] as const;

export function LayoutSite() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-linha/60 bg-fundo/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <Logo />
          <nav className="hidden items-center gap-1 sm:flex" aria-label="Principal">
            {links.map(([to, t]) => (
              <NavLink key={to} to={to} className={({ isActive }) => cn(botao({ variante: "fantasma", tamanho: "p" }), isActive && "text-texto")}>{t}</NavLink>
            ))}
          </nav>
          <div className="flex gap-2">
            {nuvemAtiva && <Link to="/entrar" className={botao({ variante: "contorno", tamanho: "p" })}>Entrar</Link>}
            <Link to="/app" className={botao({ variante: "claro", tamanho: "p" })}>Abrir o app</Link>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2 sm:hidden" aria-label="Principal (celular)">
          {links.map(([to, t]) => <NavLink key={to} to={to} className={botao({ variante: "fantasma", tamanho: "p" })}>{t}</NavLink>)}
        </nav>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t border-linha">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-suave sm:flex-row sm:items-center sm:justify-between">
          <span>AI Marketing Studio</span>
          <nav className="flex flex-wrap gap-4" aria-label="Rodapé">
            <Link to="/ajuda" className="hover:text-texto">Central de ajuda</Link>
            <Link to="/termos" className="hover:text-texto">Termos de uso</Link>
            <Link to="/privacidade" className="hover:text-texto">Privacidade (LGPD)</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
