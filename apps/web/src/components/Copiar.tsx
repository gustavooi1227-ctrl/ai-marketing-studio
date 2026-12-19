import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "./ui/button";

export function Copiar({ texto, rotulo = "Copiar", tamanho = "p" }: { texto: string; rotulo?: string; tamanho?: "p" | "m" }) {
  const [ok, setOk] = useState<boolean | null>(null);
  return (
    <Button variante="contorno" tamanho={tamanho} onClick={async () => {
      try { await navigator.clipboard.writeText(texto); setOk(true); } catch { setOk(false); }
      setTimeout(() => setOk(null), 2000);
    }}>
      {ok ? <Check /> : <Copy />}<span aria-live="polite">{ok === null ? rotulo : ok ? "Copiado" : "Não foi possível copiar"}</span>
    </Button>
  );
}
