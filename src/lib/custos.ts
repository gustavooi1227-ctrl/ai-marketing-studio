"use client";
// Persistência no navegador (fase atual). As regras ficam em core/custos.ts.
import { LIMITES_PADRAO, totais as totaisCore, bloqueioPorLimite as bloqueioCore, type Limites, type RegistroGasto } from "../../core/custos";
export { LIMITES_PADRAO, valorGasto, type Limites, type RegistroGasto } from "../../core/custos";

const K_LIM = "limites", K_HIST = "gastos";

export function lerLimites(): Limites {
  try { return { ...LIMITES_PADRAO, ...JSON.parse(localStorage.getItem(K_LIM) || "{}") }; } catch { return LIMITES_PADRAO; }
}
export function salvarLimites(l: Limites) { localStorage.setItem(K_LIM, JSON.stringify(l)); window.dispatchEvent(new Event("studio-store")); }
export function lerHistorico(): RegistroGasto[] {
  try { return JSON.parse(localStorage.getItem(K_HIST) || "[]"); } catch { return []; }
}
export function registrarGasto(r: RegistroGasto) {
  localStorage.setItem(K_HIST, JSON.stringify([r, ...lerHistorico()].slice(0, 500)));
  window.dispatchEvent(new Event("studio-store"));
}
export const totais = (hist = lerHistorico(), agora = new Date()) => totaisCore(hist, agora);
export const bloqueioPorLimite = (valor: number, l = lerLimites(), t = totais()) => bloqueioCore(valor, l, t);
