// Valida o JWT do Supabase Auth pelas chaves públicas (JWKS) do projeto.
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import type { Env } from "./env";

let chavesTeste: JWTVerifyGetKey | null = null;
const cache = new Map<string, JWTVerifyGetKey>();
/** Só para testes: troca o JWKS remoto por um local. */
export function usarChavesDeTeste(k: JWTVerifyGetKey | null) { chavesTeste = k; }

function chaves(env: Env) {
  if (chavesTeste) return chavesTeste;
  const url = `${env.SUPABASE_URL}/auth/v1/.well-known/jwks.json`;
  if (!cache.has(url)) cache.set(url, createRemoteJWKSet(new URL(url)));
  return cache.get(url)!;
}

export async function usuarioDoToken(env: Env, token: string) {
  const { payload } = await jwtVerify(token, chaves(env), {
    issuer: `${env.SUPABASE_URL}/auth/v1`,
    audience: "authenticated",
  });
  if (typeof payload.sub !== "string") throw new Error("token sem usuário");
  return payload.sub;
}

export function iguaisTempoConstante(a: string, b: string) {
  if (!a || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
