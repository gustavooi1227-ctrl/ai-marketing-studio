// Conexão com Supabase (login) e com a API (Worker). Só existe quando configurada no build:
// VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY (chave pública) e VITE_API_URL.
// Sem elas, o app roda no modo local e não mostra login (nada de botão falso).
import { useEffect, useState } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";

const URL_SB = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const CHAVE = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const API = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "");
export const nuvemAtiva = !!(URL_SB && CHAVE && API);

let cliente: Promise<SupabaseClient> | null = null;
export function supabase() {
  if (!nuvemAtiva) throw new Error("Login não configurado.");
  cliente ??= import("@supabase/supabase-js").then(({ createClient }) => createClient(URL_SB!, CHAVE!));
  return cliente;
}

export function useSessao() {
  const [sessao, setSessao] = useState<Session | null | undefined>(nuvemAtiva ? undefined : null);
  useEffect(() => {
    if (!nuvemAtiva) return;
    let parar = () => {};
    supabase().then((sb) => {
      sb.auth.getSession().then(({ data }) => setSessao(data.session));
      parar = sb.auth.onAuthStateChange((_e, s) => setSessao(s)).data.subscription.unsubscribe;
    });
    return () => parar();
  }, []);
  return sessao; // undefined = carregando
}

/** Chamada autenticada à API. */
export async function api<T>(caminho: string, corpo?: unknown): Promise<T> {
  const { data } = await (await supabase()).auth.getSession();
  if (!data.session) throw new Error("Entre na sua conta.");
  const r = await fetch(`${API}${caminho}`, {
    method: corpo === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.erro ?? `Erro ${r.status}`);
  return d as T;
}
