import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import { LogOut, ReceiptText } from "lucide-react";
import { POLITICA_REEMBOLSO, PRAZO_REEMBOLSO_DIAS, STATUS_REEMBOLSO } from "@core/reembolso";
import { PedidoReembolso } from "@/components/conta/PedidoReembolso";
import { AnaliseReembolsos } from "@/components/conta/AnaliseReembolsos";
import { Titulo } from "@/components/Titulo";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { api, supabase, useSessao } from "@/lib/nuvem";
import { useConfirmar } from "@/components/Confirmar";

type Eu = { perfil: { nome: string; papel: string; plano_id: string | null }; saldo: number };
type Tarefa = { id: string; tipo: string; status: string; custo_estimado_creditos: number; erro: string | null; criado_em: string; atualizado_em?: string };
type Reembolso = { id: string; tarefa_id: string; motivo: string; status: string; resposta: string | null };
const STATUS: Record<string, string> = { aguardando_confirmacao: "Aguardando confirmação", na_fila: "Na fila", processando: "Processando", concluida: "Concluída", falhou: "Falhou (créditos devolvidos)", cancelada: "Cancelada" };

export default function Conta() {
  const sessao = useSessao();
  const confirmar = useConfirmar();
  const [eu, setEu] = useState<Eu | null>(null);
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [reembolsos, setReembolsos] = useState<Reembolso[]>([]);
  const [pedindo, setPedindo] = useState("");
  const [erro, setErro] = useState("");
  const carregar = () => Promise.all([
    api<Eu>("/v1/eu").then(setEu),
    api<{ tarefas: Tarefa[] }>("/v1/tarefas").then((d) => setTarefas(d.tarefas)),
    api<{ reembolsos: Reembolso[] }>("/v1/reembolsos").then((d) => setReembolsos(d.reembolsos)),
  ]).catch((e) => setErro(e.message));
  const noPrazo = (t: Tarefa) => Date.now() - new Date(t.atualizado_em ?? t.criado_em).getTime() < PRAZO_REEMBOLSO_DIAS * 86_400_000;
  useEffect(() => { if (sessao) carregar(); }, [sessao]); // eslint-disable-line react-hooks/exhaustive-deps
  if (sessao === undefined) return <p className="text-sm text-suave">Carregando…</p>;
  if (!sessao) return <Navigate to="/entrar" replace />;

  return (
    <div>
      <Titulo titulo="Minha conta" sub={sessao.user.email}>
        <Button variante="contorno" onClick={async () => { await (await supabase()).auth.signOut(); }}><LogOut /> Sair</Button>
      </Titulo>
      {erro && <p role="alert" className="mb-4 text-sm text-red-400">{erro}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card><p className="text-sm text-suave">Créditos</p><p className="mt-2 text-3xl font-semibold">{eu?.saldo ?? "—"}</p></Card>
        <Card><p className="text-sm text-suave">Plano</p><p className="mt-2 text-3xl font-semibold">{eu?.perfil.plano_id ?? "Gratuito"}</p></Card>
      </div>
      <h2 className="mt-10 mb-3 font-medium">Tarefas</h2>
      {!tarefas.length ? <p className="text-sm text-suave">Nenhuma tarefa ainda.</p> : (
        <ul className="divide-y divide-linha rounded-2xl border border-linha">
          {tarefas.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
              <span>{t.tipo} · {t.custo_estimado_creditos} crédito(s)</span>
              <span className="text-suave">{STATUS[t.status] ?? t.status}</span>
              {(() => {
                const r = reembolsos.find((x) => x.tarefa_id === t.id);
                if (r) return (
                  <p className="w-full text-xs"><span className={r.status === "aprovado" ? "text-acento" : r.status === "recusado" ? "text-red-400" : "text-amber-300"}>Reembolso: {STATUS_REEMBOLSO[r.status] ?? r.status}</span>
                    <span className="text-suave"> · “{r.motivo}”{r.resposta ? ` · Resposta: ${r.resposta}` : ""}</span></p>
                );
                if (t.status !== "concluida" || t.custo_estimado_creditos <= 0 || !noPrazo(t)) return null;
                return pedindo === t.id ? (
                  <PedidoReembolso aoCancelar={() => setPedindo("")} enviar={async (motivo) => { await api(`/v1/tarefas/${t.id}/reembolso`, { motivo }); setPedindo(""); await carregar(); }} />
                ) : <Button tamanho="p" variante="fantasma" onClick={() => setPedindo(t.id)}><ReceiptText /> Saiu com erro? Pedir reembolso</Button>;
              })()}
              {["aguardando_confirmacao", "na_fila"].includes(t.status) && (
                <Button tamanho="p" variante="perigo" onClick={async () => {
                  if (!(await confirmar({ titulo: "Cancelar tarefa?", texto: "Se ela já foi cobrada, os créditos voltam para o seu saldo.", acao: "Cancelar tarefa", perigo: true }))) return;
                  await api(`/v1/tarefas/${t.id}/cancelar`, {}).catch((e) => setErro(e.message)); carregar();
                }}>Cancelar</Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <details className="mt-6 rounded-2xl border border-linha p-5 text-sm">
        <summary className="cursor-pointer font-medium">Como funciona o reembolso</summary>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-suave">{POLITICA_REEMBOLSO.map((x) => <li key={x}>{x}</li>)}</ul>
      </details>
      {eu?.perfil.papel === "admin" && <AnaliseReembolsos />}
    </div>
  );
}
