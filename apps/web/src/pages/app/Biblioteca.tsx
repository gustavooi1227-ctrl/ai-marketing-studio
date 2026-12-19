import { Link } from "react-router";
import { ESTILOS } from "@core/estilos";
import { roteiroComoTexto } from "@core/roteiro";
import { Titulo } from "@/components/Titulo";
import { useConfirmar } from "@/components/Confirmar";
import { Copiar } from "@/components/Copiar";
import { Button, botao } from "@/components/ui/button";
import { useLista, type Roteiro } from "@/lib/store";

export default function Biblioteca() {
  const confirmar = useConfirmar();
  const { itens, remover } = useLista<Roteiro>("roteiros");
  return (
    <div>
      <Titulo titulo="Biblioteca" sub={`${itens.length} roteiro${itens.length === 1 ? "" : "s"} salvo${itens.length === 1 ? "" : "s"}`} />
      {!itens.length ? (
        <div className="rounded-2xl border border-dashed border-linha p-10 text-center">
          <p className="text-sm text-suave">Nenhum roteiro salvo ainda.</p>
          <Link to="/app/roteiro" className={botao({ className: "mt-4" })}>Criar roteiro</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {itens.map((r) => (
            <details key={r.id} className="rounded-2xl border border-linha bg-grafite p-5">
              <summary className="cursor-pointer">
                <span className="font-medium">{r.titulo}</span>
                <span className="ml-2 text-xs text-suave">{ESTILOS.find((e) => e.id === r.estiloId)?.nome} · {r.duracao}s · {new Date(r.criadoEm).toLocaleDateString("pt-BR")}</span>
              </summary>
              <div className="mt-4 space-y-2 text-sm">
                <p><b>Gancho:</b> {r.gancho}</p>
                {r.cenas.map((c, i) => <p key={i} className="text-suave"><b className="text-texto">[{c.tempo}]</b> {c.visual} — “{c.fala}”</p>)}
                <p><b>CTA:</b> {r.cta}</p>
                <div className="flex gap-2 pt-2">
                  <Copiar texto={roteiroComoTexto(r)} rotulo="Copiar roteiro" />
                  <Button tamanho="p" variante="perigo" onClick={async () => (await confirmar({ titulo: `Excluir “${r.titulo}”?`, texto: "Esta ação não pode ser desfeita.", acao: "Excluir", perigo: true })) && remover(r.id)}>Excluir</Button>
                </div>
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
