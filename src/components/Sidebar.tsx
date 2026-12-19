"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const itens = [
  { href: "/", label: "Início", icone: "🏠" },
  { href: "/estilos", label: "Estilos (260)", icone: "🎞️" },
  { href: "/personagens", label: "Meus Personagens", icone: "🧑‍🎤" },
  { href: "/produtos", label: "Meus Produtos", icone: "📦" },
  { href: "/roteiro", label: "Criar Roteiro", icone: "📝" },
  { href: "/video", label: "Criar Vídeo com IA", icone: "🎥" },
  { href: "/modelos", label: "Modelos de IA", icone: "🧠" },
  { href: "/hardware", label: "Meu Hardware", icone: "🖥️" },
  { href: "/custos", label: "Créditos e Custos", icone: "💰" },
  { href: "/biblioteca", label: "Biblioteca", icone: "📚" },
];

export default function Sidebar() {
  const path = usePathname();
  return (
    <aside className="sticky top-0 z-10 flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 bg-black/60 p-3 backdrop-blur md:h-screen md:w-60 md:flex-col md:border-b-0 md:border-r">
      <div className="hidden px-3 pb-6 pt-2 md:block">
        <div className="text-lg font-bold">🎬 AI Marketing <span className="text-fuchsia-400">Studio</span></div>
        <div className="text-xs text-white/40">Roteiros e vídeos de marketing com IA</div>
      </div>
      {itens.map((i) => {
        const ativo = i.href === "/" ? path === "/" : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href}
            className={`flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2 text-sm transition ${ativo ? "bg-fuchsia-600/20 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"}`}>
            <span>{i.icone}</span>{i.label}
          </Link>
        );
      })}
    </aside>
  );
}
