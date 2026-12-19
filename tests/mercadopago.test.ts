import { describe, it, expect } from "vitest";
import { createHmac } from "node:crypto";
import { verificarWebhookMP, textoAssinado, lerCabecalhoAssinatura } from "../core/pagamentos/mercadopago";

const segredo = "segredo-de-teste";
const ts = "1766100000";
const agoraMs = 1766100000 * 1000 + 10_000;
const assinar = (texto: string) => createHmac("sha256", segredo).update(texto).digest("hex");

describe("webhook Mercado Pago", () => {
  it("monta o texto assinado no formato documentado", () => {
    expect(textoAssinado("123456", "req-1", ts)).toBe(`id:123456;request-id:req-1;ts:${ts};`);
    expect(textoAssinado("ABC9", null, ts)).toBe(`id:abc9;ts:${ts};`);
    expect(lerCabecalhoAssinatura("ts=1, v1=ABC")).toEqual({ ts: "1", v1: "abc" });
    expect(lerCabecalhoAssinatura("v1=abc")).toBeNull();
  });

  it("aceita assinatura correta (comparada com HMAC do Node)", async () => {
    const v1 = assinar(textoAssinado("123456", "req-1", ts));
    expect(await verificarWebhookMP({ segredo, xSignature: `ts=${ts},v1=${v1}`, xRequestId: "req-1", dataId: "123456", agoraMs })).toEqual({ valida: true });
  });

  it("recusa assinatura adulterada, segredo errado, aviso velho e cabeçalho ausente", async () => {
    const v1 = assinar(textoAssinado("123456", "req-1", ts));
    const base = { segredo, xSignature: `ts=${ts},v1=${v1}`, xRequestId: "req-1", dataId: "123456", agoraMs };
    expect((await verificarWebhookMP({ ...base, dataId: "999" })).valida).toBe(false);
    expect((await verificarWebhookMP({ ...base, segredo: "outro" })).valida).toBe(false);
    expect(await verificarWebhookMP({ ...base, agoraMs: agoraMs + 3600_000 })).toEqual({ valida: false, motivo: "aviso fora da janela de tempo" });
    expect((await verificarWebhookMP({ ...base, xSignature: null })).valida).toBe(false);
    expect((await verificarWebhookMP({ ...base, segredo: "" })).valida).toBe(false);
  });
});
