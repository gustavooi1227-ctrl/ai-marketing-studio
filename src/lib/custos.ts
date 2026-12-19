"use client";
// Controle de gastos no navegador (fase 2). Na fase 2b isto migra para o banco, por usuário.
export type RegistroGasto = {
  id: string; criadoEm: number; modelo: string; modeloNome: string; duracao: number; resolucao?: string;
  custoEstimadoUsd: number | null; custoRealUsd: number | null; status: "sucesso" | "falha"; erro?: string;
};
export type Limites = { diarioUsd: number; mensalUsd: number };

const K_LIM = "limites", K_HIST = "gastos";
export const LIMITES_PADRAO: Limites = { diarioUsd: 5, mensalUsd: 50 };

export function lerLimites(): Limites {
  try { return { ...LIMITES_PADRAO, ...JSON.parse(localStorage.getItem(K_LIM) || "{}") }; } catch { return LIMITES_PADRAO; }
}
export function salvarLimites(l: Limites) { localStorage.setItem(K_LIM, JSON.stringify(l)); window.dispatchEvent(new Event("studio-store")); }
export function lerHistorico(): RegistroGasto[] {
  try { return JSON.parse(localStorage.getItem(K_HIST) || "[]"); } catch { return []; }
}
export function registrarGasto(r: RegistroGasto) {
  localStorage.setItem(K_HIST, JSON.stringify([r, ...lerHistorico()].slice(0, 500)));
  window.dispatchEvent(new Event("studio-store"));
}
/** Falhas não contam como gasto (o Gateway não cobra geração que falhou). */
export const valorGasto = (r: RegistroGasto) => (r.status === "sucesso" ? (r.custoRealUsd ?? r.custoEstimadoUsd ?? 0) : 0);

export function totais(hist = lerHistorico(), agora = new Date()) {
  const dia = agora.toDateString(), mes = `${agora.getFullYear()}-${agora.getMonth()}`;
  let hoje = 0, noMes = 0;
  for (const r of hist) {
    const d = new Date(r.criadoEm);
    if (`${d.getFullYear()}-${d.getMonth()}` === mes) { noMes += valorGasto(r); if (d.toDateString() === dia) hoje += valorGasto(r); }
  }
  return { hoje, noMes };
}

/** Verifica se um novo gasto cabe nos limites. Retorna o motivo do bloqueio, ou null. */
export function bloqueioPorLimite(valor: number, l = lerLimites(), t = totais()) {
  if (t.hoje + valor > l.diarioUsd) return `Limite diário de US$ ${l.diarioUsd.toFixed(2)} seria ultrapassado (hoje: US$ ${t.hoje.toFixed(2)}).`;
  if (t.noMes + valor > l.mensalUsd) return `Limite mensal de US$ ${l.mensalUsd.toFixed(2)} seria ultrapassado (mês: US$ ${t.noMes.toFixed(2)}).`;
  return null;
}
