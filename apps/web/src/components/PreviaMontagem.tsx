import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { duracaoDaCena, type RoteiroGerado } from "@core/roteiro";
import { Button } from "./ui/button";

const PROPORCAO: Record<string, string> = { "9:16": "9 / 16", "16:9": "16 / 9", "1:1": "1 / 1", "4:5": "4 / 5" };

/** Prévia em cartões, igual ao que o agente local monta com FFmpeg. Não é vídeo gerado por IA. */
export function PreviaMontagem({ roteiro, formato }: { roteiro: RoteiroGerado; formato: string }) {
  const tempos = useMemo(() => roteiro.cenas.map((c) => duracaoDaCena(c.tempo)), [roteiro]);
  const total = tempos.reduce((a, b) => a + b, 0);
  const [t, setT] = useState(0);
  const [tocando, setTocando] = useState(false);
  const inicio = useRef(0);
  useEffect(() => { setT(0); setTocando(false); }, [roteiro]);
  useEffect(() => {
    if (!tocando) return;
    inicio.current = performance.now() - t * 1000;
    let id = 0;
    const passo = () => {
      const agora = (performance.now() - inicio.current) / 1000;
      if (agora >= total) { setT(total); setTocando(false); return; }
      setT(agora); id = requestAnimationFrame(passo);
    };
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, [tocando]); // eslint-disable-line react-hooks/exhaustive-deps
  let acumulado = 0, i = 0;
  for (; i < tempos.length - 1 && t >= acumulado + tempos[i]; i++) acumulado += tempos[i];
  const cena = roteiro.cenas[i];
  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,240px)_1fr] sm:items-start">
      <div className="relative mx-auto w-full max-w-[240px] overflow-hidden rounded-xl border border-linha bg-fundo" style={{ aspectRatio: PROPORCAO[formato] ?? "9 / 16" }} aria-live="polite">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-acento" />
        <p className="absolute inset-x-3 top-[16%] text-center text-lg leading-tight font-bold text-acento">{cena.texto_tela}</p>
        <p className="absolute inset-x-4 top-[52%] text-center text-xs leading-snug font-semibold">{cena.fala}</p>
        {cena.camadas?.some((c) => /^(Preço|Selo|Contador|Logo)/.test(c)) && (
          <div className="absolute inset-x-2 bottom-4 flex flex-wrap justify-center gap-1">
            {cena.camadas.filter((c) => /^(Preço|Selo|Contador|Logo)/.test(c)).map((c) => (
              <span key={c} className="rounded bg-acento px-1.5 py-0.5 text-[9px] leading-tight font-bold text-fundo">{c.replace(/^(Preço|Selo|Contador): /, "")}</span>
            ))}
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-1 bg-grafite-2"><div className="h-full bg-texto" style={{ width: `${(t / total) * 100}%` }} /></div>
      </div>
      <div className="space-y-3 text-sm">
        <p className="text-suave">Cena {i + 1} de {roteiro.cenas.length} · {t.toFixed(1)}s de {total}s</p>
        <div className="flex gap-2">
          <Button tamanho="p" onClick={() => { if (t >= total) setT(0); setTocando((x) => !x); }}>{tocando ? <><Pause /> Pausar</> : <><Play /> Reproduzir</>}</Button>
          <Button tamanho="p" variante="contorno" onClick={() => { setTocando(false); setT(0); }}><RotateCcw /> Recomeçar</Button>
        </div>
        <p className="text-xs text-suave">Prévia da montagem audiovisual: cartões com texto e fala, sem IA. O arquivo MP4 é montado pelo agente local no seu PC, com FFmpeg, depois que as contas estiverem ativas.</p>
      </div>
    </div>
  );
}
