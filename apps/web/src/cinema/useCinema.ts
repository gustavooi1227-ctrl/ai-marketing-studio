// Motor do vídeo controlado pela rolagem.
// - Um único laço requestAnimationFrame, ligado só enquanto a sequência está na tela (IntersectionObserver).
// - Progresso suavizado (lerp) para a câmera "deslizar"; funciona descendo e subindo.
// - Só pede um novo quadro ao vídeo quando o anterior terminou (sem fila de "seeks") e quando a mudança é visível.
// - O vídeo é baixado inteiro como blob antes de ser usado: a busca de quadros fica instantânea em qualquer navegador (inclusive iPhone).
import { useEffect, useRef, useState } from "react";
import { CINEMA } from "./config";

export type Formato = "paisagem" | "retrato";
export type Modo = "cinema" | "estatico";
export type Estado = { modo: Modo; formato: Formato; carregado: number; pronto: boolean; motivo?: string };

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

function preferenciaEstatica(): string | undefined {
  if (typeof window === "undefined") return "sem janela";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return "movimento reduzido";
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return "economia de dados";
  if ((nav.deviceMemory ?? 8) <= 1 && (nav.hardwareConcurrency ?? 8) <= 2) return "aparelho limitado";
  return undefined;
}

export function useCinema(aplicar: (p: number, celular: boolean) => void) {
  const secao = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [estado, setEstado] = useState<Estado>(() => {
    const motivo = preferenciaEstatica();
    const formato: Formato = typeof window !== "undefined" && matchMedia("(max-aspect-ratio: 1/1)").matches ? "retrato" : "paisagem";
    return { modo: motivo ? "estatico" : "cinema", formato, carregado: 0, pronto: false, motivo };
  });
  const aplicarRef = useRef(aplicar);
  aplicarRef.current = aplicar;

  // Troca de orientação escolhe o vídeo certo (celular deitado, tablet girado).
  useEffect(() => {
    const mq = matchMedia("(max-aspect-ratio: 1/1)");
    const f = () => setEstado((e) => ({ ...e, formato: mq.matches ? "retrato" : "paisagem", pronto: false, carregado: 0 }));
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);

  // Carregamento do vídeo com progresso real (bytes recebidos).
  useEffect(() => {
    if (estado.modo !== "cinema") return;
    const ctrl = new AbortController();
    let url = "";
    const limite = setTimeout(() => ctrl.abort("tempo"), CINEMA.tempoLimiteCarregamentoMs);
    (async () => {
      const r = await fetch(CINEMA.video[estado.formato], { signal: ctrl.signal });
      if (!r.ok || !r.body) throw new Error(`vídeo indisponível (${r.status})`);
      const total = Number(r.headers.get("content-length")) || 0;
      const leitor = r.body.getReader();
      const partes: Uint8Array[] = [];
      let recebido = 0;
      for (;;) {
        const { done, value } = await leitor.read();
        if (done) break;
        partes.push(value); recebido += value.length;
        if (total) setEstado((e) => ({ ...e, carregado: recebido / total }));
      }
      url = URL.createObjectURL(new Blob(partes as BlobPart[], { type: "video/mp4" }));
      const v = video.current;
      if (!v) return;
      v.src = url;
      await new Promise<void>((ok, falha) => {
        v.addEventListener("loadeddata", () => ok(), { once: true });
        v.addEventListener("error", () => falha(new Error("o navegador não reproduz este vídeo")), { once: true });
      });
      clearTimeout(limite);
      setEstado((e) => ({ ...e, carregado: 1, pronto: true }));
    })().catch((e) => {
      clearTimeout(limite);
      if (ctrl.signal.aborted && ctrl.signal.reason !== "tempo") return;
      setEstado((s) => ({ ...s, modo: "estatico", motivo: ctrl.signal.reason === "tempo" ? "vídeo demorou para carregar" : String(e?.message ?? e) }));
    });
    return () => { ctrl.abort("troca"); clearTimeout(limite); if (url) URL.revokeObjectURL(url); };
  }, [estado.modo, estado.formato]);

  // Laço de sincronização.
  useEffect(() => {
    if (estado.modo !== "cinema") return;
    const s = secao.current;
    if (!s) return;
    const celular = matchMedia("(pointer: coarse)").matches || innerWidth < 768;
    const k = celular ? CINEMA.suavizacao.celular : CINEMA.suavizacao.desktop;
    let atual = -1, visivel = false, id = 0;

    const progresso = () => {
      const r = s.getBoundingClientRect();
      return clamp(-r.top / Math.max(1, r.height - innerHeight));
    };
    const quadro = () => {
      const alvo = progresso();
      atual = atual < 0 ? alvo : atual + (alvo - atual) * k;
      if (Math.abs(alvo - atual) < 0.0004) atual = alvo;
      aplicarRef.current(atual, celular);
      const v = video.current;
      if (v && v.readyState >= 1 && v.duration && !v.seeking) {
        const t = atual * (v.duration - 0.05);
        if (Math.abs(v.currentTime - t) > 1 / 60) v.currentTime = t;
      }
      // continua enquanto visível ou enquanto a câmera ainda está chegando
      id = visivel || atual !== alvo ? requestAnimationFrame(quadro) : 0;
    };
    const ligar = () => { if (!id) id = requestAnimationFrame(quadro); };
    const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) ligar(); });
    io.observe(s);
    // rolagem só "acorda" o laço; não faz trabalho pesado
    const acordar = () => ligar();
    addEventListener("scroll", acordar, { passive: true });
    addEventListener("resize", acordar);
    ligar();
    return () => { io.disconnect(); removeEventListener("scroll", acordar); removeEventListener("resize", acordar); cancelAnimationFrame(id); };
  }, [estado.modo, estado.pronto]);

  return { secao, video, estado };
}
