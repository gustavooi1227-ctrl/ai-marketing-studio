import { useCallback, useEffect, useRef } from "react";
import { Link } from "react-router";
import { ArrowRight, Check, Clock } from "lucide-react";
import { CATEGORIAS, ESTILOS } from "@core/estilos";
import { botao } from "@/components/ui/button";
import { CINEMA } from "@/cinema/config";
import { useCinema, type Formato } from "@/cinema/useCinema";
import { cn } from "@/lib/utils";

// Janelas de cada cena no progresso da rolagem (0–1). O vídeo segue o mesmo progresso.
const CENAS = [
  { nome: "Impacto", de: -1, ate: 0.12 },
  { nome: "Produto", de: 0.16, ate: 0.38 },
  { nome: "Estilos", de: 0.42, ate: 0.62 },
  { nome: "Roteiro", de: 0.66, ate: 0.85 },
  { nome: "Anúncio", de: 0.89, ate: 2 },
];
const FADE = 0.045;
const ETAPAS = ["Gancho", "Problema", "Produto", "Resultado", "Chamada"];
const MARCADORES = ["Nome e foto", "Benefícios", "Público"];
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (x: number) => x * x * (3 - 2 * x);
const saida = (x: number) => 1 - Math.pow(1 - x, 3);

/** Título com revelação por máscara: cada linha sobe de dentro de um recorte. */
function Titulo({ linhas, className }: { linhas: string[]; className?: string }) {
  return (
    <h2 className={cn("font-display font-semibold tracking-[-0.045em] text-balance", className)}>
      {linhas.map((l, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em]">
          <span data-linha className="block will-change-transform">{l}</span>
        </span>
      ))}
    </h2>
  );
}

function Acoes({ centro }: { centro?: boolean }) {
  return (
    <div className={cn("flex flex-wrap gap-3", centro && "justify-center")}>
      <Link to="/app" className={botao({ tamanho: "g", className: "group" })}>
        Começar grátis <ArrowRight className="transition-transform group-hover:translate-x-1" />
      </Link>
      <Link to="/estilos" className={botao({ variante: "contorno", tamanho: "g", className: "border-white/25 bg-black/30 backdrop-blur" })}>
        Ver os {ESTILOS.length} estilos
      </Link>
    </div>
  );
}

// Conteúdo das cenas (o mesmo nas versões animada e estática).
const conteudo = [
  () => (
    <>
      <p className="mb-5 text-sm tracking-wide text-acento">Estúdio de anúncios em vídeo</p>
      <Titulo linhas={["Do produto", "ao anúncio."]} className="text-[clamp(3.2rem,7vw,7.5rem)] leading-[0.9]" />
      <p className="mt-6 max-w-md text-lg text-white/70 text-pretty">
        {ESTILOS.length} estilos de anúncio. Roteiro cena a cena, com falas, texto na tela e prompts para IA de vídeo.
      </p>
    </>
  ),
  () => (
    <>
      <Titulo linhas={["Tudo começa", "pelo seu produto."]} className="text-[clamp(2.4rem,6.5vw,5.5rem)] leading-[0.95]" />
      <p className="mt-5 max-w-sm text-white/70 text-pretty">Foto, benefícios, preço e público. Cada detalhe vira cena, fala e chamada.</p>
      <ul className="mt-6 flex flex-wrap gap-2">
        {MARCADORES.map((m) => <li key={m} data-marcador className="rounded-full border border-white/20 bg-black/40 px-3 py-1 text-xs backdrop-blur">{m}</li>)}
      </ul>
    </>
  ),
  () => (
    <>
      <p data-contador className="font-display text-[clamp(6rem,24vw,17rem)] leading-[0.8] font-semibold tracking-[-0.06em] text-acento tabular-nums">{ESTILOS.length}</p>
      <Titulo linhas={["estilos de anúncio."]} className="mt-3 text-[clamp(2rem,5vw,4rem)] leading-none" />
      <p className="mt-5 max-w-md text-white/70 text-pretty">{CATEGORIAS.length} categorias, de UGC a cinematográfico. Cada estilo com a sua ordem de cenas, duração e formato.</p>
    </>
  ),
  () => (
    <>
      <Titulo linhas={["Roteiro", "cena a cena."]} className="text-[clamp(2.4rem,6.5vw,5.5rem)] leading-[0.95]" />
      <ol className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {ETAPAS.map((e, i) => (
          <li key={e} data-etapa className="flex items-center gap-2 text-white/40 transition-colors duration-300 data-[ativa]:text-white">
            <span className="font-display text-xs text-acento tabular-nums">{String(i + 1).padStart(2, "0")}</span>{e}
          </li>
        ))}
      </ol>
    </>
  ),
  () => (
    <>
      <Titulo linhas={["Seu próximo anúncio", "começa aqui."]} className="text-[clamp(2.4rem,6.5vw,5.5rem)] leading-[0.95]" />
      <p className="mt-5 mb-8 max-w-sm text-white/70 text-pretty">Sem cadastro e sem cartão. Nesta versão, seus dados ficam no seu navegador.</p>
      <Acoes />
    </>
  ),
];

// Posição do texto de cada cena (o centro da tela é do vídeo).
const POSICAO = [
  "items-end pb-[19svh] md:items-center md:pb-0",
  "items-end pb-[8svh] md:pb-[12vh]",
  "items-center justify-center text-center [&_p]:mx-auto",
  "items-end pb-[7svh] md:pb-[9vh]",
  "items-end pb-[8svh] md:items-center md:pb-0",
];

type Elementos = { cenas: HTMLElement[]; linhas: HTMLElement[][]; marcadores: HTMLElement[]; etapas: HTMLElement[]; contador?: HTMLElement; barra?: HTMLElement; pontos: HTMLElement[]; camera?: HTMLElement; dica?: HTMLElement };

/** Aplica o progresso (0–1) aos elementos da sequência. Escreve estilos direto, sem re-render do React. */
function aplicarProgresso(e: Elementos | null, p: number, celular: boolean) {
    if (!e) return;
    const dist = celular ? 24 : 48;
    e.cenas.forEach((c, i) => {
      const { de, ate } = CENAS[i];
      const entra = clamp((p - (de - FADE)) / (FADE * 2));
      const sai = clamp(((ate + FADE) - p) / (FADE * 2));
      const vis = Math.min(entra, sai);
      c.style.opacity = String(suave(vis));
      c.style.transform = `translate3d(0,${((1 - saida(entra)) * dist - (1 - saida(sai)) * dist).toFixed(1)}px,0)`;
      c.style.visibility = vis <= 0.001 ? "hidden" : "visible";
      c.style.pointerEvents = vis > 0.6 ? "auto" : "none";
      e.linhas[i].forEach((l, n) => {
        const k = clamp((entra - n * 0.12) / 0.88);
        l.style.transform = `translate3d(0,${((1 - saida(k)) * 105).toFixed(1)}%,0)`;
      });
    });
    // marcadores aparecem junto com a varredura do vídeo
    e.marcadores.forEach((m, i) => { const k = clamp((p - (0.22 + i * 0.045)) / 0.04); m.style.opacity = String(k); m.style.transform = `translate3d(0,${(1 - k) * 10}px,0)`; });
    // contador de estilos acompanha o afastamento da câmera
    if (e.contador) e.contador.textContent = String(Math.round(saida(clamp((p - 0.4) / 0.12)) * ESTILOS.length));
    // etapas acendem com a agulha da linha do tempo
    e.etapas.forEach((el, i) => el.toggleAttribute("data-ativa", p >= 0.7 + i * 0.028));
    // câmera: aproximação inicial e empurrão final
    if (e.camera) {
      const z = 1 + 0.08 * (1 - saida(clamp(p / 0.15))) + 0.05 * suave(clamp((p - 0.9) / 0.1));
      e.camera.style.transform = `scale(${z.toFixed(4)}) translate3d(0,${(-p * 1.5).toFixed(2)}%,0)`;
    }
    if (e.dica) e.dica.style.opacity = String(1 - clamp(p / 0.04));
    if (e.barra) e.barra.style.transform = `scaleX(${p.toFixed(4)})`;
    const atual = CENAS.findIndex((c) => p >= c.de - FADE && p <= c.ate + FADE);
    e.pontos.forEach((pt, i) => pt.toggleAttribute("data-ativo", i === atual));
}

function SequenciaCinema({ cinema, els }: { cinema: ReturnType<typeof useCinema>; els: React.MutableRefObject<Elementos | null> }) {
  const palco = useRef<HTMLDivElement>(null);
  const { secao, video, estado } = cinema;

  useEffect(() => {
    const pal = palco.current!;
    const cenas = [...pal.querySelectorAll<HTMLElement>("[data-cena]")];
    els.current = {
      cenas,
      linhas: cenas.map((c) => [...c.querySelectorAll<HTMLElement>("[data-linha]")]),
      marcadores: [...pal.querySelectorAll<HTMLElement>("[data-marcador]")],
      etapas: [...pal.querySelectorAll<HTMLElement>("[data-etapa]")],
      contador: pal.querySelector<HTMLElement>("[data-contador]") ?? undefined,
      barra: pal.querySelector<HTMLElement>("[data-barra]") ?? undefined,
      pontos: [...pal.querySelectorAll<HTMLElement>("[data-ponto]")],
      camera: pal.querySelector<HTMLElement>("[data-camera]") ?? undefined,
      dica: pal.querySelector<HTMLElement>("[data-dica]") ?? undefined,
    };
    aplicarProgresso(els.current, 0, innerWidth < 768);
  }, [els]);

  const irPara = (i: number) => {
    const s = secao.current!;
    const topo = s.getBoundingClientRect().top + scrollY;
    const alvo = i === 0 ? 0 : (CENAS[i].de + 0.06) * (s.offsetHeight - innerHeight);
    scrollTo({ top: topo + alvo, behavior: "smooth" });
  };

  const f: Formato = estado.formato;
  return (
    <section ref={secao} aria-label="Apresentação" className="relative" style={{ height: `var(--altura-cinema)` }}>
      <style>{`:root{--altura-cinema:${CINEMA.altura.celular}}@media (min-width:768px){:root{--altura-cinema:${CINEMA.altura.desktop}}}`}</style>
      <div ref={palco} className="sticky top-0 h-svh overflow-hidden bg-[#070707]">
        <div data-camera className="absolute inset-0 origin-center will-change-transform">
          <video ref={video} key={f} muted playsInline preload="none" poster={CINEMA.cartaz[f]} aria-hidden tabIndex={-1}
            className="h-full w-full object-cover" />
        </div>
        {/* véus para leitura do texto + grão de filme */}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(7,7,7,.75),transparent_28%,transparent_62%,rgba(7,7,7,.9))]" />
        <div className="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(to_right,rgba(7,7,7,.8),transparent_45%)] md:block" />
        <div className="grao pointer-events-none absolute inset-0" />

        {conteudo.map((C, i) => (
          <div key={i} data-cena className={cn("absolute inset-0 flex px-6 md:px-[8vw]", POSICAO[i])} style={{ opacity: i === 0 ? 1 : 0 }}>
            <div className={cn("relative w-full max-w-3xl", i === 2 && "max-w-4xl")}>
              {/* sombra suave atrás do texto: leitura garantida sobre qualquer quadro do vídeo */}
              <div aria-hidden className="absolute -inset-x-[18%] -inset-y-[30%] -z-10 bg-[radial-gradient(closest-side,rgba(7,7,7,.72),transparent)]" />
              <C />
            </div>
          </div>
        ))}

        {/* convite para rolar */}
        <div data-dica className="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3 text-xs text-white/60">
          <span>Role para começar</span>
          <span className="relative h-10 w-px overflow-hidden bg-white/15"><span className="dica-linha absolute inset-x-0 top-0 h-4 bg-acento" /></span>
        </div>

        {/* progresso da experiência */}
        <div className="absolute inset-x-0 bottom-0 h-[2px] bg-white/10"><div data-barra className="h-full origin-left bg-acento" style={{ transform: "scaleX(0)" }} /></div>
        <nav aria-label="Cenas" className="absolute top-1/2 right-5 hidden -translate-y-1/2 flex-col gap-4 lg:flex">
          {CENAS.map((c, i) => (
            <button key={c.nome} type="button" data-ponto onClick={() => irPara(i)}
              className="group flex items-center justify-end gap-3 text-xs text-white/40 transition-colors hover:text-white data-[ativo]:text-white">
              <span className="translate-x-2 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100 group-data-[ativo]:translate-x-0 group-data-[ativo]:opacity-100">{c.nome}</span>
              <span className="size-1.5 rounded-full bg-current transition-transform group-data-[ativo]:scale-[1.8] group-data-[ativo]:bg-acento" />
            </button>
          ))}
        </nav>

        {!estado.pronto && (
          <div role="status" className="absolute right-5 bottom-5 rounded-full border border-white/10 bg-black/60 px-3 py-1.5 text-xs text-white/70 backdrop-blur">
            Carregando vídeo {Math.round(estado.carregado * 100)}%
          </div>
        )}
      </div>
    </section>
  );
}

/** Versão sem vídeo controlado (movimento reduzido, economia de dados, aparelho limitado ou falha). */
function SequenciaEstatica({ formato, motivo }: { formato: Formato; motivo?: string }) {
  return (
    <section aria-label="Apresentação">
      {conteudo.map((C, i) => (
        <div key={i} className={cn("relative flex min-h-svh overflow-hidden px-6 md:px-[8vw]", POSICAO[i])}>
          <img src={CINEMA.quadros[formato][i]} alt="" className="absolute inset-0 h-full w-full object-cover" loading={i ? "lazy" : "eager"} />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(7,7,7,.7),transparent_30%,transparent_60%,rgba(7,7,7,.9))]" />
          <div data-revelar className={cn("relative w-full max-w-3xl", i === 2 && "max-w-4xl")}><C /></div>
        </div>
      ))}
      {motivo && <p className="px-6 py-3 text-center text-xs text-suave">Versão sem animação ({motivo}).</p>}
    </section>
  );
}

function useRevelar() {
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.setAttribute("data-visivel", ""), io.unobserve(e.target))), { rootMargin: "0px 0px -12% 0px" });
    document.querySelectorAll("[data-revelar]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  });
}

// Status real do produto. Atualizar a cada fase entregue.
const hoje = ["Biblioteca de estilos com busca e favoritos", "Cadastro de produtos e personagens com foto", "Roteiro modelo por estilo, com prévia da montagem", "Funciona no celular e pode ser instalado (PWA)"];
const construcao = ["Contas, login e sincronização entre aparelhos", "Roteiros escritos por IA", "Geração de imagens e vídeos com IA", "Editor, legendas, narração e campanhas"];

export default function Inicio() {
  const els = useRef<Elementos | null>(null);
  const aplicar = useCallback((p: number, celular: boolean) => aplicarProgresso(els.current, p, celular), []);
  const cinema = useCinema(aplicar);
  const { estado } = cinema;
  useRevelar();
  const passos = [
    ["Cadastre o produto", "Nome, benefícios, preço, público e uma foto de referência."],
    ["Escolha o estilo", `${ESTILOS.length} estilos em ${CATEGORIAS.length} categorias, cada um com sua estrutura de cenas.`],
    ["Receba o roteiro", "Visual, fala, texto na tela e prompt em inglês para IA de vídeo, cena por cena."],
  ];
  const metade = Math.ceil(CATEGORIAS.length / 2);
  const fileiras = [CATEGORIAS.slice(0, metade), CATEGORIAS.slice(metade)];
  return (
    <>
      {estado.modo === "cinema" ? <SequenciaCinema cinema={cinema} els={els} /> : <SequenciaEstatica formato={estado.formato} motivo={estado.motivo} />}

      <section className="mx-auto max-w-6xl px-6 py-28 md:py-40">
        <p data-revelar className="text-sm text-acento">Como funciona</p>
        <h2 data-revelar className="font-display mt-3 max-w-3xl text-[clamp(2.2rem,5vw,4rem)] leading-[0.95] font-semibold tracking-[-0.04em]">Três passos. Nenhuma tela em branco.</h2>
        <div className="mt-16 grid gap-10 md:grid-cols-3">
          {passos.map(([t, d], i) => (
            <article key={t} data-revelar style={{ transitionDelay: `${i * 120}ms` }}>
              <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-linha bg-grafite">
                <img src={CINEMA.quadros.paisagem[i + 1]} alt="" loading="lazy" className="h-full w-full scale-[1.35] object-cover transition-transform duration-700 hover:scale-[1.45]" />
              </div>
              <h3 className="mt-5 text-lg font-medium">{t}</h3>
              <p className="mt-2 text-sm text-suave">{d}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="overflow-hidden border-y border-linha py-14" aria-label={`${CATEGORIAS.length} categorias`}>
        {fileiras.map((f, n) => (
          <div key={n} className={cn("faixa flex w-max gap-3 py-1.5", n && "faixa-reversa")}>
            {[...f, ...f].map((c, i) => (
              <Link key={i} to={`/estilos#${encodeURIComponent(c.nome)}`} tabIndex={i >= f.length ? -1 : 0} aria-hidden={i >= f.length || undefined}
                className="rounded-full border border-linha px-5 py-2.5 text-sm whitespace-nowrap transition-colors hover:border-acento hover:text-acento">
                {c.emoji} {c.nome} <span className="text-suave">· {c.total}</span>
              </Link>
            ))}
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-6 py-28">
        <h2 data-revelar className="font-display text-[clamp(2rem,4vw,3.2rem)] leading-none font-semibold tracking-[-0.04em]">O que já funciona</h2>
        <p data-revelar className="mt-3 text-suave">Sem promessa escondida: o que ainda não está pronto aparece como “em construção”.</p>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <div data-revelar className="rounded-3xl border border-linha bg-grafite p-8">
            <h3 className="font-medium">Disponível hoje</h3>
            <ul className="mt-5 space-y-3 text-sm">{hoje.map((t) => <li key={t} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-acento" aria-hidden />{t}</li>)}</ul>
          </div>
          <div data-revelar style={{ transitionDelay: "120ms" }} className="rounded-3xl border border-linha p-8">
            <h3 className="font-medium">Em construção</h3>
            <ul className="mt-5 space-y-3 text-sm text-suave">{construcao.map((t) => <li key={t} className="flex gap-2"><Clock className="mt-0.5 size-4 shrink-0" aria-hidden />{t}</li>)}</ul>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden">
        <img src={CINEMA.quadros.paisagem[4]} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#0a0a0a_30%,transparent)]" />
        <div data-revelar className="relative mx-auto max-w-6xl px-6 py-32 md:py-44">
          <h2 className="font-display max-w-2xl text-[clamp(2.4rem,6vw,5rem)] leading-[0.92] font-semibold tracking-[-0.045em]">Comece pelo primeiro roteiro.</h2>
          <p className="mt-4 mb-10 text-suave">Leva poucos minutos: produto, estilo e pronto.</p>
          <Acoes />
        </div>
      </section>
    </>
  );
}
