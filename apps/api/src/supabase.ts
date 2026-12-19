// Cliente mínimo do PostgREST do Supabase (sem SDK, roda no Workers).
import type { Env } from "./env";

export class ErroBanco extends Error {
  constructor(public status: number, public codigo: string) { super(codigo); }
}

type Opcoes = { metodo?: string; corpo?: unknown; tokenUsuario?: string; prefer?: string };

export function bancoConfigurado(env: Env) {
  return !!(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY && env.SUPABASE_ANON_KEY);
}

/** Com tokenUsuario a consulta roda com as permissões (RLS) do usuário; sem ele, como service_role. */
export async function rest<T>(env: Env, caminho: string, o: Opcoes = {}): Promise<T> {
  const chave = o.tokenUsuario ? env.SUPABASE_ANON_KEY! : env.SUPABASE_SERVICE_ROLE_KEY!;
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/${caminho}`, {
    method: o.metodo ?? (o.corpo === undefined ? "GET" : "POST"),
    headers: {
      apikey: chave,
      Authorization: `Bearer ${o.tokenUsuario ?? chave}`,
      "Content-Type": "application/json",
      ...(o.prefer ? { Prefer: o.prefer } : {}),
    },
    body: o.corpo === undefined ? undefined : JSON.stringify(o.corpo),
  });
  const texto = await r.text();
  const dados = texto ? JSON.parse(texto) : null;
  if (!r.ok) throw new ErroBanco(r.status, String(dados?.message ?? `erro_${r.status}`));
  return dados as T;
}

export const rpc = <T>(env: Env, fn: string, args: Record<string, unknown>, tokenUsuario?: string) =>
  rest<T>(env, `rpc/${fn}`, { corpo: args, tokenUsuario });
