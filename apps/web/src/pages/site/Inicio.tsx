import { Link } from "react-router";
import { ArrowRight, Check, Clock } from "lucide-react";
import { CATEGORIAS, ESTILOS } from "@core/estilos";
import { botao } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const passos = [
  ["Cadastre o produto", "Nome, benefícios, preço, público e uma foto de referência."],
  ["Escolha o estilo", `${ESTILOS.length} estilos de anúncio em ${CATEGORIAS.length} categorias, cada um com sua estrutura de cenas.`],
  ["Receba o roteiro", "Cena a cena: visual, fala, texto na tela e prompt em inglês para IA de vídeo."],
];

// Status real do produto. Atualizar a cada fase entregue.
const hoje = ["Biblioteca de estilos com busca e favoritos", "Cadastro de produtos e personagens com foto", "Roteiro modelo por estilo, pronto para copiar", "Funciona no celular e pode ser instalado (PWA)"];
const construcao = ["Contas, login e sincronização entre aparelhos", "Roteiros escritos por IA", "Geração de imagens e vídeos com IA", "Editor, legendas, narração e campanhas"];

export default function Inicio() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-5 pt-20 pb-16 md:pt-28">
        <p className="mb-5 text-sm text-acento">Para lojas, criadores e agências</p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance md:text-6xl">
          Anúncios em vídeo para o seu produto, do roteiro ao prompt.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-suave text-pretty">
          Escolha entre {ESTILOS.length} estilos de anúncio e receba o roteiro cena a cena, com falas, texto na tela e prompts prontos para IA de vídeo.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link to="/app" className={botao({ tamanho: "g" })}>Começar grátis <ArrowRight /></Link>
          <Link to="/estilos" className={botao({ variante: "contorno", tamanho: "g" })}>Ver os {ESTILOS.length} estilos</Link>
        </div>
        <p className="mt-4 text-xs text-suave">Sem cadastro e sem cartão. Nesta versão, seus dados ficam no seu navegador.</p>
      </section>

      <section className="border-y border-linha bg-grafite/50">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-3">
          {passos.map(([t, d], i) => (
            <div key={t}>
              <span className="font-mono text-sm text-acento">0{i + 1}</span>
              <h2 className="mt-2 text-lg font-medium">{t}</h2>
              <p className="mt-2 text-sm text-suave">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">{CATEGORIAS.length} categorias de anúncio</h2>
        <p className="mt-2 text-suave">Cada estilo traz a ordem das cenas, a duração sugerida e o formato.</p>
        <div className="mt-8 flex flex-wrap gap-2">
          {CATEGORIAS.map((c) => (
            <Link key={c.nome} to={`/estilos#${encodeURIComponent(c.nome)}`} className="rounded-full border border-linha px-4 py-2 text-sm hover:border-suave">
              {c.emoji} {c.nome} <span className="text-suave">· {c.total}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">O que já funciona</h2>
        <p className="mt-2 text-suave">Sem promessa escondida: o que ainda não está pronto aparece como “em construção”.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Card>
            <h3 className="font-medium">Disponível hoje</h3>
            <ul className="mt-4 space-y-3 text-sm">
              {hoje.map((t) => <li key={t} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-acento" aria-hidden />{t}</li>)}
            </ul>
          </Card>
          <Card>
            <h3 className="font-medium">Em construção</h3>
            <ul className="mt-4 space-y-3 text-sm text-suave">
              {construcao.map((t) => <li key={t} className="flex gap-2"><Clock className="mt-0.5 size-4 shrink-0" aria-hidden />{t}</li>)}
            </ul>
          </Card>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-24">
        <div className="rounded-3xl border border-linha bg-grafite px-6 py-14 text-center">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Comece pelo primeiro roteiro.</h2>
          <p className="mt-2 text-suave">Leva poucos minutos: produto, estilo e pronto.</p>
          <Link to="/app/produtos" className={botao({ tamanho: "g", className: "mt-8" })}>Cadastrar meu produto <ArrowRight /></Link>
        </div>
      </section>
    </>
  );
}
