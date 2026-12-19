"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLista, type Personagem, type Produto, type Roteiro, type VideoGerado } from "@/lib/store";
import { ESTILOS, CATEGORIAS } from "@/data/estilos";

export default function Home() {
  const pers = useLista<Personagem>("personagens").itens;
  const prods = useLista<Produto>("produtos").itens;
  const rots = useLista<Roteiro>("roteiros").itens;
  const vids = useLista<VideoGerado>("videos").itens;
  const [semDiagnostico, setSemDiagnostico] = useState(false);
  useEffect(() => setSemDiagnostico(!localStorage.getItem("diagnosticoFeito")), []);
  const passos = [
    { href: "/produtos", t: "1. Cadastre o produto", d: "Envie a foto e descreva o que você vende.", ok: prods.length > 0 },
    { href: "/personagens", t: "2. Crie um personagem", d: "Aparência, roupa, voz e personalidade fixas.", ok: pers.length > 0 },
    { href: "/estilos", t: "3. Escolha um estilo", d: `${ESTILOS.length} estilos em ${CATEGORIAS.length} categorias.`, ok: rots.length > 0 },
    { href: "/video", t: "4. Gere o vídeo", d: "Modelos oficiais: Veo, Kling, Seedance, Wan, MiniMax, HeyGen...", ok: vids.length > 0 },
  ];
  return (
    <div>
      {semDiagnostico && (
        <Link href="/hardware" className="card mb-4 flex items-center justify-between gap-3 border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/15">
          <div><b>🖥️ Primeira vez aqui?</b> <span className="text-sm text-white/70">Faça o diagnóstico do seu computador para usar modelos gratuitos locais. Nada é instalado sem autorização.</span></div>
          <span className="btn whitespace-nowrap">Diagnosticar</span>
        </Link>
      )}
      <div className="card mb-6 bg-gradient-to-br from-fuchsia-600/20 to-violet-600/10">
        <h1 className="text-3xl font-bold md:text-4xl">Crie vídeos de marketing que vendem 🚀</h1>
        <p className="mt-2 max-w-2xl text-white/60">Roteiro com IA, personagem consistente, foto do seu produto e {ESTILOS.length} estilos prontos. Escolha a IA de vídeo e gere em minutos.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/roteiro" className="btn">📝 Criar roteiro</Link>
          <Link href="/video" className="btn-ghost">🎥 Vídeo por prompt</Link>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        {passos.map((p) => (
          <Link key={p.href} href={p.href} className="card hover:border-fuchsia-500/50">
            <div className="flex items-center justify-between font-semibold">{p.t}{p.ok && <span>✅</span>}</div>
            <p className="mt-1 text-sm text-white/50">{p.d}</p>
          </Link>
        ))}
      </div>
      <h2 className="mb-3 mt-8 font-semibold">Categorias de estilos</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {CATEGORIAS.map((c) => (
          <Link key={c.nome} href={`/estilos?cat=${encodeURIComponent(c.nome)}`} className="card p-4 hover:border-fuchsia-500/50">
            <div className="text-2xl">{c.emoji}</div>
            <div className="mt-1 text-sm font-medium">{c.nome}</div>
            <div className="text-xs text-white/40">{c.total} estilos</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
