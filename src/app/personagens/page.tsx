"use client";
import { useState } from "react";
import Titulo from "@/components/Titulo";
import FotoUpload from "@/components/FotoUpload";
import { useLista, uid, descreverPersonagem, type Personagem } from "@/lib/store";

const vazio = (): Personagem => ({ id: "", nome: "", idade: "28", genero: "mulher", aparencia: "", roupa: "", personalidade: "", voz: "", foto: undefined });
const PRESETS: Omit<Personagem, "id">[] = [
  { nome: "Ana Influencer", idade: "26", genero: "mulher", aparencia: "pele morena, cabelo castanho ondulado longo, olhos castanhos, sorriso largo", roupa: "camiseta branca básica e jaqueta jeans", personalidade: "animada, próxima, fala como amiga", voz: "jovem, alegre, sotaque paulista" },
  { nome: "Dr. Carlos", idade: "45", genero: "homem", aparencia: "pele clara, cabelo grisalho curto, óculos de armação fina", roupa: "jaleco branco sobre camisa azul", personalidade: "confiável, didático, calmo", voz: "grave, pausada, segura" },
  { nome: "Léo Fitness", idade: "30", genero: "homem", aparencia: "pele negra, cabelo raspado, barba curta, atlético", roupa: "regata preta esportiva", personalidade: "motivador, energia alta", voz: "forte, empolgada" },
  { nome: "Vó Cida", idade: "70", genero: "mulher", aparencia: "cabelos brancos presos em coque, rosto simpático, óculos redondos", roupa: "cardigã florido", personalidade: "carinhosa, engraçada, conselheira", voz: "doce, mineira" },
  { nome: "Mascote Zapi", idade: "—", genero: "robô mascote 3D", aparencia: "robozinho arredondado azul e roxo estilo Pixar, olhos grandes luminosos", roupa: "sem roupa, corpo brilhante", personalidade: "curioso, divertido", voz: "fina, robótica e simpática" },
];

export default function Personagens() {
  const { itens, adicionar, remover } = useLista<Personagem>("personagens");
  const [p, setP] = useState<Personagem>(vazio());
  const set = (k: keyof Personagem) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setP({ ...p, [k]: e.target.value });
  const campos: [keyof Personagem, string, string][] = [
    ["nome", "Nome", "Ex.: Ana"], ["idade", "Idade", "28"], ["genero", "Gênero / tipo", "mulher, homem, mascote..."],
    ["aparencia", "Aparência física", "pele, cabelo, olhos, traços marcantes"], ["roupa", "Roupa / figurino", "o que sempre veste"],
    ["personalidade", "Personalidade", "como se comporta"], ["voz", "Voz", "tom, sotaque, ritmo"],
  ];
  return (
    <div>
      <Titulo titulo="Personagens" sub="Crie personagens consistentes para aparecer em todos os seus vídeos." />
      <div className="card mb-8 grid gap-5 md:grid-cols-[220px_1fr]">
        <div>
          <FotoUpload valor={p.foto} onChange={(foto) => setP({ ...p, foto })} texto="Foto de referência (opcional)" />
          <p className="mt-2 text-xs text-white/40">A foto é enviada às IAs que aceitam imagem para manter o rosto.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {campos.map(([k, l, ph]) => (
            <div key={k} className={["aparencia", "roupa", "personalidade"].includes(k) ? "sm:col-span-2" : ""}>
              <label className="label">{l}</label>
              <input className="input" placeholder={ph} value={(p[k] as string) ?? ""} onChange={set(k)} />
            </div>
          ))}
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button className="btn" disabled={!p.nome} onClick={() => { adicionar({ ...p, id: p.id || uid() }); setP(vazio()); }}>💾 Salvar personagem</button>
            <span className="self-center text-xs text-white/40">ou comece de um modelo:</span>
            {PRESETS.map((x) => <button key={x.nome} className="chip hover:bg-white/5" onClick={() => setP({ ...x, id: uid() })}>{x.nome}</button>)}
          </div>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {itens.map((x) => (
          <div key={x.id} className="card flex gap-4">
            {x.foto ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={x.foto} alt="" className="h-20 w-20 rounded-xl object-cover" />
              : <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-white/5 text-3xl">🧑</div>}
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{x.nome}</div>
              <p className="line-clamp-3 text-xs text-white/50">{descreverPersonagem(x)}</p>
              <div className="mt-2 flex gap-2">
                <button className="text-xs text-fuchsia-300" onClick={() => setP(x)}>Editar</button>
                <button className="text-xs text-red-400" onClick={() => remover(x.id)}>Excluir</button>
              </div>
            </div>
          </div>
        ))}
        {!itens.length && <p className="text-sm text-white/40">Nenhum personagem ainda.</p>}
      </div>
    </div>
  );
}
