// Reembolso de tarefa que saiu errada: pedido com motivo de até 100 caracteres, análise por admin, devolução única.
import { describe, it, expect, beforeAll } from "vitest";
import { criarBanco } from "./supabase-local";

const A = "00000000-0000-0000-0000-0000000000a1"; // cliente
const B = "00000000-0000-0000-0000-0000000000b1"; // outro cliente
const ADM = "00000000-0000-0000-0000-0000000000ad";
let banco: Awaited<ReturnType<typeof criarBanco>>;
const sr = <T = Record<string, unknown>>(sql: string, p: unknown[] = []) => banco.como<T>("service_role", null, sql, p);

/** Cria uma tarefa de render cobrada e concluída para o usuário. */
async function tarefaConcluida(user: string) {
  const [{ tarefa_id }] = await sr<{ tarefa_id: string }>(`select tarefa_id from criar_tarefa($1, 'render_ffmpeg', '{}')`, [user]);
  await sr(`select * from confirmar_tarefa($1, $2, 1)`, [user, tarefa_id]);
  await sr(`select * from pegar_proxima_tarefa('agente_local', array['render_ffmpeg'])`);
  await sr(`select concluir_tarefa($1, true, '{"url":"x"}', null)`, [tarefa_id]);
  return tarefa_id;
}
const saldo = async (u: string) => (await sr<{ s: number }>(`select saldo_de($1) s`, [u]))[0].s;
const pedir = (u: string, t: string, m: string) => sr<{ reembolso_id: string; creditos: number }>(`select * from solicitar_reembolso($1, $2, $3)`, [u, t, m]);
const decidir = (adm: string, id: string, ok: boolean, resp: string | null) => sr<{ status: string; saldo: number }>(`select * from decidir_reembolso($1, $2, $3, $4)`, [adm, id, ok, resp]);

beforeAll(async () => {
  banco = await criarBanco();
  await banco.db.query(`insert into auth.users (id) values ($1), ($2), ($3)`, [A, B, ADM]);
  await banco.db.query(`update perfis set papel = 'admin' where id = $1`, [ADM]);
  for (const u of [A, B]) await sr(`select * from lancar_creditos($1, 'credito', 10, 'teste', $2)`, [u, `credito-${u}`]);
}, 60_000);

describe("reembolsos", () => {
  it("motivo precisa ter de 10 a 100 caracteres", async () => {
    const t = await tarefaConcluida(A);
    await expect(pedir(A, t, "ruim")).rejects.toThrow(/motivo_curto/);
    await expect(pedir(A, t, "x".repeat(101))).rejects.toThrow(/motivo_longo/);
    const [r] = await pedir(A, t, "x".repeat(100));
    expect(r.creditos).toBe(1);
  });

  it("aprovado devolve os créditos uma única vez", async () => {
    const t = await tarefaConcluida(A);
    expect(await saldo(A)).toBe(8);
    const [r] = await pedir(A, t, "Cena 3: o texto do preço aparece cortado");
    await expect(pedir(A, t, "pedindo de novo a mesma tarefa")).rejects.toThrow(/reembolso_ja_solicitado/);
    expect((await decidir(ADM, r.reembolso_id, true, "Confirmado, texto cortado."))[0]).toEqual({ status: "aprovado", saldo: 9 });
    await expect(decidir(ADM, r.reembolso_id, true, null)).rejects.toThrow(/reembolso_ja_decidido/);
    expect(await saldo(A)).toBe(9);
  });

  it("recusa exige explicação e não devolve créditos", async () => {
    const t = await tarefaConcluida(A);
    const [r] = await pedir(A, t, "Não gostei da música escolhida");
    await expect(decidir(ADM, r.reembolso_id, false, "")).rejects.toThrow(/explique_a_recusa/);
    const antes = await saldo(A);
    expect((await decidir(ADM, r.reembolso_id, false, "O vídeo seguiu o roteiro pedido."))[0].status).toBe("recusado");
    expect(await saldo(A)).toBe(antes);
  });

  it("só o dono pede, só admin decide, e só tarefa concluída e cobrada", async () => {
    const t = await tarefaConcluida(A);
    await expect(pedir(B, t, "tentando pedir pela tarefa de outra pessoa")).rejects.toThrow(/tarefa_nao_encontrada/);
    const [r] = await pedir(A, t, "Logo da marca não apareceu no final");
    await expect(decidir(B, r.reembolso_id, true, null)).rejects.toThrow(/sem_permissao/);
    // tarefa que falhou já foi estornada automaticamente: nada a reembolsar
    const [{ tarefa_id: f }] = await sr<{ tarefa_id: string }>(`select tarefa_id from criar_tarefa($1, 'render_ffmpeg', '{}')`, [B]);
    await sr(`select * from confirmar_tarefa($1, $2, 1)`, [B, f]);
    await sr(`select * from pegar_proxima_tarefa('agente_local', array['render_ffmpeg'])`);
    await sr(`select concluir_tarefa($1, false, null, 'erro')`, [f]);
    await expect(pedir(B, f, "o vídeo não foi gerado no fim")).rejects.toThrow(/tarefa_nao_reembolsavel/);
  });

  it("prazo de 7 dias após a conclusão", async () => {
    const t = await tarefaConcluida(B);
    await banco.db.query(`update tarefas set atualizado_em = now() - interval '8 days' where id = $1`, [t]);
    await expect(pedir(B, t, "achei o erro só agora, cena 2")).rejects.toThrow(/prazo_encerrado/);
  });

  it("cliente lê só os próprios pedidos e não chama as funções direto", async () => {
    const a = await banco.como("authenticated", A, "select user_id from reembolsos");
    expect(a.length).toBeGreaterThan(0);
    expect(a.every((r) => r.user_id === A)).toBe(true);
    expect(await banco.como("authenticated", B, "select * from reembolsos")).toHaveLength(0);
    expect(await banco.como("authenticated", ADM, "select * from reembolsos")).toHaveLength(4);
    await expect(banco.como("authenticated", A, `select * from decidir_reembolso('${A}', gen_random_uuid(), true, null)`)).rejects.toThrow(/permission denied/);
    await expect(banco.como("authenticated", A, `insert into reembolsos (user_id, tarefa_id, motivo, creditos) values ('${A}', gen_random_uuid(), 'xxxxxxxxxxxx', 5)`)).rejects.toThrow(/row-level security/);
  });
});
