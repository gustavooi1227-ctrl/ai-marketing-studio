import { Documento } from "./Documento";
import { POLITICA_REEMBOLSO } from "@core/reembolso";

export default function Termos() {
  return (
    <Documento titulo="Termos de uso" atualizado="19/12/2026">
      <h2>1. O serviço</h2>
      <p>O AI Marketing Studio ajuda a planejar anúncios em vídeo: cadastro de produtos e personagens, uma biblioteca de estilos e roteiros cena a cena. Nesta versão o uso é gratuito e não exige conta.</p>
      <h2>2. Seu conteúdo</h2>
      <p>Textos e imagens que você cadastra são seus. Você declara ter direito de usar as fotos de produtos e de pessoas que enviar, incluindo a autorização de uso de imagem das pessoas retratadas.</p>
      <h2>3. Uso permitido</h2>
      <ul><li>Não use o serviço para conteúdo ilegal, enganoso, discriminatório ou que viole direitos de terceiros.</li><li>Não crie anúncios que imitem marcas, pessoas reais ou obras protegidas sem autorização.</li><li>Anúncios devem seguir o Código de Defesa do Consumidor e as regras das plataformas onde forem publicados.</li></ul>
      <h2>4. Roteiros e resultados</h2>
      <p>Os roteiros são sugestões. Revise as informações sobre o produto antes de publicar; você é responsável pelo que publica.</p>
      <h2>5. Pagamentos</h2>
      <p>Não há cobranças nesta versão. Quando as assinaturas forem abertas, preços, créditos, renovação e cancelamento serão informados antes de qualquer pagamento, e estes termos serão atualizados.</p>
      <h2>6. Reembolso de tarefas com erro</h2>
      <ul>{POLITICA_REEMBOLSO.map((x) => <li key={x}>{x}</li>)}</ul>
      <p>O reembolso de tarefas devolve créditos. Pagamentos de assinatura seguem o direito de arrependimento do Código de Defesa do Consumidor (7 dias da contratação).</p>
      <h2>7. Disponibilidade</h2>
      <p>O serviço é oferecido como está, em desenvolvimento ativo. Funções podem mudar; as que ainda não existem aparecem como “em construção”.</p>
    </Documento>
  );
}
