// Adaptador mínimo que imita o PostgREST do Supabase sobre o PGlite (esquema real + RLS),
// para testar o Worker de ponta a ponta sem projeto na nuvem. Cobre só o que a API usa.
import { decodeJwt } from "jose";
import type { Papel } from "../../../tests/supabase-local";

type Como = <T = Record<string, unknown>>(papel: Papel, user: string | null, sql: string, params?: unknown[]) => Promise<T[]>;
const ident = (s: string) => { if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Error(`identificador inválido: ${s}`); return `"${s}"`; };

export function postgrestLocal(como: Como, chaves: { anon: string; service: string }) {
  return async (url: URL, init: RequestInit) => {
    const token = String((init.headers as Record<string, string>).Authorization ?? "").replace("Bearer ", "");
    const [papel, sub]: [Papel, string | null] = token === chaves.service ? ["service_role", null]
      : token === chaves.anon ? ["anon", null] : ["authenticated", decodeJwt(token).sub ?? null];
    const caminho = url.pathname.replace("/rest/v1/", "");
    const prefer = String((init.headers as Record<string, string>).Prefer ?? "");
    try {
      let linhas: Record<string, unknown>[];
      if (caminho.startsWith("rpc/")) {
        const fn = caminho.slice(4);
        const args = JSON.parse(String(init.body ?? "{}")) as Record<string, unknown>;
        const nomes = Object.keys(args);
        const vals = nomes.map((k) => (args[k] !== null && typeof args[k] === "object" && !Array.isArray(args[k]) ? JSON.stringify(args[k]) : args[k]));
        linhas = await como(papel, sub, `select * from public.${ident(fn)}(${nomes.map((k, i) => `${ident(k)} => $${i + 1}`).join(", ")})`, vals);
        const cols = linhas[0] ? Object.keys(linhas[0]) : [];
        if (linhas.length === 1 && cols.length === 1 && cols[0] === fn) return resp(200, linhas[0][fn]);
        return resp(200, linhas);
      }
      const tabela = ident(caminho);
      const q = url.searchParams;
      if ((init.method ?? "GET") === "GET") {
        const cols = (q.get("select") ?? "*").split(",").map((c) => (c === "*" ? c : ident(c))).join(", ");
        const filtros: string[] = []; const params: unknown[] = [];
        for (const [k, v] of q) if (v.startsWith("eq.")) { params.push(v.slice(3)); filtros.push(`${ident(k)} = $${params.length}`); }
        const ordem = q.get("order")?.split(".") ?? [];
        linhas = await como(papel, sub, `select ${cols} from public.${tabela}${filtros.length ? ` where ${filtros.join(" and ")}` : ""}${ordem[0] ? ` order by ${ident(ordem[0])} ${ordem[1] === "desc" ? "desc" : "asc"}` : ""}${q.get("limit") ? ` limit ${Number(q.get("limit"))}` : ""}`, params);
        return resp(200, linhas);
      }
      const corpo = JSON.parse(String(init.body)) as Record<string, unknown>;
      const cols = Object.keys(corpo);
      const conflito = (q.get("on_conflict") ?? "").split(",").filter(Boolean).map(ident).join(", ");
      const acao = prefer.includes("merge-duplicates") ? `do update set ${cols.map((c) => `${ident(c)} = excluded.${ident(c)}`).join(", ")}` : "do nothing";
      linhas = await como(papel, sub, `insert into public.${tabela} (${cols.map(ident).join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")})${conflito ? ` on conflict (${conflito}) ${acao}` : ""} returning *`, cols.map((c) => corpo[c]));
      return prefer.includes("return=minimal") ? resp(201, null) : resp(201, linhas);
    } catch (e) {
      const msg = (e as Error).message;
      return resp(/permission denied|row-level security/.test(msg) ? 403 : 400, { message: msg });
    }
  };
}
const resp = (status: number, corpo: unknown) => new Response(corpo === null ? "" : JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });
