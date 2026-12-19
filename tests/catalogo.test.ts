import { describe, it, expect } from "vitest";
import bruto from "./fixtures/gateway-video-models.json";
import { normalizarCatalogo, estimarCusto, rankearModelos, duracaoValida } from "@/lib/catalogo-core";

const modelos = normalizarCatalogo(bruto as never);
const get = (id: string) => modelos.find((m) => m.id === id)!;

describe("catálogo do AI Gateway", () => {
  it("normaliza modelos de vídeo reais e descarta os que não geram de texto/imagem", () => {
    expect(modelos.length).toBeGreaterThan(30);
    expect(modelos.some((m) => m.id.startsWith("topaz/"))).toBe(false); // só upscale
    const veo = get("google/veo-3.1-generate-001");
    expect(veo.audio).toBe(true);
    expect(veo.duracoes).toEqual([4, 6, 8]);
    expect(veo.aceitaImagem).toBe(true);
  });

  it("estima custo pelo preço oficial por segundo (com/sem áudio)", () => {
    const lite = get("google/veo-3.1-lite-generate-001");
    expect(estimarCusto(lite, { duracao: 4, resolucao: "720p", audio: true, comImagem: false })).toBeCloseTo(0.2);
    expect(estimarCusto(lite, { duracao: 4, resolucao: "720p", audio: false, comImagem: false })).toBeCloseTo(0.12);
  });

  it("usa a faixa mais cara quando há modos diferentes (estimativa conservadora)", () => {
    const k = get("klingai/kling-v3.0-t2v");
    expect(estimarCusto(k, { duracao: 10, audio: true, comImagem: false })).toBeCloseTo(3.36); // pro c/ áudio
  });

  it("retorna null para modelos cobrados por tokens (não inventa preço)", () => {
    expect(estimarCusto(get("bytedance/seedance-2.5"), { duracao: 5, audio: true, comImagem: false })).toBeNull();
  });

  it("ajusta duração para a mais próxima suportada", () => {
    expect(duracaoValida(get("google/veo-3.1-generate-001"), 30)).toBe(8);
  });

  it("menor custo coloca o mais barato compatível primeiro", () => {
    const r = rankearModelos(modelos, "custo", { duracao: 8, audio: true, comImagem: false, formato: "9:16" });
    const c = (i: number) => estimarCusto(r[i], { duracao: duracaoValida(r[i], 8), audio: true, comImagem: false }) ?? Infinity;
    expect(c(0)).toBeLessThanOrEqual(c(1));
    expect(r.every((m) => m.audio)).toBe(true);
  });

  it("com foto do produto, só sugere modelos que aceitam imagem", () => {
    const r = rankearModelos(modelos, "produto", { duracao: 5, audio: false, comImagem: true });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((m) => m.aceitaImagem)).toBe(true);
  });

  it("consistência de personagem prioriza reference-to-video", () => {
    expect(rankearModelos(modelos, "personagem", { duracao: 5, audio: false, comImagem: true })[0].aceitaReferencia).toBe(true);
  });
});
