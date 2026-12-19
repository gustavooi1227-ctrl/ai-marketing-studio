import { NavLink, Outlet } from "react-router";
import { BookOpen, LayoutGrid, Package, PenLine, Sparkles, Users } from "lucide-react";
import { Logo } from "./Logo";
import { cn } from "@/lib/utils";
import { ESTILOS } from "@core/estilos";

const menu = [
  ["/app", "Painel", LayoutGrid],
  ["/app/estilos", `Estilos (${ESTILOS.length})`, Sparkles],
  ["/app/produtos", "Produtos", Package],
  ["/app/personagens", "Personagens", Users],
  ["/app/roteiro", "Criar roteiro", PenLine],
  ["/app/biblioteca", "Biblioteca", BookOpen],
] as const;

const item = ({ isActive }: { isActive: boolean }) =>
  cn("flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors [&_svg]:size-4",
    isActive ? "bg-grafite-2 text-texto" : "text-suave hover:bg-grafite hover:text-texto");

export function LayoutApp() {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[240px_1fr]">
      <aside className="border-b border-linha p-4 md:sticky md:top-0 md:h-dvh md:border-r md:border-b-0">
        <Logo />
        <nav className="mt-4 flex gap-1 overflow-x-auto md:mt-8 md:flex-col" aria-label="Aplicativo">
          {menu.map(([to, t, Icone]) => (
            <NavLink key={to} to={to} end={to === "/app"} className={item}><Icone aria-hidden />{t}</NavLink>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        <div className="border-b border-linha bg-grafite px-5 py-2 text-xs text-suave">
          Modo local: seus dados ficam só neste navegador. Contas e sincronização chegam com o login.
        </div>
        <main className="mx-auto max-w-6xl p-5 md:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
