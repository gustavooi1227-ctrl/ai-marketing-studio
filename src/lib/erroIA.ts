// Converte erros do AI Gateway em mensagens claras em português.
// O SDK às vezes perde o texto do erro ("Gateway request failed"); nesse caso
// fazemos uma chamada mínima ao Gateway para descobrir o motivo real.
function traduzir(msg: string) {
  if (/free tier/i.test(msg)) return "Sua conta do AI Gateway está no plano grátis, que não libera os modelos de roteiro e vídeo. Compre créditos do AI Gateway no painel da Vercel (AI Gateway → Top up).";
  if (/credit card/i.test(msg)) return "Adicione um cartão de crédito no AI Gateway do painel da Vercel.";
  if (/insufficient|balance|top.?up/i.test(msg)) return "Saldo do AI Gateway insuficiente. Recarregue créditos no painel da Vercel.";
  if (/unauthori|invalid api key|authentication/i.test(msg)) return "Chave do AI Gateway inválida. Confira a AI_GATEWAY_API_KEY.";
  return msg;
}

export async function erroIA(err: unknown): Promise<string> {
  const msg = (err as Error)?.message || String(err);
  if (!/Gateway request failed|Invalid error response/i.test(msg) || !process.env.AI_GATEWAY_API_KEY) return traduzir(msg);
  try {
    const r = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.AI_GATEWAY_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "anthropic/claude-haiku-4.5", messages: [{ role: "user", content: "ok" }], max_tokens: 1 }),
    });
    const d = await r.json();
    if (d?.error?.message) return traduzir(d.error.message);
  } catch {}
  return "O AI Gateway recusou o pedido. Verifique saldo e permissões no painel da Vercel.";
}
