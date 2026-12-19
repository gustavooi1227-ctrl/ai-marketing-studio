import { useState } from "react";
import { Camera, X } from "lucide-react";
import { lerImagem } from "@/lib/store";

export function FotoUpload({ valor, onChange, texto }: { valor?: string; onChange: (v?: string) => void; texto: string }) {
  const [erro, setErro] = useState("");
  return (
    <div>
      <div className="relative">
        <label className="flex aspect-square w-full cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-dashed border-linha bg-fundo text-sm text-suave hover:border-suave">
          {valor ? <img src={valor} alt="Foto escolhida" className="size-full object-cover" /> : <><Camera className="size-6" aria-hidden />{texto}</>}
          <input type="file" accept="image/*" className="sr-only" aria-label={texto}
            onChange={async (e) => {
              const f = e.target.files?.[0]; e.target.value = "";
              if (!f) return;
              try { setErro(""); onChange(await lerImagem(f)); } catch (x) { setErro((x as Error).message); }
            }} />
        </label>
        {valor && (
          <button type="button" onClick={() => onChange(undefined)} aria-label="Remover foto"
            className="absolute top-2 right-2 rounded-full bg-fundo/80 p-1.5 hover:bg-fundo"><X className="size-4" /></button>
        )}
      </div>
      {erro && <p role="alert" className="mt-2 text-xs text-red-400">{erro}</p>}
    </div>
  );
}
