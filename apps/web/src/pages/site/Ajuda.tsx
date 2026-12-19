import { Link } from "react-router";
import { POLITICA_REEMBOLSO } from "@core/reembolso";

const perguntas: [string, React.ReactNode][] = [
  ["Preciso criar conta?", "Não, nesta versão. Tudo o que você cadastra fica salvo no seu navegador, neste aparelho. Quando o login chegar, você poderá levar seus dados para a sua conta."],
  ["Onde ficam minhas fotos e roteiros?", "No armazenamento local do navegador. Eles não são enviados a nenhum servidor nesta versão. Se você limpar os dados do navegador, eles serão apagados."],
  ["O roteiro é escrito por IA?", "Ainda não. Hoje o app monta um roteiro modelo seguindo a estrutura do estilo escolhido, e ele vem marcado como modelo. A escrita por IA está em construção."],
  ["O app gera vídeos?", "Ainda não nesta versão. Cada cena do roteiro traz um prompt em inglês que você pode copiar e usar na ferramenta de vídeo de sua preferência."],
  ["Quanto custa?", <>A versão atual é gratuita. Os planos pagos estão descritos em <Link to="/precos" className="text-acento underline">Preços</Link> e ainda não estão à venda.</>],
  ["Posso tirar ou acrescentar coisas no vídeo?", "Sim. Em Estilos, abra um estilo e use Personalizar: tire cenas da estrutura e acrescente cenas extras (depoimento, comparação, garantia…), textos na tela (legendas, preço, selo de oferta, logo) e áudio (narração em off, música, efeitos). O roteiro sai com essas escolhas."],
  ["E se um vídeo sair errado? Tem reembolso?", <ul className="list-disc space-y-1.5 pl-5">{POLITICA_REEMBOLSO.map((x) => <li key={x}>{x}</li>)}<li>Nesta versão ainda não há geração paga; a regra vale quando ela for ativada.</li></ul>],
  ["Posso instalar no celular?", "Sim. No Chrome ou Edge, use “Instalar app” ou “Adicionar à tela inicial”. No iPhone, use Compartilhar › Adicionar à Tela de Início."],
  ["Como apago meus dados?", "Exclua cada item no próprio app, ou limpe os dados deste site nas configurações do navegador."],
];

export default function Ajuda() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14">
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Central de ajuda</h1>
      <div className="mt-10 divide-y divide-linha border-y border-linha">
        {perguntas.map(([q, r]) => (
          <details key={q} className="group py-5">
            <summary className="cursor-pointer list-none font-medium marker:hidden">
              <span className="mr-2 inline-block text-acento transition-transform group-open:rotate-45">+</span>{q}
            </summary>
            <div className="mt-3 pl-5 text-sm text-suave">{r}</div>
          </details>
        ))}
      </div>
    </div>
  );
}
