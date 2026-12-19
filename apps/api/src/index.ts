// API do AI Marketing Studio (Cloudflare Workers + Hono).
// Regras: chaves só aqui (secrets do Worker); nada é cobrado sem confirmação explícita;
// tipos de tarefa fixos (nenhum comando livre); pagamentos começam em sandbox.
import { Hono, type Context } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import type { Env, Vars } from "./env";
import { ErroBanco, bancoConfigurado, rest, rpc } from "./supabase";
import { iguaisTempoConstante, usuarioDoToken } from "./auth";
import { PLANOS } from "../../../core/planos";
import { verificarWebhookMP } from "../../../core/pagamentos/mercadopago";
import { normalizarMotivo, problemaNoMotivo } from "../../../core/reembolso";

type App = { Bindings: Env; Variables: Vars };
const app = new Hono<App>();

const TIPOS = ["roteiro_ia", "imagem_ia", "video_ia", "render_ffmpeg", "narracao", "transcricao"] as const;
const TIPOS_AGENTE = ["render_ffmpeg", "narracao", "transcricao", "imagem_ia"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_ENTRADA = 20_000; // bytes do JSON de entrada de uma tarefa

const ERROS: Record<string, [number, string]> = {
  saldo_insuficiente: [402, "Créditos insuficientes."],
  tipo_desativado: [403, "Este tipo de geração está desativado no momento."],
  tipo_invalido: [400, "Tipo de tarefa inválido."],
  custo_divergente: [409, "O custo mudou. Revise e confirme de novo."],
  tarefa_nao_encontrada: [404, "Tarefa não encontrada."],
  tarefa_nao_confirmavel: [409, "Esta tarefa não pode mais ser confirmada."],
  motivo_curto: [400, "Descreva o erro com pelo menos 10 caracteres."],
  motivo_longo: [400, "Descreva o erro em até 100 caracteres."],
  tarefa_nao_reembolsavel: [409, "Só dá para pedir reembolso de uma tarefa concluída."],
  prazo_encerrado: [409, "O prazo de 7 dias para pedir reembolso desta tarefa acabou."],
  nada_a_reembolsar: [409, "Esta tarefa não foi cobrada ou já teve os créditos devolvidos."],
  reembolso_ja_solicitado: [409, "Já existe um pedido de reembolso para esta tarefa."],
  sem_permissao: [403, "Acesso restrito à administração."],
  reembolso_nao_encontrado: [404, "Pedido de reembolso não encontrado."],
  reembolso_ja_decidido: [409, "Este pedido já foi analisado."],
  explique_a_recusa: [400, "Explique ao cliente o motivo da recusa."],
};

function log(evento: string, dados: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ evento, ...dados, em: new Date().toISOString() }));
}

const erro = (c: Context, status: number, mensagem: string) => c.json({ erro: mensagem }, status as 400);

app.use("*", secureHeaders());
app.use("*", async (c, next) => {
  const origens = (c.env.ORIGENS_PERMITIDAS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return cors({ origin: (o) => (origens.includes(o) ? o : null), allowHeaders: ["Authorization", "Content-Type"], maxAge: 600 })(c, next);
});

app.onError((e, c) => {
  if (e instanceof ErroBanco) {
    const conhecido = ERROS[e.codigo];
    if (conhecido) return erro(c, conhecido[0], conhecido[1]);
    log("erro_banco", { status: e.status, codigo: e.codigo });
    return erro(c, e.status === 401 || e.status === 403 ? 403 : 502, "Falha ao acessar o banco.");
  }
  log("erro_interno", { mensagem: String(e) });
  return erro(c, 500, "Erro interno.");
});

app.get("/saude", (c) => c.json({
  ok: true,
  banco: bancoConfigurado(c.env),
  pagamentos: c.env.MP_ACCESS_TOKEN && c.env.MP_WEBHOOK_SECRET ? (c.env.MP_AMBIENTE ?? "sandbox") : false,
  agenteLocal: !!c.env.AGENTE_TOKEN,
}));

app.get("/planos", (c) => c.json({ planos: PLANOS }));

// ───────── Rotas de usuário ─────────
const usuario = new Hono<App>();
usuario.use("*", async (c, next) => {
  if (!bancoConfigurado(c.env)) return erro(c, 503, "Login ainda não configurado neste servidor.");
  const token = c.req.header("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  try {
    c.set("userId", await usuarioDoToken(c.env, token));
    c.set("token", token);
  } catch {
    return erro(c, 401, "Sessão inválida ou expirada. Entre de novo.");
  }
  await next();
});

usuario.get("/eu", async (c) => {
  const t = c.get("token");
  const [perfil] = await rest<{ nome: string; papel: string; plano_id: string | null }[]>(c.env, "perfis?select=nome,papel,plano_id", { tokenUsuario: t });
  const saldo = await rest<{ saldo: number }[]>(c.env, "saldos?select=saldo", { tokenUsuario: t });
  return c.json({ id: c.get("userId"), perfil, saldo: saldo[0]?.saldo ?? 0 });
});

usuario.get("/precos", async (c) =>
  c.json({ precos: await rest(c.env, "precos_tarefas?select=tipo,creditos,ativo,observacao&order=tipo", { tokenUsuario: c.get("token") }) }));

usuario.get("/tarefas", async (c) =>
  c.json({ tarefas: await rest(c.env, "tarefas?select=id,tipo,status,custo_estimado_creditos,resultado,erro,criado_em,atualizado_em&order=criado_em.desc&limit=50", { tokenUsuario: c.get("token") }) }));

// 1) Pedido: devolve o custo. Nada é cobrado.
usuario.post("/tarefas", async (c) => {
  const b = await c.req.json<{ tipo?: string; entrada?: unknown }>().catch(() => null);
  if (!b || !TIPOS.includes(b.tipo as (typeof TIPOS)[number])) return erro(c, 400, "Tipo de tarefa inválido.");
  const entrada = b.entrada ?? {};
  if (typeof entrada !== "object" || Array.isArray(entrada) || JSON.stringify(entrada).length > MAX_ENTRADA) return erro(c, 400, "Entrada inválida.");
  const [t] = await rpc<{ tarefa_id: string; custo: number }[]>(c.env, "criar_tarefa", { p_user: c.get("userId"), p_tipo: b.tipo, p_entrada: entrada });
  log("tarefa_criada", { tarefa: t.tarefa_id, tipo: b.tipo, custo: t.custo });
  return c.json({ id: t.tarefa_id, custo: t.custo, status: "aguardando_confirmacao" }, 201);
});

// 2) Confirmação explícita com o valor que o usuário viu.
usuario.post("/tarefas/:id/confirmar", async (c) => {
  const id = c.req.param("id");
  const b = await c.req.json<{ custoAceito?: number; confirmado?: boolean }>().catch(() => null);
  if (!UUID.test(id) || !b || b.confirmado !== true || !Number.isInteger(b.custoAceito)) return erro(c, 400, "Confirmação inválida.");
  const [r] = await rpc<{ status: string; saldo: number }[]>(c.env, "confirmar_tarefa", { p_user: c.get("userId"), p_id: id, p_custo_aceito: b.custoAceito });
  log("tarefa_confirmada", { tarefa: id });
  return c.json(r);
});

usuario.post("/tarefas/:id/cancelar", async (c) => {
  const id = c.req.param("id");
  if (!UUID.test(id)) return erro(c, 400, "Tarefa inválida.");
  const ok = await rpc<boolean>(c.env, "cancelar_tarefa", { p_id: id }, c.get("token"));
  return ok ? c.json({ cancelada: true }) : erro(c, 409, "A tarefa já começou ou não é sua.");
});

// Reembolso: o cliente aponta onde está o erro (até 100 caracteres); a equipe analisa.
usuario.post("/tarefas/:id/reembolso", async (c) => {
  const id = c.req.param("id");
  const b = await c.req.json<{ motivo?: unknown }>().catch(() => null);
  const motivo = typeof b?.motivo === "string" ? normalizarMotivo(b.motivo) : "";
  if (!UUID.test(id)) return erro(c, 400, "Tarefa inválida.");
  const problema = problemaNoMotivo(motivo);
  if (problema) return erro(c, 400, problema);
  const [r] = await rpc<{ reembolso_id: string; creditos: number }[]>(c.env, "solicitar_reembolso", { p_user: c.get("userId"), p_tarefa: id, p_motivo: motivo });
  log("reembolso_solicitado", { reembolso: r.reembolso_id, tarefa: id });
  return c.json({ id: r.reembolso_id, creditos: r.creditos, status: "em_analise" }, 201);
});

usuario.get("/reembolsos", async (c) =>
  c.json({ reembolsos: await rest(c.env, `reembolsos?select=id,tarefa_id,motivo,creditos,status,resposta,criado_em,decidido_em&user_id=eq.${c.get("userId")}&order=criado_em.desc&limit=50`, { tokenUsuario: c.get("token") }) }));

// Administração: só perfis com papel admin (conferido aqui e de novo no banco).
async function exigirAdmin(c: Context<App>) {
  const [p] = await rest<{ papel: string }[]>(c.env, `perfis?select=papel&id=eq.${c.get("userId")}`, { tokenUsuario: c.get("token") });
  return p?.papel === "admin";
}

usuario.get("/admin/reembolsos", async (c) => {
  if (!(await exigirAdmin(c))) return erro(c, 403, ERROS.sem_permissao[1]);
  const status = c.req.query("status") ?? "em_analise";
  if (!["em_analise", "aprovado", "recusado"].includes(status)) return erro(c, 400, "Status inválido.");
  return c.json({ reembolsos: await rest(c.env, `reembolsos?select=id,user_id,tarefa_id,motivo,creditos,status,resposta,criado_em&status=eq.${status}&order=criado_em.asc&limit=100`, { tokenUsuario: c.get("token") }) });
});

usuario.post("/admin/reembolsos/:id/decidir", async (c) => {
  const id = c.req.param("id");
  const b = await c.req.json<{ aprovar?: unknown; resposta?: unknown }>().catch(() => null);
  if (!UUID.test(id) || typeof b?.aprovar !== "boolean") return erro(c, 400, "Decisão inválida.");
  if (!(await exigirAdmin(c))) return erro(c, 403, ERROS.sem_permissao[1]);
  const resposta = typeof b.resposta === "string" ? b.resposta.slice(0, 300) : null;
  const [r] = await rpc<{ status: string; saldo: number }[]>(c.env, "decidir_reembolso", { p_admin: c.get("userId"), p_id: id, p_aprovar: b.aprovar, p_resposta: resposta });
  log("reembolso_decidido", { reembolso: id, status: r.status });
  return c.json({ status: r.status });
});

// Checkout no Mercado Pago (somente sandbox até autorização explícita de produção).
usuario.post("/pagamentos/checkout", async (c) => {
  const env = c.env;
  if (!env.MP_ACCESS_TOKEN) return erro(c, 503, "Pagamentos ainda não configurados.");
  if ((env.MP_AMBIENTE ?? "sandbox") === "producao" && env.PERMITIR_PRODUCAO !== "sim") return erro(c, 403, "Pagamentos reais não autorizados.");
  const b = await c.req.json<{ planoId?: string }>().catch(() => null);
  const [plano] = await rest<{ id: string; nome: string; preco_mensal_centavos: number; ativo: boolean }[]>(env, `planos?id=eq.${encodeURIComponent(b?.planoId ?? "")}&select=id,nome,preco_mensal_centavos,ativo`);
  if (!plano) return erro(c, 404, "Plano não encontrado.");
  if (!plano.ativo) return erro(c, 403, "Este plano ainda não está à venda.");
  const r = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`, "Content-Type": "application/json", "X-Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify({
      items: [{ id: plano.id, title: `AI Marketing Studio ${plano.nome} (1 mês)`, quantity: 1, currency_id: "BRL", unit_price: plano.preco_mensal_centavos / 100 }],
      external_reference: `${c.get("userId")}:${plano.id}`,
      notification_url: env.URL_PUBLICA_API ? `${env.URL_PUBLICA_API}/webhooks/mercadopago` : undefined,
      back_urls: env.URL_PUBLICA_SITE ? { success: `${env.URL_PUBLICA_SITE}/app`, failure: `${env.URL_PUBLICA_SITE}/precos`, pending: `${env.URL_PUBLICA_SITE}/app` } : undefined,
    }),
  });
  const d = await r.json<{ id?: string; init_point?: string; sandbox_init_point?: string }>();
  if (!r.ok) { log("mp_checkout_falhou", { status: r.status }); return erro(c, 502, "Não foi possível iniciar o pagamento."); }
  return c.json({ preferencia: d.id, url: (env.MP_AMBIENTE ?? "sandbox") === "sandbox" ? d.sandbox_init_point : d.init_point });
});

app.route("/v1", usuario);

// ───────── Agente local (no PC do dono): só puxa tarefas, nunca recebe comandos livres ─────────
const agente = new Hono<App>();
agente.use("*", async (c, next) => {
  const token = c.req.header("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!c.env.AGENTE_TOKEN || !iguaisTempoConstante(token, c.env.AGENTE_TOKEN)) return erro(c, 401, "Agente não autorizado.");
  if (!bancoConfigurado(c.env)) return erro(c, 503, "Banco não configurado.");
  await next();
});
agente.post("/proxima", async (c) => {
  const b = await c.req.json<{ tipos?: string[] }>().catch(() => ({ tipos: [] as string[] }));
  const tipos = (b.tipos ?? []).filter((t) => TIPOS_AGENTE.includes(t));
  if (!tipos.length) return erro(c, 400, "Informe os tipos que o agente executa.");
  const [t] = await rpc<unknown[]>(c.env, "pegar_proxima_tarefa", { p_executor: "agente_local", p_tipos: tipos });
  return c.json({ tarefa: t ?? null });
});
agente.post("/tarefas/:id/concluir", async (c) => {
  const id = c.req.param("id");
  const b = await c.req.json<{ ok?: boolean; resultado?: unknown; erro?: string }>().catch(() => null);
  if (!UUID.test(id) || !b || typeof b.ok !== "boolean") return erro(c, 400, "Resultado inválido.");
  const ok = await rpc<boolean>(c.env, "concluir_tarefa", { p_id: id, p_ok: b.ok, p_resultado: b.ok ? b.resultado ?? {} : null, p_erro: b.ok ? null : String(b.erro ?? "falha") });
  log("tarefa_concluida", { tarefa: id, ok: b.ok });
  return ok ? c.json({ ok: true }) : erro(c, 409, "Tarefa não está em processamento.");
});
// Link de upload assinado para o resultado. O caminho é decidido aqui, nunca pelo agente.
const EXTENSOES: Record<string, string> = { mp4: "video/mp4", webm: "video/webm", wav: "audio/wav", mp3: "audio/mpeg", png: "image/png", jpg: "image/jpeg", json: "application/json" };
agente.post("/tarefas/:id/upload", async (c) => {
  const id = c.req.param("id");
  const b = await c.req.json<{ extensao?: string }>().catch(() => null);
  const ext = b?.extensao ?? "";
  if (!UUID.test(id) || !EXTENSOES[ext]) return erro(c, 400, "Pedido de upload inválido.");
  const [t] = await rest<{ user_id: string; status: string }[]>(c.env, `tarefas?id=eq.${id}&select=user_id,status`);
  if (!t || t.status !== "processando") return erro(c, 409, "Tarefa não está em processamento.");
  const caminho = `${t.user_id}/resultados/${id}.${ext}`;
  const r = await fetch(`${c.env.SUPABASE_URL}/storage/v1/object/upload/sign/midia/${caminho}`, {
    method: "POST", headers: { apikey: c.env.SUPABASE_SERVICE_ROLE_KEY!, Authorization: `Bearer ${c.env.SUPABASE_SERVICE_ROLE_KEY}` },
  });
  if (!r.ok) { log("upload_assinado_falhou", { status: r.status }); return erro(c, 502, "Falha ao preparar o upload."); }
  const d = await r.json<{ url: string }>();
  return c.json({ caminho, tipo: EXTENSOES[ext], url: `${c.env.SUPABASE_URL}/storage/v1${d.url}` });
});
app.route("/agente", agente);

// ───────── Webhook do Mercado Pago ─────────
app.post("/webhooks/mercadopago", async (c) => {
  const env = c.env;
  const dataId = c.req.query("data.id") ?? null;
  const v = await verificarWebhookMP({
    segredo: env.MP_WEBHOOK_SECRET ?? "", xSignature: c.req.header("x-signature") ?? null,
    xRequestId: c.req.header("x-request-id") ?? null, dataId,
  });
  if (!v.valida) { log("webhook_recusado", { motivo: v.motivo }); return erro(c, 401, "Assinatura inválida."); }
  if (!dataId || !bancoConfigurado(env) || !env.MP_ACCESS_TOKEN) return c.json({ ignorado: true });

  // Idempotência: o mesmo aviso só é processado uma vez.
  const novo = await rest<unknown[]>(env, "webhook_eventos?on_conflict=provedor,id_evento", {
    corpo: { provedor: "mercadopago", id_evento: `${c.req.query("type") ?? "payment"}:${dataId}:${c.req.header("x-request-id") ?? ""}` },
    prefer: "resolution=ignore-duplicates,return=representation",
  });
  if (!novo.length) return c.json({ repetido: true });

  if ((c.req.query("type") ?? "payment") !== "payment") return c.json({ ignorado: true });
  // Nunca confiar no corpo do aviso: consultar o pagamento na API.
  const r = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(dataId)}`, { headers: { Authorization: `Bearer ${env.MP_ACCESS_TOKEN}` } });
  if (!r.ok) { log("mp_consulta_falhou", { status: r.status }); return erro(c, 502, "Falha ao consultar pagamento."); }
  const p = await r.json<{ id: number; status: string; transaction_amount: number; external_reference?: string; live_mode?: boolean }>();
  const [userId, planoId] = (p.external_reference ?? "").split(":");
  if (!UUID.test(userId ?? "")) { log("mp_sem_referencia", { pagamento: p.id }); return c.json({ ignorado: true }); }
  await rest(env, "pagamentos?on_conflict=provedor,id_externo", {
    corpo: { user_id: userId, provedor: "mercadopago", id_externo: String(p.id), plano_id: planoId || null, status: p.status,
      valor_centavos: Math.round(p.transaction_amount * 100), ambiente: p.live_mode ? "producao" : "sandbox" },
    prefer: "resolution=merge-duplicates,return=minimal",
  });
  log("pagamento_registrado", { pagamento: p.id, status: p.status });
  // Créditos do plano: liberados quando os créditos mensais estiverem calibrados (planos.creditos_mensais).
  return c.json({ ok: true });
});

app.notFound((c) => erro(c, 404, "Rota não encontrada."));

export default app;
