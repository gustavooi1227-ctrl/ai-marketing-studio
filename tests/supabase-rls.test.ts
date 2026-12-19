// Roda as migrações reais num PostgreSQL embutido (PGlite) com o mínimo do Supabase simulado
// (papéis anon/authenticated/service_role, auth.uid(), storage) e testa o isolamento por RLS.
import { describe, it, expect, beforeAll } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const BASE_SUPABASE = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema storage;
grant usage on schema public, auth, storage to anon, authenticated, service_role;
create table auth.users (id uuid primary key, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
alter table storage.objects enable row level security;
grant all on storage.objects to authenticated, service_role;
grant all on storage.buckets to service_role;
create function storage.foldername(name text) returns text[] language sql immutable as
  $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`;

const A = "00000000-0000-0000-0000-00000000000a";
const B = "00000000-0000-0000-0000-00000000000b";
let db: PGlite;

/** Executa SQL como um papel do Supabase, dentro de uma transação. */
async function como<T = Record<string, unknown>>(papel: "anon" | "authenticated" | "service_role", user: string | null, sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user ?? ""]);
    await tx.exec(`set local role ${papel}`);
    return (await tx.query<T>(sql, params)).rows;
  });
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(BASE_SUPABASE);
  const dir = path.join(__dirname, "..", "supabase", "migrations");
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(path.join(dir, f), "utf8"));
  await db.query(`insert into auth.users (id, raw_user_meta_data) values ($1, '{"nome":"Ana"}'), ($2, '{}')`, [A, B]);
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

  it("fila: cliente só cria tarefa aguardando confirmação e só cancela a própria", async () => {
    await expect(como("authenticated", A, "insert into tarefas (tipo, status) values ('video_ia', 'na_fila')")).rejects.toThrow(/row-level security/);
    await expect(como("authenticated", A, "insert into tarefas (tipo) values ('comando_livre')")).rejects.toThrow(/check constraint/);
    const [t] = await como<{ id: string }>("authenticated", A, "insert into tarefas (tipo, custo_estimado_creditos) values ('roteiro_ia', 1) returning id");
    expect(await como("authenticated", A, `update tarefas set status = 'concluida' where id = '${t.id}' returning id`)).toHaveLength(0);
    expect(await como("authenticated", B, `select cancelar_tarefa('${t.id}') as ok`)).toEqual([{ ok: false }]);
    expect(await como("authenticated", A, `select cancelar_tarefa('${t.id}') as ok`)).toEqual([{ ok: true }]);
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
