import { Link } from "react-router";
import { botao } from "@/components/ui/button";
export default function NaoEncontrada() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="font-mono text-acento">404</p>
      <h1 className="mt-2 text-2xl font-semibold">Página não encontrada</h1>
      <Link to="/" className={botao({ variante: "contorno", className: "mt-8" })}>Voltar ao início</Link>
    </div>
  );
}
