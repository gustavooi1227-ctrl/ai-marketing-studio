"use client";
import { lerImagem } from "@/lib/store";

export default function FotoUpload({ valor, onChange, texto = "Enviar foto" }: { valor?: string; onChange: (v?: string) => void; texto?: string }) {
  return (
    <label className="flex aspect-square w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-white/20 bg-black/30 text-sm text-white/50 hover:border-fuchsia-500">
      {valor ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={valor} alt="" className="h-full w-full object-cover" />
      ) : (<><span className="text-3xl">📷</span>{texto}</>)}
      <input type="file" accept="image/*" className="hidden"
        onChange={async (e) => { const f = e.target.files?.[0]; if (f) onChange(await lerImagem(f)); }} />
    </label>
  );
}
