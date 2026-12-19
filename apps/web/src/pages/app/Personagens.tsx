import { useState } from "react";
import { User } from "lucide-react";
import { Titulo } from "@/components/Titulo";
import { useConfirmar } from "@/components/Confirmar";
import { FotoUpload } from "@/components/FotoUpload";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Campo, Input } from "@/components/ui/campo";
import { descreverPersonagem, uid, useLista, type Personagem } from "@/lib/store";

const vazio = (): Personagem => ({ id: "", nome: "", idade: "28", genero: "mulher", aparencia: "", roupa: "", personalidade: "", voz: "" });
const MODELOS: Omit<Personagem, "id">[] = [
  { nome: "Ana Influencer", idade: "26", genero: "mulher", aparencia: "pele morena, cabelo castanho ondulado longo, olhos castanhos, sorriso largo", roupa: "camiseta branca básica e jaqueta jeans", personalidade: "animada, próxima, fala como amiga", voz: "jovem, alegre, sotaque paulista" },
  { nome: "Dr. Carlos", idade: "45", genero: "homem", aparencia: "pele clara, cabelo grisalho curto, óculos de armação fina", roupa: "jaleco branco sobre camisa azul", personalidade: "confiável, didático, calmo", voz: "grave, pausada, segura" },
  { nome: "Léo Fitness", idade: "30", genero: "homem", aparencia: "pele negra, cabelo raspado, barba curta, atlético", roupa: "regata preta esportiva", personalidade: "motivador, energia alta", voz: "forte, empolgada" },
  { nome: "Vó Cida", idade: "70", genero: "mulher", aparencia: "cabelos brancos presos em coque, rosto simpático, óculos redondos", roupa: "cardigã florido", personalidade: "carinhosa, engraçada, conselheira", voz: "doce, mineira" },
  { nome: "Mascote Zapi", idade: "—", genero: "robô mascote 3D", aparencia: "robozinho arredondado azul e roxo, olhos grandes luminosos", roupa: "sem roupa, corpo brilhante", personalidade: "curioso, divertido", voz: "fina, robótica e simpática" },
];
const CAMPOS: [keyof Personagem, string, string, boolean?][] = [
  ["nome", "Nome", "Ex.: Ana"], ["idade", "Idade", "28"], ["genero", "Gênero ou tipo", "mulher, homem, mascote…"],
  ["aparencia", "Aparência física", "pele, cabelo, olhos, traços marcantes", true], ["roupa", "Roupa", "o que sempre veste", true],
  ["personalidade", "Personalidade", "como se comporta", true], ["voz", "Voz", "tom, sotaque, ritmo"],
];

export default function Personagens() {
  const confirmar = useConfirmar();
  const { itens, adicionar, remover } = useLista<Personagem>("personagens");
  const [p, setP] = useState<Personagem>(vazio());
  return (
    <div>
      <Titulo titulo="Personagens" sub="Descreva uma vez e use o mesmo personagem em todos os roteiros." />
      <Card className="mb-8 grid gap-5 md:grid-cols-[220px_1fr]">
        <div>
          <FotoUpload valor={p.foto} onChange={(foto) => setP({ ...p, foto })} texto="Foto de referência (opcional)" />
          <p className="mt-2 text-xs text-suave">Use só fotos com autorização da pessoa retratada.</p>
        </div>
        <form className="grid content-start gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (!p.nome.trim()) return; adicionar({ ...p, id: p.id || uid() }); setP(vazio()); }}>
          {CAMPOS.map(([k, rotulo, ph, largo]) => (
            <Campo key={k} rotulo={rotulo} className={largo ? "sm:col-span-2" : ""}>
              {(id) => <Input id={id} required={k === "nome"} placeholder={ph} value={(p[k] as string) ?? ""} onChange={(e) => setP({ ...p, [k]: e.target.value })} />}
            </Campo>
          ))}
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
            <Button type="submit" disabled={!p.nome.trim()}>{p.id && itens.some((x) => x.id === p.id) ? "Salvar alterações" : "Salvar personagem"}</Button>
            <span className="text-xs text-suave">ou comece de um modelo:</span>
            {MODELOS.map((m) => <Button key={m.nome} tamanho="p" variante="contorno" onClick={() => setP({ ...m, id: "" })}>{m.nome}</Button>)}
          </div>
        </form>
      </Card>
      {!itens.length ? <p className="text-sm text-suave">Nenhum personagem ainda.</p> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {itens.map((x) => (
            <Card key={x.id} className="flex gap-4">
              {x.foto ? <img src={x.foto} alt={x.nome} className="size-20 shrink-0 rounded-xl object-cover" />
                : <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-grafite-2"><User className="size-7 text-suave" aria-hidden /></div>}
              <div className="min-w-0 flex-1">
                <h2 className="font-medium">{x.nome}</h2>
                <p className="line-clamp-3 text-xs text-suave">{descreverPersonagem(x)}</p>
                <div className="mt-2 flex gap-1">
                  <Button tamanho="p" variante="fantasma" onClick={() => { setP(x); scrollTo({ top: 0 }); }}>Editar</Button>
                  <Button tamanho="p" variante="perigo" onClick={async () => (await confirmar({ titulo: `Excluir “${x.nome}”?`, texto: "Esta ação não pode ser desfeita.", acao: "Excluir", perigo: true })) && remover(x.id)}>Excluir</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
