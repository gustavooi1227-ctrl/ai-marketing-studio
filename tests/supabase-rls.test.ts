// Roda as migrações reais num PostgreSQL embutido (PGlite) com o mínimo do Supabase simulado
// (papéis anon/authenticated/service_role, auth.uid(), storage) e testa o isolamento por RLS.
import { describe, it, expect, beforeAll } from "vitest";
import { criarBanco, type Papel } from "./supabase-local";

const A = "00000000-0000-0000-0000-00000000000a";
const B = "00000000-0000-0000-0000-00000000000b";
let comoBanco: Awaited<ReturnType<typeof criarBanco>>["como"];

const como = <T = Record<string, unknown>>(papel: Papel, user: string | null, sql: string, params: unknown[] = []) => comoBanco<T>(papel, user, sql, params);

beforeAll(async () => {
  const banco = await criarBanco();
  comoBanco = banco.como;
  await banco.db.query(`insert into auth.users (id, raw_user_meta_data) values ($1, '{"nome":"Ana"}'), ($2, '{}')`, [A, B]);
}, 60_000);

describe("migrações Supabase", () => {
  it("cria perfil como cliente ao criar a conta", async () => {
    const r = await como<{ nome: string; papel: string }>("authenticated", A, "select nome, papel from perfis");
    expect(r).toEqual([{ nome: "Ana", papel: "cliente" }]);
  });

  it("um usuário não vê nem altera produtos de outro", async () => {
    await como("authenticated", A, "insert into produtos (nome) values ('Sérum da Ana')");
    expect(await como("authenticated", B, "select * from produtos")).toHaveLength(0);
    expect(await como("authenticated", B, "update produtos set nome = 'x' returning id")).toHaveLength(0);
    expect(await como("authenticated", B, "delete from produtos returning id")).toHaveLength(0);
    await expect(como("authenticated", B, `insert into produtos (user_id, nome) values ('${A}', 'intruso')`)).rejects.toThrow(/row-level security/);
    expect(await como("authenticated", A, "select nome from produtos")).toEqual([{ nome: "Sérum da Ana" }]);
  });

  it("visitante anônimo só lê os planos", async () => {
    expect(await como("anon", null, "select id from planos order by preco_mensal_centavos")).toEqual([{ id: "starter" }, { id: "pro" }, { id: "premium" }]);
    expect(await como("anon", null, "select * from produtos")).toHaveLength(0);
  });

  it("cliente não se promove a admin nem muda o próprio plano", async () => {
    await expect(como("authenticated", A, "update perfis set papel = 'admin'")).rejects.toThrow(/permission denied/);
    await expect(como("authenticated", A, "update perfis set plano_id = 'premium'")).rejects.toThrow(/permission denied/);
    await expect(como("authenticated", A, "update planos set preco_mensal_centavos = 1 returning id")).resolves.toHaveLength(0);
  });

  it("cliente não lança créditos para si", async () => {
    await expect(como("authenticated", A, `select * from lancar_creditos('${A}', 'credito', 999, 'hack', 'k1')`)).rejects.toThrow(/permission denied/);
    await expect(como("authenticated", A, `insert into creditos_lancamentos (user_id, tipo, quantidade, motivo, chave_idempotencia) values ('${A}', 'credito', 999, 'hack', 'k2')`)).rejects.toThrow(/row-level security/);
  });

  it("carteira: crédito, débito idempotente, saldo insuficiente e estorno", async () => {
    const lancar = (tipo: string, q: number, chave: string) =>
      como<{ saldo: number; repetido: boolean }>("service_role", null, `select saldo, repetido from lancar_creditos($1, $2, $3, 'teste', $4)`, [A, tipo, q, chave]);
    expect((await lancar("credito", 100, "pag-1"))[0]).toEqual({ saldo: 100, repetido: false });
    expect((await lancar("debito", 30, "tarefa-1"))[0]).toEqual({ saldo: 70, repetido: false });
    expect((await lancar("debito", 30, "tarefa-1"))[0]).toEqual({ saldo: 70, repetido: true }); // repetição não cobra de novo
    await expect(lancar("debito", 71, "tarefa-2")).rejects.toThrow(/saldo_insuficiente/);
    expect((await lancar("estorno", 30, "estorno-tarefa-1"))[0].saldo).toBe(100);
    expect(await como("authenticated", A, "select saldo from saldos")).toEqual([{ saldo: 100 }]);
    expect(await como("authenticated", B, "select * from creditos_lancamentos")).toHaveLength(0);
  });

  it("fila: cliente não cria nem altera tarefas direto", async () => {
    await expect(como("authenticated", A, "insert into tarefas (tipo) values ('roteiro_ia')")).rejects.toThrow(/row-level security/);
    await expect(como("authenticated", A, `select * from criar_tarefa('${A}', 'roteiro_ia', '{}')`)).rejects.toThrow(/permission denied/);
    await expect(como("authenticated", A, `select * from concluir_tarefa(gen_random_uuid(), true, '{}', null)`)).rejects.toThrow(/permission denied/);
    expect(await como("anon", null, "select tipo from precos_tarefas where ativo order by tipo")).toHaveLength(5);
  });

  it("fila: pedir, confirmar com o valor visto, executar e concluir", async () => {
    const svc = <T,>(sql: string, p: unknown[] = []) => como<T>("service_role", null, sql, p);
    await expect(svc(`select * from criar_tarefa($1, 'video_ia', '{}')`, [B])).rejects.toThrow(/tipo_desativado/);
    await expect(svc(`select * from criar_tarefa($1, 'comando_livre', '{}')`, [B])).rejects.toThrow(/tipo_invalido/);
    await svc(`select * from lancar_creditos($1, 'credito', 5, 'teste', 'b-credito')`, [B]);
    const [t] = await svc<{ tarefa_id: string; custo: number }>(`select * from criar_tarefa($1, 'imagem_ia', '{"prompt":"x"}')`, [B]);
    expect(t.custo).toBe(2);
    await expect(svc(`select * from confirmar_tarefa($1, $2, 1)`, [B, t.tarefa_id])).rejects.toThrow(/custo_divergente/);
    await expect(svc(`select * from confirmar_tarefa($1, $2, 2)`, [A, t.tarefa_id])).rejects.toThrow(/tarefa_nao_encontrada/);
    expect((await svc<{ saldo: number }>(`select * from confirmar_tarefa($1, $2, 2)`, [B, t.tarefa_id]))[0].saldo).toBe(3);
    expect((await svc<{ saldo: number }>(`select * from confirmar_tarefa($1, $2, 2)`, [B, t.tarefa_id]))[0].saldo).toBe(3); // repetição não cobra
    const [pega] = await svc<{ id: string; status: string }>(`select id, status from pegar_proxima_tarefa('agente_local', array['imagem_ia'])`);
    expect(pega).toEqual({ id: t.tarefa_id, status: "processando" });
    expect(await svc(`select id from pegar_proxima_tarefa('agente_local', array['imagem_ia'])`)).toHaveLength(0);
    expect(await svc(`select concluir_tarefa($1, false, null, 'GPU sem memória') as ok`, [t.tarefa_id])).toEqual([{ ok: true }]);
    expect(await como("authenticated", B, "select saldo from saldos")).toEqual([{ saldo: 5 }]); // falha devolve
    expect(await como("authenticated", B, "select status, erro from tarefas")).toEqual([{ status: "falhou", erro: "GPU sem memória" }]);
  });

  it("fila: cancelar devolve os créditos e só o dono cancela", async () => {
    const svc = <T,>(sql: string, p: unknown[] = []) => como<T>("service_role", null, sql, p);
    const [t] = await svc<{ tarefa_id: string }>(`select * from criar_tarefa($1, 'roteiro_ia', '{}')`, [B]);
    await svc(`select * from confirmar_tarefa($1, $2, 1)`, [B, t.tarefa_id]);
    expect(await como("authenticated", B, "select saldo from saldos")).toEqual([{ saldo: 4 }]);
    expect(await como("authenticated", A, `select cancelar_tarefa('${t.tarefa_id}') as ok`)).toEqual([{ ok: false }]);
    expect(await como("authenticated", B, `select cancelar_tarefa('${t.tarefa_id}') as ok`)).toEqual([{ ok: true }]);
    expect(await como("authenticated", B, "select saldo from saldos")).toEqual([{ saldo: 5 }]);
  });

  it("storage: cada um só acessa a própria pasta no bucket privado", async () => {
    const [b] = await como<{ public: boolean }>("service_role", null, "select public from storage.buckets where id = 'midia'");
    expect(b.public).toBe(false);
    await como("authenticated", A, `insert into storage.objects (bucket_id, name) values ('midia', '${A}/produtos/a.jpg')`);
    await expect(como("authenticated", B, `insert into storage.objects (bucket_id, name) values ('midia', '${A}/produtos/b.jpg')`)).rejects.toThrow(/row-level security/);
    expect(await como("authenticated", B, "select name from storage.objects")).toHaveLength(0);
    expect(await como("authenticated", A, "select name from storage.objects")).toHaveLength(1);
  });

  it("webhooks e auditoria ficam fora do alcance do cliente", async () => {
    expect(await como("authenticated", A, "select * from webhook_eventos")).toHaveLength(0);
    expect(await como("authenticated", A, "select * from auditoria")).toHaveLength(0);
  });
});
