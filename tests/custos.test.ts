import { describe, it, expect } from "vitest";
import { totais, bloqueioPorLimite, valorGasto, type RegistroGasto } from "../core/custos";

const agora = new Date(2026, 11, 19, 15);
const reg = (dias: number, usd: number, status: "sucesso" | "falha" = "sucesso", real: number | null = null): RegistroGasto => ({
  id: String(Math.random()), criadoEm: agora.getTime() - dias * 86400000, modelo: "m", modeloNome: "m", duracao: 4,
  custoEstimadoUsd: usd, custoRealUsd: real, status,
});

describe("controle de gastos", () => {
  it("falhas não contam como gasto; custo real tem prioridade sobre o estimado", () => {
    expect(valorGasto(reg(0, 1, "falha"))).toBe(0);
    expect(valorGasto(reg(0, 1, "sucesso", 0.8))).toBe(0.8);
  });
  it("soma hoje e mês separadamente", () => {
    const t = totais([reg(0, 1), reg(0, 0.5), reg(3, 2), reg(40, 9)], agora);
    expect(t.hoje).toBeCloseTo(1.5);
    expect(t.noMes).toBeCloseTo(3.5);
  });
  it("bloqueia quando ultrapassa o limite diário ou mensal", () => {
    const lim = { diarioUsd: 2, mensalUsd: 10 };
    expect(bloqueioPorLimite(0.4, lim, { hoje: 1.5, noMes: 3 })).toBeNull();
    expect(bloqueioPorLimite(0.6, lim, { hoje: 1.5, noMes: 3 })).toMatch(/diário/);
    expect(bloqueioPorLimite(0.5, lim, { hoje: 0, noMes: 9.8 })).toMatch(/mensal/);
  });
});
