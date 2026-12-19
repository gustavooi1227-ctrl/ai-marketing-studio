import { Link } from "react-router";
import { Check } from "lucide-react";
import { PLANOS, formatarBRL } from "@core/planos";
import { botao } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Precos() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-14">
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Planos</h1>
      <p className="mt-2 max-w-2xl text-suave">
        As assinaturas ainda não estão abertas. Até lá, a versão gratuita funciona sem cadastro e sem cartão.
      </p>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {PLANOS.map((p) => (
          <div key={p.id} className={cn("flex flex-col rounded-2xl border bg-grafite p-6", p.destaque ? "border-acento" : "border-linha")}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">{p.nome}</h2>
              {p.destaque && <span className="rounded-full bg-acento px-2.5 py-0.5 text-xs text-fundo">Mais indicado</span>}
            </div>
            <p className="mt-1 text-sm text-suave">{p.resumo}</p>
            <p className="mt-6"><span className="text-4xl font-semibold tracking-tight">{formatarBRL(p.precoMensalCentavos)}</span><span className="text-suave"> /mês</span></p>
            <p className="mt-2 text-xs text-suave">
              {p.creditosMensais === null ? "Créditos de IA por mês: definidos antes da abertura das assinaturas." : `${p.creditosMensais} créditos de IA por mês`}
            </p>
            <ul className="mt-6 flex-1 space-y-3 text-sm">
              {p.recursos.map((r) => <li key={r} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-acento" aria-hidden />{r}</li>)}
            </ul>
            <p className="mt-8 rounded-lg border border-linha px-3 py-2 text-center text-sm text-suave">Assinatura ainda não disponível</p>
          </div>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap items-center gap-4 rounded-2xl border border-linha p-6">
        <div className="flex-1">
          <h2 className="font-medium">Como serão os créditos</h2>
          <p className="mt-1 text-sm text-suave">
            Cada geração com IA mostra o custo em créditos antes de começar e só é feita com a sua confirmação. Falhas devolvem os créditos. Nada é cobrado sem aviso.
          </p>
        </div>
        <Link to="/app" className={botao({ variante: "claro" })}>Usar a versão gratuita</Link>
      </div>
    </div>
  );
}
