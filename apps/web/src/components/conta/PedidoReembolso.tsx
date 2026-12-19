// Formulário de reembolso: o cliente aponta onde está o erro em até 100 caracteres.
import { useId, useState } from "react";
import { MOTIVO_MAX, MOTIVO_MIN, normalizarMotivo, problemaNoMotivo } from "@core/reembolso";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PedidoReembolso({ enviar, aoCancelar }: { enviar: (motivo: string) => Promise<void>; aoCancelar: () => void }) {
  const id = useId();
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const n = [...normalizarMotivo(texto)].length;
  return (
    <form className="mt-3 w-full rounded-xl border border-linha bg-fundo p-4" onSubmit={async (e) => {
      e.preventDefault();
      const p = problemaNoMotivo(texto);
      if (p) { setErro(p); return; }
      setEnviando(true); setErro("");
      try { await enviar(normalizarMotivo(texto)); } catch (x) { setErro((x as Error).message); } finally { setEnviando(false); }
    }}>
      <label htmlFor={id} className="text-sm font-medium">Onde está o erro?</label>
      <p className="mt-0.5 text-xs text-suave">Diga a cena e o que saiu errado. Vamos analisar e, se o erro for confirmado, devolvemos os créditos.</p>
      <textarea id={id} value={texto} onChange={(e) => { setTexto(e.target.value); setErro(""); }} rows={2}
        maxLength={MOTIVO_MAX + 20} placeholder="Ex.: Cena 3: o preço aparece cortado na tela"
        className="mt-2 w-full resize-none rounded-lg border border-linha bg-grafite px-3 py-2 text-sm outline-none focus:border-acento/60" aria-describedby={`${id}-c`} />
      <div className="mt-1 flex items-center justify-between gap-2 text-xs">
        <span role="alert" className="text-red-400">{erro}</span>
        <span id={`${id}-c`} className={cn("tabular-nums", n > MOTIVO_MAX ? "text-red-400" : n >= MOTIVO_MIN ? "text-acento" : "text-suave")}>{n}/{MOTIVO_MAX}</span>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <Button tamanho="p" variante="contorno" onClick={aoCancelar}>Cancelar</Button>
        <Button tamanho="p" type="submit" disabled={enviando || n < MOTIVO_MIN || n > MOTIVO_MAX}>{enviando ? "Enviando…" : "Pedir reembolso"}</Button>
      </div>
    </form>
  );
}
