import { Documento } from "./Documento";

export default function Privacidade() {
  return (
    <Documento titulo="Política de privacidade" atualizado="19/12/2026">
      <p>Esta política segue a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>
      <h2>1. Quais dados tratamos hoje</h2>
      <p>Nesta versão não há conta. Produtos, personagens, fotos, roteiros e favoritos ficam gravados <b className="text-texto">apenas no armazenamento local do seu navegador</b> e não são enviados aos nossos servidores. O site é entregue pela Cloudflare, que registra dados técnicos de acesso (como endereço IP) para segurança e funcionamento.</p>
      <h2>2. O que não fazemos</h2>
      <ul><li>Não vendemos dados.</li><li>Não usamos cookies de publicidade nem rastreadores de terceiros.</li><li>Não guardamos dados de cartão.</li></ul>
      <h2>3. Seus direitos</h2>
      <p>Você pode acessar, corrigir e apagar seus dados a qualquer momento no próprio app, ou limpando os dados deste site no navegador. Quando houver contas, também será possível exportar seus dados e excluir a conta.</p>
      <h2>4. Quando houver contas</h2>
      <p>Antes de lançar o login e os pagamentos, esta política será atualizada para descrever quais dados serão guardados em servidor (como e-mail e projetos), a base legal, o prazo de retenção, os operadores contratados e o canal do encarregado de dados.</p>
    </Documento>
  );
}
