import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Layers, Music, Save, SlidersHorizontal, X } from "lucide-react";
import { ESTILOS } from "@core/estilos";
import { DURACOES, OBJETIVOS, TONS, roteiroComoTexto, roteiroModelo, type RoteiroGerado } from "@core/roteiro";
import { SEM_PERSONALIZACAO, deParams, estruturaFinal, paraParams, resumo, type Personalizacao } from "@core/personalizacao";
import { Titulo } from "@/components/Titulo";
import { Copiar } from "@/components/Copiar";
import { PreviaMontagem } from "@/components/PreviaMontagem";
import { Card } from "@/components/ui/card";
import { Button, botao } from "@/components/ui/button";
import { Campo, Input, Select, Textarea } from "@/components/ui/campo";
import { descreverPersonagem, uid, useLista, type Personagem, type Produto, type Roteiro } from "@/lib/store";

export default function RoteiroPage() {
  const [params] = useSearchParams();
  const inicial = ESTILOS.find((e) => e.id === params.get("estilo")) ?? ESTILOS[0];
  const produtos = useLista<Produto>("produtos").itens;
  const personagens = useLista<Personagem>("personagens").itens;
  const { adicionar } = useLista<Roteiro>("roteiros");
  const [estiloId, setEstiloId] = useState(inicial.id);
  const [busca, setBusca] = useState("");
  const [produtoId, setProdutoId] = useState("");
  const [personagemId, setPersonagemId] = useState("");
  const [duracao, setDuracao] = useState(inicial.duracao);
  const [tom, setTom] = useState(TONS[0]);
  const [objetivo, setObjetivo] = useState(OBJETIVOS[0]);
  const [extra, setExtra] = useState("");
  const [res, setRes] = useState<RoteiroGerado | null>(null);
  const [salvoId, setSalvoId] = useState("");
  const [pers, setPers] = useState<Personalizacao>(() => deParams(inicial, params));

  const estilo = ESTILOS.find((e) => e.id === estiloId)!;
  const personalizado = pers.remover.length > 0 || pers.extras.length > 0;
  const etapas = estruturaFinal(estilo, pers);
  const filtrados = useMemo(() => {
    const q = busca.toLowerCase();
    const l = ESTILOS.filter((e) => `${e.nome} ${e.categoria}`.toLowerCase().includes(q));
    return l.some((e) => e.id === estiloId) ? l : [estilo, ...l];
  }, [busca, estiloId, estilo]);
  const produto = produtos.find((p) => p.id === produtoId);
  const personagem = personagens.find((p) => p.id === personagemId);
  const duracoes = DURACOES.includes(duracao) ? DURACOES : [...DURACOES, duracao].sort((a, b) => a - b);

  function gerar() {
    setSalvoId("");
    setRes(roteiroModelo({ estiloId, duracao, tom, objetivo, extra, produto, personagem: descreverPersonagem(personagem), personalizacao: pers }));
  }

  return (
    <div>
      <Titulo titulo="Criar roteiro" sub="Monte o roteiro cena a cena seguindo a estrutura do estilo." />
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <Card className="space-y-4 self-start">
          <Campo rotulo="Estilo">{(id) => (
            <>
              <Input placeholder="Filtrar estilos…" aria-label="Filtrar estilos" value={busca} onChange={(e) => setBusca(e.target.value)} className="mb-2" />
              <Select id={id} value={estiloId} onChange={(e) => { setEstiloId(e.target.value); setPers(SEM_PERSONALIZACAO); setDuracao(ESTILOS.find((x) => x.id === e.target.value)!.duracao); }}>
                {filtrados.map((e) => <option key={e.id} value={e.id}>{e.nome} — {e.categoria}</option>)}
              </Select>
            </>
          )}</Campo>
          <p className="text-xs text-suave">{estilo.descricao}<br />Cenas: {etapas.join(" → ")}</p>
          <div className={personalizado ? "rounded-lg border border-acento/40 bg-acento/5 p-3 text-xs" : "text-xs"}>
            {personalizado && <p className="mb-2"><b className="text-acento">Personalizado:</b> {resumo(estilo, pers)}</p>}
            <div className="flex flex-wrap gap-2">
              <Link to={`/app/estilos?${new URLSearchParams({ ver: estilo.id, ...paraParams(pers) })}`} className={botao({ variante: "contorno", tamanho: "p" })}><SlidersHorizontal /> {personalizado ? "Alterar escolhas" : "Personalizar cenas e elementos"}</Link>
              {personalizado && <Button tamanho="p" variante="fantasma" onClick={() => setPers(SEM_PERSONALIZACAO)}><X /> Voltar ao original</Button>}
            </div>
          </div>
          <Campo rotulo="Produto">{(id) => (
            <Select id={id} value={produtoId} onChange={(e) => setProdutoId(e.target.value)}>
              <option value="">Sem produto cadastrado</option>
              {produtos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </Select>
          )}</Campo>
          {!produtos.length && <Link to="/app/produtos" className="text-xs text-acento underline">Cadastrar um produto</Link>}
          <Campo rotulo="Personagem">{(id) => (
            <Select id={id} value={personagemId} onChange={(e) => setPersonagemId(e.target.value)}>
              <option value="">Sem personagem (narrador)</option>
              {personagens.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </Select>
          )}</Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Duração">{(id) => <Select id={id} value={duracao} onChange={(e) => setDuracao(+e.target.value)}>{duracoes.map((d) => <option key={d} value={d}>{d} segundos</option>)}</Select>}</Campo>
            <Campo rotulo="Tom">{(id) => <Select id={id} value={tom} onChange={(e) => setTom(e.target.value)}>{TONS.map((t) => <option key={t}>{t}</option>)}</Select>}</Campo>
            <Campo rotulo="Objetivo" className="col-span-2">{(id) => <Select id={id} value={objetivo} onChange={(e) => setObjetivo(e.target.value)}>{OBJETIVOS.map((t) => <option key={t}>{t}</option>)}</Select>}</Campo>
          </div>
          <Campo rotulo="Anotações (ficam salvas com o roteiro)">{(id) => <Textarea id={id} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Ex.: frete grátis, cupom VERAO10…" />}</Campo>
          <Button className="w-full" onClick={gerar}>Gerar roteiro modelo</Button>
          <p className="text-xs text-suave">O roteiro modelo é montado por regras, sem IA, e é gratuito. A escrita por IA está em construção.</p>
        </Card>

        <div className="min-w-0">
          {!res ? <Card className="text-center text-sm text-suave">O roteiro aparece aqui.</Card> : (
            <div className="space-y-4">
              {res.aviso && <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">{res.aviso}</p>}
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-semibold">{res.titulo}</h2>
                  <div className="flex gap-2">
                    <Copiar texto={roteiroComoTexto(res)} rotulo="Copiar roteiro" />
                    <Button tamanho="p" disabled={!!salvoId} onClick={() => {
                      const id = uid();
                      if (adicionar({ ...res, id, criadoEm: Date.now(), estiloId, produtoId, personagemId, duracao, legenda: extra ? `${res.legenda}\n\n${extra}` : res.legenda })) setSalvoId(id);
                    }}><Save />{salvoId ? "Salvo na biblioteca" : "Salvar"}</Button>
                  </div>
                </div>
                <p className="mt-3 text-sm"><b className="text-acento">Gancho:</b> {res.gancho}</p>
              </Card>
              <Card>
                <h3 className="mb-4 font-medium">Prévia da montagem</h3>
                <PreviaMontagem roteiro={res} formato={estilo.formato} />
              </Card>
              {res.cenas.map((c, i) => (
                <Card key={i}>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-grafite-2 px-3 py-1 text-xs">Cena {i + 1} · {c.tempo}</span>
                    <Copiar texto={c.prompt_video} rotulo="Copiar prompt" />
                  </div>
                  <dl className="grid gap-1 text-sm sm:grid-cols-[110px_1fr]">
                    <dt className="text-suave">Visual</dt><dd>{c.visual}</dd>
                    <dt className="text-suave">Fala</dt><dd>“{c.fala}”</dd>
                    <dt className="text-suave">Texto na tela</dt><dd>{c.texto_tela}</dd>
                    {c.camadas?.length ? <><dt className="flex items-center gap-1 text-suave"><Layers className="size-3.5" aria-hidden />Na tela também</dt>
                      <dd className="flex flex-wrap gap-1">{c.camadas.map((x) => <span key={x} className="rounded-md bg-grafite-2 px-2 py-0.5 text-xs">{x}</span>)}</dd></> : null}
                  </dl>
                  <details className="mt-3 text-xs text-suave"><summary className="cursor-pointer">Prompt para IA de vídeo (inglês)</summary><p className="mt-1">{c.prompt_video}</p></details>
                </Card>
              ))}
              {res.audio?.length ? (
                <Card className="text-sm">
                  <h3 className="mb-2 flex items-center gap-2 font-medium"><Music className="size-4 text-acento" aria-hidden /> Áudio</h3>
                  <ul className="list-disc space-y-1 pl-5 text-suave">{res.audio.map((a) => <li key={a}>{a}</li>)}</ul>
                </Card>
              ) : null}
              <Card className="text-sm">
                <p><b className="text-acento">CTA:</b> {res.cta}</p>
                <p className="mt-2 whitespace-pre-wrap"><b className="text-suave">Legenda:</b> {res.legenda}</p>
                <p className="mt-2 text-suave">{res.hashtags.join(" ")}</p>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
