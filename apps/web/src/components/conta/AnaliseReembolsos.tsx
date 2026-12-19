// Fila de análise de reembolsos (só aparece para administradores; a API confere o papel de novo).
import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { api } from "@/lib/nuvem";
import { Button } from "@/components/ui/button";

type Pedido = { id: string; user_id: string; tarefa_id: string; motivo: string; creditos: number; criado_em: string };

export function AnaliseReembolsos() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [erro, setErro] = useState("");
  const carregar = () => api<{ reembolsos: Pedido[] }>("/v1/admin/reembolsos").then((d) => setPedidos(d.reembolsos)).catch((e) => setErro(e.message));
  useEffect(() => { carregar(); }, []);
  const decidir = async (id: string, aprovar: boolean) => {
    setErro("");
    await api(`/v1/admin/reembolsos/${id}/decidir`, { aprovar, resposta: respostas[id] ?? "" }).then(carregar).catch((e) => setErro(e.message));
  };
  return (
    <section className="mt-10">
      <h2 className="mb-3 font-medium">Reembolsos para analisar <span className="text-suave">({pedidos.length})</span></h2>
      {erro && <p role="alert" className="mb-3 text-sm text-red-400">{erro}</p>}
      {!pedidos.length ? <p className="text-sm text-suave">Nenhum pedido em análise.</p> : (
        <ul className="space-y-3">
          {pedidos.map((p) => (
            <li key={p.id} className="rounded-2xl border border-linha p-4 text-sm">
              <p className="text-xs text-suave">Tarefa {p.tarefa_id.slice(0, 8)} · {p.creditos} crédito(s) · {new Date(p.criado_em).toLocaleString("pt-BR")}</p>
              <p className="mt-2">“{p.motivo}”</p>
              <input value={respostas[p.id] ?? ""} onChange={(e) => setRespostas((r) => ({ ...r, [p.id]: e.target.value }))} maxLength={300}
                placeholder="Resposta ao cliente (obrigatória para recusar)" aria-label="Resposta ao cliente"
                className="mt-3 h-9 w-full rounded-lg border border-linha bg-grafite px-3 text-sm outline-none focus:border-acento/60" />
              <div className="mt-3 flex gap-2">
                <Button tamanho="p" onClick={() => decidir(p.id, true)}><Check /> Aprovar e devolver</Button>
                <Button tamanho="p" variante="contorno" onClick={() => decidir(p.id, false)}><X /> Recusar</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
