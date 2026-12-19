import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createHmac } from "node:crypto";
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from "jose";
import app from "../src/index";
import { usarChavesDeTeste } from "../src/auth";
import type { Env } from "../src/env";
import { criarBanco } from "../../../tests/supabase-local";
import { postgrestLocal } from "./postgrest-local";

const URL_SB = "https://projeto-teste.supabase.co";
const A = "00000000-0000-0000-0000-0000000000a1";
const B = "00000000-0000-0000-0000-0000000000b2";
const env: Env = {
  SUPABASE_URL: URL_SB, SUPABASE_ANON_KEY: "anon-teste", SUPABASE_SERVICE_ROLE_KEY: "service-teste",
  AGENTE_TOKEN: "agente-teste-123", MP_ACCESS_TOKEN: "TEST-token", MP_WEBHOOK_SECRET: "segredo-webhook",
  MP_AMBIENTE: "sandbox", ORIGENS_PERMITIDAS: "https://site.teste",
};
let banco: Awaited<ReturnType<typeof criarBanco>>;
let tokA = "", tokB = "", tokFalso = "";
const fetchOriginal = globalThis.fetch;
const pagamentosMP = new Map<string, unknown>();

const req = (caminho: string, o: { metodo?: string; token?: string; corpo?: unknown; headers?: Record<string, string>; e?: Env } = {}) =>
  app.request(caminho, {
    method: o.metodo ?? (o.corpo === undefined ? "GET" : "POST"),
    headers: { "Content-Type": "application/json", ...(o.token ? { Authorization: `Bearer ${o.token}` } : {}), ...o.headers },
    body: o.corpo === undefined ? undefined : JSON.stringify(o.corpo),
  }, o.e ?? env);

beforeAll(async () => {
  banco = await criarBanco();
  await banco.db.query(`insert into auth.users (id) values ($1), ($2)`, [A, B]);
  const { publicKey, privateKey } = await generateKeyPair("ES256");
  usarChavesDeTeste(createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), alg: "ES256", kid: "k1" }] }));
  const assinar = (sub: string, chave = privateKey) => new SignJWT({ role: "authenticated" }).setProtectedHeader({ alg: "ES256", kid: "k1" })
    .setSubject(sub).setIssuer(`${URL_SB}/auth/v1`).setAudience("authenticated").setExpirationTime("1h").sign(chave);
  tokA = await assinar(A); tokB = await assinar(B);
  tokFalso = await assinar(A, (await generateKeyPair("ES256")).privateKey);
  const pg = postgrestLocal(banco.como, { anon: env.SUPABASE_ANON_KEY!, service: env.SUPABASE_SERVICE_ROLE_KEY! });
  globalThis.fetch = (async (entrada: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(entrada));
    if (url.origin === URL_SB && url.pathname.startsWith("/rest/")) return pg(url, init);
    if (url.origin === URL_SB && url.pathname.startsWith("/storage/v1/object/upload/sign/")) {
      return new Response(JSON.stringify({ url: `${url.pathname.replace("/storage/v1", "")}?token=tok` }), { status: 200 });
    }
    if (url.host === "api.mercadopago.com" && url.pathname.startsWith("/v1/payments/")) {
      const p = pagamentosMP.get(url.pathname.split("/").pop()!);
      return new Response(JSON.stringify(p ?? {}), { status: p ? 200 : 404 });
    }
    throw new Error(`fetch inesperado: ${url}`);
  }) as typeof fetch;
}, 60_000);
afterAll(() => { globalThis.fetch = fetchOriginal; usarChavesDeTeste(null); });

describe("API sem configuração", () => {
  it("informa o que falta e não finge login", async () => {
    expect(await (await req("/saude", { e: {} })).json()).toEqual({ ok: true, banco: false, pagamentos: false, agenteLocal: false });
    expect((await req("/v1/eu", { token: tokA, e: {} })).status).toBe(503);
    expect((await req("/agente/proxima", { corpo: {}, e: {} })).status).toBe(401);
  });
});

describe("API com o banco real (PGlite + RLS)", () => {
  it("exige token válido do Supabase", async () => {
    expect((await req("/v1/eu")).status).toBe(401);
    expect((await req("/v1/eu", { token: tokFalso })).status).toBe(401);
    const r = await req("/v1/eu", { token: tokA });
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ id: A, perfil: { papel: "cliente" }, saldo: 0 });
  });

  it("CORS só para origens permitidas", async () => {
    const ok = await req("/saude", { headers: { Origin: "https://site.teste" } });
    expect(ok.headers.get("access-control-allow-origin")).toBe("https://site.teste");
    const nao = await req("/saude", { headers: { Origin: "https://malicioso.teste" } });
    expect(nao.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("recusa tipos fora da lista, vídeo pago desligado e entrada gigante", async () => {
    expect((await req("/v1/tarefas", { token: tokA, corpo: { tipo: "rm -rf /" } })).status).toBe(400);
    expect((await req("/v1/tarefas", { token: tokA, corpo: { tipo: "video_ia" } })).status).toBe(403);
    expect((await req("/v1/tarefas", { token: tokA, corpo: { tipo: "roteiro_ia", entrada: { x: "a".repeat(30_000) } } })).status).toBe(400);
  });

  it("sem créditos a confirmação é recusada com 402 e nada fica na fila", async () => {
    const t = await (await req("/v1/tarefas", { token: tokB, corpo: { tipo: "roteiro_ia" } })).json() as { id: string; custo: number };
    const r = await req(`/v1/tarefas/${t.id}/confirmar`, { token: tokB, corpo: { confirmado: true, custoAceito: t.custo } });
    expect(r.status).toBe(402);
    expect(await (await req("/agente/proxima", { token: env.AGENTE_TOKEN, corpo: { tipos: ["render_ffmpeg", "imagem_ia"] } })).json()).toEqual({ tarefa: null });
  });

  it("fluxo completo: pedir, ver custo, confirmar, agente executa, conclui", async () => {
    await banco.como("service_role", null, `select * from lancar_creditos($1, 'credito', 10, 'teste', 'a-credito')`, [A]);
    const criada = await req("/v1/tarefas", { token: tokA, corpo: { tipo: "render_ffmpeg", entrada: { roteiroId: "r1" } } });
    expect(criada.status).toBe(201);
    const t = await criada.json() as { id: string; custo: number };
    expect(t.custo).toBe(1);
    expect((await req(`/v1/tarefas/${t.id}/confirmar`, { token: tokA, corpo: { custoAceito: t.custo } })).status).toBe(400); // sem "confirmado"
    expect((await req(`/v1/tarefas/${t.id}/confirmar`, { token: tokA, corpo: { confirmado: true, custoAceito: 0 } })).status).toBe(409);
    expect((await req(`/v1/tarefas/${t.id}/confirmar`, { token: tokB, corpo: { confirmado: true, custoAceito: 1 } })).status).toBe(404);
    expect(await (await req(`/v1/tarefas/${t.id}/confirmar`, { token: tokA, corpo: { confirmado: true, custoAceito: 1 } })).json()).toEqual({ status: "na_fila", saldo: 9 });

    expect((await req("/agente/proxima", { token: "errado", corpo: { tipos: ["render_ffmpeg"] } })).status).toBe(401);
    expect((await req("/agente/proxima", { token: env.AGENTE_TOKEN, corpo: { tipos: ["video_ia"] } })).status).toBe(400);
    const { tarefa } = await (await req("/agente/proxima", { token: env.AGENTE_TOKEN, corpo: { tipos: ["render_ffmpeg"] } })).json() as { tarefa: { id: string; entrada: unknown } };
    expect(tarefa).toMatchObject({ id: t.id, entrada: { roteiroId: "r1" } });
    expect((await req(`/v1/tarefas/${t.id}/cancelar`, { token: tokA, corpo: {} })).status).toBe(409); // já começou
    expect((await req(`/agente/tarefas/${t.id}/upload`, { token: env.AGENTE_TOKEN, corpo: { extensao: "exe" } })).status).toBe(400);
    const up = await (await req(`/agente/tarefas/${t.id}/upload`, { token: env.AGENTE_TOKEN, corpo: { extensao: "mp4" } })).json() as { caminho: string; url: string };
    expect(up.caminho).toBe(`${A}/resultados/${t.id}.mp4`); // pasta do dono da tarefa, definida pelo servidor
    expect(up.url).toBe(`${URL_SB}/storage/v1/object/upload/sign/midia/${up.caminho}?token=tok`);
    expect((await req(`/agente/tarefas/${t.id}/concluir`, { token: env.AGENTE_TOKEN, corpo: { ok: true, resultado: { arquivo: `${A}/videos/v.mp4` } } })).status).toBe(200);

    const lista = await (await req("/v1/tarefas", { token: tokA })).json() as { tarefas: { id: string; status: string }[] };
    expect(lista.tarefas.find((x) => x.id === t.id)?.status).toBe("concluida");
    expect((await (await req("/v1/tarefas", { token: tokB })).json() as { tarefas: { id: string }[] }).tarefas.some((x) => x.id === t.id)).toBe(false);
    expect((await (await req("/v1/eu", { token: tokA })).json() as { saldo: number }).saldo).toBe(9);
  });

  it("falha do agente devolve os créditos", async () => {
    const t = await (await req("/v1/tarefas", { token: tokA, corpo: { tipo: "narracao" } })).json() as { id: string; custo: number };
    await req(`/v1/tarefas/${t.id}/confirmar`, { token: tokA, corpo: { confirmado: true, custoAceito: t.custo } });
    await req("/agente/proxima", { token: env.AGENTE_TOKEN, corpo: { tipos: ["narracao"] } });
    await req(`/agente/tarefas/${t.id}/concluir`, { token: env.AGENTE_TOKEN, corpo: { ok: false, erro: "Piper não instalado" } });
    expect((await (await req("/v1/eu", { token: tokA })).json() as { saldo: number }).saldo).toBe(9);
  });

  it("reembolso: cliente aponta o erro (até 100 letras), admin analisa e aprova", async () => {
    const t = await (await req("/v1/tarefas", { token: tokA, corpo: { tipo: "render_ffmpeg" } })).json() as { id: string; custo: number };
    await req(`/v1/tarefas/${t.id}/confirmar`, { token: tokA, corpo: { confirmado: true, custoAceito: t.custo } });
    // ainda não concluída
    expect((await req(`/v1/tarefas/${t.id}/reembolso`, { token: tokA, corpo: { motivo: "Cena 2 saiu sem legenda" } })).status).toBe(409);
    await req("/agente/proxima", { token: env.AGENTE_TOKEN, corpo: { tipos: ["render_ffmpeg"] } });
    await req(`/agente/tarefas/${t.id}/concluir`, { token: env.AGENTE_TOKEN, corpo: { ok: true, resultado: {} } });
    const saldoAntes = (await (await req("/v1/eu", { token: tokA })).json() as { saldo: number }).saldo;
    expect((await req(`/v1/tarefas/${t.id}/reembolso`, { token: tokA, corpo: { motivo: "curto" } })).status).toBe(400);
    expect((await req(`/v1/tarefas/${t.id}/reembolso`, { token: tokA, corpo: { motivo: "a".repeat(101) } })).status).toBe(400);
    expect((await req(`/v1/tarefas/${t.id}/reembolso`, { token: tokB, corpo: { motivo: "Cena 2 saiu sem legenda" } })).status).toBe(404);
    const p = await req(`/v1/tarefas/${t.id}/reembolso`, { token: tokA, corpo: { motivo: "  Cena 2 saiu   sem legenda  " } });
    expect(p.status).toBe(201);
    const { id } = await p.json() as { id: string };
    expect((await req(`/v1/tarefas/${t.id}/reembolso`, { token: tokA, corpo: { motivo: "Cena 2 saiu sem legenda" } })).status).toBe(409);
    expect(await (await req("/v1/reembolsos", { token: tokA })).json()).toMatchObject({ reembolsos: [{ id, motivo: "Cena 2 saiu sem legenda", status: "em_analise" }] });
    expect((await (await req("/v1/reembolsos", { token: tokB })).json() as { reembolsos: unknown[] }).reembolsos).toHaveLength(0);
    // cliente comum não acessa a administração
    expect((await req("/v1/admin/reembolsos", { token: tokA })).status).toBe(403);
    expect((await req(`/v1/admin/reembolsos/${id}/decidir`, { token: tokA, corpo: { aprovar: true } })).status).toBe(403);
    await banco.db.query(`update perfis set papel = 'admin' where id = $1`, [B]);
    expect((await (await req("/v1/admin/reembolsos", { token: tokB })).json() as { reembolsos: { id: string }[] }).reembolsos.map((r) => r.id)).toEqual([id]);
    expect((await req(`/v1/admin/reembolsos/${id}/decidir`, { token: tokB, corpo: { aprovar: false, resposta: "" } })).status).toBe(400);
    expect(await (await req(`/v1/admin/reembolsos/${id}/decidir`, { token: tokB, corpo: { aprovar: true, resposta: "Confirmado." } })).json()).toEqual({ status: "aprovado" });
    expect((await req(`/v1/admin/reembolsos/${id}/decidir`, { token: tokB, corpo: { aprovar: true } })).status).toBe(409);
    expect((await (await req("/v1/eu", { token: tokA })).json() as { saldo: number }).saldo).toBe(saldoAntes + t.custo);
    await banco.db.query(`update perfis set papel = 'cliente' where id = $1`, [B]);
  });

  it("checkout recusa plano que ainda não está à venda", async () => {
    expect((await req("/v1/pagamentos/checkout", { token: tokA, corpo: { planoId: "pro" } })).status).toBe(403);
    expect((await req("/v1/pagamentos/checkout", { token: tokA, corpo: { planoId: "x" } })).status).toBe(404);
  });

  it("webhook Mercado Pago: assinatura, consulta na API e idempotência", async () => {
    pagamentosMP.set("987", { id: 987, status: "approved", transaction_amount: 59.9, external_reference: `${A}:pro`, live_mode: false });
    const ts = String(Math.floor(Date.now() / 1000));
    const assin = createHmac("sha256", env.MP_WEBHOOK_SECRET!).update(`id:987;request-id:req-9;ts:${ts};`).digest("hex");
    const enviar = (v1: string) => req("/webhooks/mercadopago?data.id=987&type=payment", { corpo: { action: "payment.updated" }, headers: { "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": "req-9" } });
    expect((await enviar("0".repeat(64))).status).toBe(401);
    expect(await (await enviar(assin)).json()).toEqual({ ok: true });
    expect(await (await enviar(assin)).json()).toEqual({ repetido: true });
    expect(await banco.como("authenticated", A, "select status, valor_centavos, ambiente, plano_id from pagamentos"))
      .toEqual([{ status: "approved", valor_centavos: 5990, ambiente: "sandbox", plano_id: "pro" }]);
    expect(await banco.como("authenticated", B, "select * from pagamentos")).toHaveLength(0);
  });
});
