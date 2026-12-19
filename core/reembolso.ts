// Regras do reembolso de tarefas que saíram erradas (as mesmas no site, na API e no banco).
export const MOTIVO_MIN = 10;
export const MOTIVO_MAX = 100;
export const PRAZO_REEMBOLSO_DIAS = 7;

/** Normaliza o texto do motivo (espaços) e diz o que falta, ou null se estiver ok. */
export function normalizarMotivo(texto: string) {
  return texto.trim().replace(/\s+/g, " ");
}
export function problemaNoMotivo(texto: string): string | null {
  const n = [...normalizarMotivo(texto)].length;
  if (n < MOTIVO_MIN) return `Descreva o erro com pelo menos ${MOTIVO_MIN} caracteres.`;
  if (n > MOTIVO_MAX) return `Descreva o erro em até ${MOTIVO_MAX} caracteres.`;
  return null;
}

export const STATUS_REEMBOLSO: Record<string, string> = {
  em_analise: "Em análise",
  aprovado: "Aprovado: créditos devolvidos",
  recusado: "Recusado",
};

export const POLITICA_REEMBOLSO = [
  `Se um vídeo, imagem ou narração pago com créditos sair com erro, peça o reembolso em até ${PRAZO_REEMBOLSO_DIAS} dias depois de pronto.`,
  `Descreva onde está o erro em até ${MOTIVO_MAX} caracteres (ex.: "Cena 3: o preço aparece cortado").`,
  "Nossa equipe analisa o pedido. Se o erro for confirmado, devolvemos os créditos daquela tarefa na sua carteira.",
  "Se o pedido for recusado, você recebe a explicação. Cada tarefa pode ter um pedido.",
  "Tarefas que falham durante a geração têm os créditos devolvidos automaticamente, sem precisar pedir.",
];
