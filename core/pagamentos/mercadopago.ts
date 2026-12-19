// Validação da assinatura dos webhooks do Mercado Pago (cabeçalho x-signature).
// Formato do cabeçalho: "ts=<segundos>,v1=<hmac sha256 em hex>".
// Texto assinado: "id:<data.id>;request-id:<x-request-id>;ts:<ts>;" (partes ausentes são omitidas).
// Usa só Web Crypto: roda igual no Cloudflare Workers, no navegador e no Node.
// PENDENTE: confirmar contra um webhook real do sandbox quando houver a credencial de teste.

export type ResultadoAssinatura = { valida: true } | { valida: false; motivo: string };

export function lerCabecalhoAssinatura(v: string | null) {
  if (!v) return null;
  const partes = Object.fromEntries(v.split(",").map((p) => p.trim().split("=", 2) as [string, string]));
  return partes.ts && partes.v1 ? { ts: partes.ts, v1: partes.v1.toLowerCase() } : null;
}

export function textoAssinado(dataId: string | null, requestId: string | null, ts: string) {
  // IDs alfanuméricos chegam na URL e devem ser usados em minúsculas.
  const id = dataId && /[a-z]/i.test(dataId) ? dataId.toLowerCase() : dataId;
  return `${id ? `id:${id};` : ""}${requestId ? `request-id:${requestId};` : ""}ts:${ts};`;
}

async function hmacHex(segredo: string, texto: string) {
  const enc = new TextEncoder();
  const chave = await crypto.subtle.importKey("raw", enc.encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", chave, enc.encode(texto)));
  return [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function iguaisTempoConstante(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Verifica a assinatura e recusa avisos velhos (repetição), com tolerância padrão de 5 minutos. */
export async function verificarWebhookMP(p: {
  segredo: string; xSignature: string | null; xRequestId: string | null; dataId: string | null;
  agoraMs?: number; toleranciaSeg?: number;
}): Promise<ResultadoAssinatura> {
  if (!p.segredo) return { valida: false, motivo: "segredo do webhook não configurado" };
  const cab = lerCabecalhoAssinatura(p.xSignature);
  if (!cab) return { valida: false, motivo: "cabeçalho x-signature ausente ou malformado" };
  const ts = Number(cab.ts);
  if (!Number.isFinite(ts)) return { valida: false, motivo: "ts inválido" };
  const tsSeg = ts > 1e12 ? ts / 1000 : ts; // aceita segundos ou milissegundos
  const agora = (p.agoraMs ?? Date.now()) / 1000;
  if (Math.abs(agora - tsSeg) > (p.toleranciaSeg ?? 300)) return { valida: false, motivo: "aviso fora da janela de tempo" };
  const esperado = await hmacHex(p.segredo, textoAssinado(p.dataId, p.xRequestId, cab.ts));
  return iguaisTempoConstante(esperado, cab.v1) ? { valida: true } : { valida: false, motivo: "assinatura não confere" };
}
