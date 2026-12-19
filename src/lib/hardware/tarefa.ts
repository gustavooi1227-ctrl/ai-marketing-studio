import "server-only";
// Garante que apenas UM modelo pesado rode por vez (instalação ou execução), com cancelamento.
type Tarefa = { id: string; descricao: string; inicio: number; controle: AbortController };
let atual: Tarefa | null = null;

export function tarefaAtual() {
  return atual ? { id: atual.id, descricao: atual.descricao, desde: atual.inicio } : null;
}
export function iniciarTarefa(descricao: string): Tarefa | null {
  if (atual) return null;
  atual = { id: Math.random().toString(36).slice(2), descricao, inicio: Date.now(), controle: new AbortController() };
  return atual;
}
export function finalizarTarefa(id: string) { if (atual?.id === id) atual = null; }
export function cancelarTarefa() {
  if (!atual) return false;
  atual.controle.abort(); atual = null; return true;
}
