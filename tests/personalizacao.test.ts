import { describe, it, expect } from "vitest";
import { ESTILOS } from "../core/estilos";
import { ELEMENTOS, MAX_CENAS, deParams, estruturaFinal, normalizar, paraParams, resumo } from "../core/personalizacao";
import { roteiroComoTexto, roteiroModelo } from "../core/roteiro";
import { problemaNoMotivo, normalizarMotivo, MOTIVO_MAX } from "../core/reembolso";

const e = ESTILOS[0]; // UGC Selfie Review: Gancho > Problema pessoal > Mostra o produto > Resultado > CTA

describe("personalização do vídeo", () => {
  it("remove cenas e insere extras antes do fechamento", () => {
    expect(estruturaFinal(e, { remover: [1], extras: ["depoimento", "legendas"] }))
      .toEqual(["Gancho olhando pra câmera", "Mostra o produto", "Resultado", "Depoimento de cliente", "CTA"]);
  });
  it("sem o fechamento, extras vão para o fim; nunca menos de 2 cenas", () => {
    expect(estruturaFinal(e, { remover: [4], extras: ["garantia"] }).at(-1)).toBe("Garantia e troca");
    expect(estruturaFinal(e, { remover: [0, 1, 2, 3, 4], extras: [] })).toHaveLength(2);
  });
  it("ignora índices e ids inválidos e respeita o limite de cenas", () => {
    expect(normalizar(e, { remover: [9, -1, 1.5, 2, 2], extras: ["x", "preco", "preco"] })).toEqual({ remover: [2], extras: ["preco"] });
    const todas = ELEMENTOS.filter((x) => x.tipo === "cena").map((x) => x.id);
    expect(estruturaFinal({ ...e, estrutura: Array.from({ length: 18 }, (_, i) => `E${i}`) }, { remover: [], extras: todas })).toHaveLength(MAX_CENAS);
  });
  it("vai e volta pela URL", () => {
    const p = { remover: [1, 3], extras: ["legendas", "musica"] };
    expect(deParams(e, new URLSearchParams(paraParams(p)))).toEqual(p);
    expect(resumo(e, p)).toBe("sem Problema pessoal, Resultado · com legendas da fala, música de fundo");
  });
  it("o roteiro reflete as escolhas", () => {
    const r = roteiroModelo({ estiloId: e.id, duracao: 30, tom: "Luxuoso", objetivo: "Vender agora",
      produto: { nome: "Sérum", descricao: "pele macia", preco: "R$ 89,90", publico: "" },
      personalizacao: { remover: [1], extras: ["depoimento", "legendas", "preco", "logo", "narracao", "musica"] } });
    expect(r.cenas).toHaveLength(5);
    expect(r.cenas[3].visual).toMatch(/^Depoimento de cliente/);
    expect(r.cenas[0].fala.startsWith("(voz em off)")).toBe(true);
    expect(r.cenas[0].texto_tela).toBe("Para tudo! Você precisa conhecer Sérum.");
    expect(r.cenas[4].camadas).toEqual(expect.arrayContaining(["Preço: R$ 89,90", "Logo da marca centralizado"]));
    expect(r.audio).toEqual(["Narração em off em todas as cenas", "Música de fundo: lounge elegante, graves suaves"]);
    expect(roteiroComoTexto(r)).toMatch(/Na tela também: .*Preço: R\$ 89,90/);
    // sem personalização fica igual ao de antes
    const padrao = roteiroModelo({ estiloId: e.id, duracao: 30, tom: "Divertido", objetivo: "Vender agora" });
    expect(padrao.cenas.map((c) => c.texto_tela)).toEqual(e.estrutura.map((x) => x.toUpperCase()));
    expect(padrao.audio).toBeUndefined();
  });
});

describe("motivo do reembolso", () => {
  it("de 10 a 100 caracteres, contando acentos e emoji como 1", () => {
    expect(problemaNoMotivo("curto")).toMatch(/pelo menos/);
    expect(problemaNoMotivo("é".repeat(MOTIVO_MAX))).toBeNull();
    expect(problemaNoMotivo("🙂".repeat(MOTIVO_MAX + 1))).toMatch(/até 100/);
    expect(normalizarMotivo("  cena  2\n sem som ")).toBe("cena 2 sem som");
  });
});
