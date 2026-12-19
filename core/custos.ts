// Regras puras de gasto (compartilhadas entre o app atual, o novo app e o futuro backend).
export type RegistroGasto = {
  id: string; criadoEm: number; modelo: string; modeloNome: string; duracao: number; resolucao?: string;
  custoEstimadoUsd: number | null; custoRealUsd: number | null; status: "sucesso" | "falha"; erro?: string;
};
export type Limites = { diarioUsd: number; mensalUsd: number };


export const LIMITES_PADRAO: Limites = { diarioUsd: 5, mensalUsd: 50 };

/** Falhas não contam como gasto (o Gateway não cobra geração que falhou). */
export const valorGasto = (r: RegistroGasto) => (r.status === "sucesso" ? (r.custoRealUsd ?? r.custoEstimadoUsd ?? 0) : 0);

export function totais(hist: RegistroGasto[], agora = new Date()) {
  const dia = agora.toDateString(), mes = `${agora.getFullYear()}-${agora.getMonth()}`;
  let hoje = 0, noMes = 0;
  for (const r of hist) {
    const d = new Date(r.criadoEm);
    if (`${d.getFullYear()}-${d.getMonth()}` === mes) { noMes += valorGasto(r); if (d.toDateString() === dia) hoje += valorGasto(r); }
  }
  return { hoje, noMes };
}

/** Verifica se um novo gasto cabe nos limites. Retorna o motivo do bloqueio, ou null. */
export function bloqueioPorLimite(valor: number, l: Limites, t: { hoje: number; noMes: number }) {
  if (t.hoje + valor > l.diarioUsd) return `Limite diário de US$ ${l.diarioUsd.toFixed(2)} seria ultrapassado (hoje: US$ ${t.hoje.toFixed(2)}).`;
  if (t.noMes + valor > l.mensalUsd) return `Limite mensal de US$ ${l.mensalUsd.toFixed(2)} seria ultrapassado (mês: US$ ${t.noMes.toFixed(2)}).`;
  return null;
}
