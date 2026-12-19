import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";

type Pedido = { titulo: string; texto?: string; acao: string; perigo?: boolean; resolver: (ok: boolean) => void };
const Ctx = createContext<(p: Omit<Pedido, "resolver">) => Promise<boolean>>(async () => false);

/** Caixa de confirmação própria (window.confirm é bloqueado em alguns navegadores e frames). */
export function ProvedorConfirmar({ children }: { children: React.ReactNode }) {
  const [p, setP] = useState<Pedido | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const pedir = useCallback((x: Omit<Pedido, "resolver">) => new Promise<boolean>((resolver) => setP({ ...x, resolver })), []);
  useEffect(() => { if (p) ref.current?.showModal(); }, [p]);
  const fechar = (ok: boolean) => { p?.resolver(ok); ref.current?.close(); setP(null); };
  return (
    <Ctx.Provider value={pedir}>
      {children}
      {p && (
        <dialog ref={ref} onCancel={(e) => { e.preventDefault(); fechar(false); }} aria-labelledby="confirmar-titulo"
          className="m-auto w-[min(92vw,420px)] rounded-2xl border border-linha bg-grafite p-6 text-texto backdrop:bg-black/70">
          <h2 id="confirmar-titulo" className="text-lg font-medium">{p.titulo}</h2>
          {p.texto && <p className="mt-2 text-sm text-suave">{p.texto}</p>}
          <div className="mt-6 flex justify-end gap-2">
            <Button variante="contorno" onClick={() => fechar(false)} autoFocus>Cancelar</Button>
            <Button variante={p.perigo ? "claro" : "primario"} className={p.perigo ? "bg-red-500 text-white hover:bg-red-500/85" : ""} onClick={() => fechar(true)}>{p.acao}</Button>
          </div>
        </dialog>
      )}
    </Ctx.Provider>
  );
}
export const useConfirmar = () => useContext(Ctx);
