import { describe, it, expect } from "vitest";
import { roteiroModelo, roteiroComoTexto, AVISO_MODELO } from "../core/roteiro";
import { ESTILOS } from "../core/estilos";
import { PLANOS, formatarBRL } from "../core/planos";

describe("roteiro modelo", () => {
  it("cria uma cena por etapa do estilo e cobre a duração inteira", () => {
    const e = ESTILOS[5];
    const r = roteiroModelo({ estiloId: e.id, duracao: 31, tom: "Divertido", objetivo: "Vender agora", produto: { nome: "Sérum", descricao: "hidrata", preco: "", publico: "" } });
    expect(r.cenas).toHaveLength(e.estrutura.length);
    expect(r.cenas.at(-1)!.tempo.endsWith("31s")).toBe(true);
    expect(r.titulo).toContain("Sérum");
    expect(r.aviso).toBe(AVISO_MODELO);
    expect(roteiroComoTexto(r)).toContain("CTA:");
  });
  it("usa o primeiro estilo quando o id não existe", () => {
    expect(roteiroModelo({ estiloId: "x", duracao: 15, tom: "", objetivo: "" }).titulo).toContain(ESTILOS[0].nome);
  });
});

describe("planos", () => {
  it("tem os preços do PROMPT MESTRE", () => {
    expect(PLANOS.map((p) => p.precoMensalCentavos)).toEqual([2990, 5990, 9990]);
    expect(formatarBRL(2990).replace(/\s/g, " ")).toBe("R$ 29,90");
  });
  it("não publica créditos antes da calibração", () => {
    expect(PLANOS.every((p) => p.creditosMensais === null)).toBe(true);
  });
});

import { duracaoDaCena } from "../core/roteiro";
import { duracaoDaCena as duracaoAgente } from "../apps/agent/src/render.mjs";
describe("duração das cenas", () => {
  it("é igual no app e no agente", () => {
    for (const t of ["0s–6s", "6s-12s", "12s – 18.5s", "x", "10s–5s", "0s–90s"]) expect(duracaoDaCena(t)).toBe(duracaoAgente(t));
    expect(duracaoDaCena("12s–18s")).toBe(6);
  });
});
