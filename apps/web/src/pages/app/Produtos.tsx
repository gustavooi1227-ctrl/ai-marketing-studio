import { useState } from "react";
import { Package } from "lucide-react";
import { Titulo } from "@/components/Titulo";
import { useConfirmar } from "@/components/Confirmar";
import { FotoUpload } from "@/components/FotoUpload";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Campo, Input, Textarea } from "@/components/ui/campo";
import { uid, useLista, type Produto } from "@/lib/store";

const vazio = (): Produto => ({ id: "", nome: "", descricao: "", preco: "", publico: "" });

export default function Produtos() {
  const confirmar = useConfirmar();
  const { itens, adicionar, remover } = useLista<Produto>("produtos");
  const [p, setP] = useState<Produto>(vazio());
  const set = (k: keyof Produto) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setP({ ...p, [k]: e.target.value });
  return (
    <div>
      <Titulo titulo="Produtos" sub="A foto vira referência visual e os benefícios entram nas falas." />
      <Card className="mb-8 grid gap-5 md:grid-cols-[220px_1fr]">
        <FotoUpload valor={p.foto} onChange={(foto) => setP({ ...p, foto })} texto="Foto do produto" />
        <form className="grid content-start gap-3" onSubmit={(e) => { e.preventDefault(); if (!p.nome.trim()) return; adicionar({ ...p, id: p.id || uid() }); setP(vazio()); }}>
          <Campo rotulo="Nome do produto">{(id) => <Input id={id} required value={p.nome} onChange={set("nome")} placeholder="Ex.: Sérum Vitamina C 30 ml" />}</Campo>
          <Campo rotulo="Descrição e benefícios">{(id) => <Textarea id={id} value={p.descricao} onChange={set("descricao")} placeholder="O que é, para que serve, diferenciais…" />}</Campo>
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo rotulo="Preço">{(id) => <Input id={id} value={p.preco} onChange={set("preco")} placeholder="R$ 89,90" />}</Campo>
            <Campo rotulo="Público-alvo">{(id) => <Input id={id} value={p.publico} onChange={set("publico")} placeholder="Mulheres de 25 a 40 anos" />}</Campo>
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={!p.nome.trim()}>{p.id ? "Salvar alterações" : "Salvar produto"}</Button>
            {p.id && <Button variante="fantasma" onClick={() => setP(vazio())}>Cancelar edição</Button>}
          </div>
        </form>
      </Card>
      {!itens.length ? <p className="text-sm text-suave">Nenhum produto ainda. Cadastre o primeiro acima.</p> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {itens.map((x) => (
            <Card key={x.id} className="p-3">
              {x.foto ? <img src={x.foto} alt={x.nome} className="aspect-square w-full rounded-xl object-cover" />
                : <div className="flex aspect-square items-center justify-center rounded-xl bg-grafite-2"><Package className="size-8 text-suave" aria-hidden /></div>}
              <h2 className="mt-3 font-medium">{x.nome}</h2>
              {x.preco && <p className="text-xs text-suave">{x.preco}</p>}
              <div className="mt-2 flex gap-1">
                <Button tamanho="p" variante="fantasma" onClick={() => { setP(x); scrollTo({ top: 0 }); }}>Editar</Button>
                <Button tamanho="p" variante="perigo" onClick={async () => (await confirmar({ titulo: `Excluir “${x.nome}”?`, texto: "Esta ação não pode ser desfeita.", acao: "Excluir", perigo: true })) && remover(x.id)}>Excluir</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
