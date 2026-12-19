import { gateway } from "@ai-sdk/gateway";
import { obterCatalogo } from "@/lib/catalogo";
import { erroIA } from "@/lib/erroIA";

export async function GET() {
  const catalogo = await obterCatalogo();
  let conta: { saldoUsd?: number; usadoUsd?: number; erro?: string } = {};
  if (process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN) {
    try {
      const c = await gateway.getCredits();
      conta = { saldoUsd: Number(c.balance), usadoUsd: Number(c.totalUsed) };
    } catch (e) {
      conta = { erro: await erroIA(e) };
    }
  } else {
    conta = { erro: "AI_GATEWAY_API_KEY não configurada no servidor." };
  }
  return Response.json({
    ...catalogo,
    conta,
    limitePorGeracaoUsd: Number(process.env.LIMITE_USD_POR_GERACAO ?? 5),
  });
}
