import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import { LogOut } from "lucide-react";
import { Titulo } from "@/components/Titulo";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { api, supabase, useSessao } from "@/lib/nuvem";
import { useConfirmar } from "@/components/Confirmar";

type Eu = { perfil: { nome: string; papel: string; plano_id: string | null }; saldo: number };
type Tarefa = { id: string; tipo: string; status: string; custo_estimado_creditos: number; erro: string | null; criado_em: string };
const STATUS: Record<string, string> = { aguardando_confirmacao: "Aguardando confirmação", na_fila: "Na fila", processando: "Processando", concluida: "Concluída", falhou: "Falhou (créditos devolvidos)", cancelada: "Cancelada" };

export default function Conta() {
  const sessao = useSessao();
  const confirmar = useConfirmar();
  const [eu, setEu] = useState<Eu | null>(null);
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [erro, setErro] = useState("");
  const carregar = () => Promise.all([api<Eu>("/v1/eu").then(setEu), api<{ tarefas: Tarefa[] }>("/v1/tarefas").then((d) => setTarefas(d.tarefas))]).catch((e) => setErro(e.message));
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
    </div>
  );
}
