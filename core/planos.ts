// Planos comerciais. Os preços vêm do PROMPT MESTRE; tudo aqui é configuração,
// e no painel admin (fase 9) estes valores passam a vir do banco.
// Créditos mensais ficam em aberto até a calibração de custos (fase 9):
// nenhum número é exibido como definitivo antes disso.

export type Plano = {
  id: "starter" | "pro" | "premium";
  nome: string;
  precoMensalCentavos: number;
  resumo: string;
  destaque?: boolean;
  recursos: string[];
  creditosMensais: number | null; // null = ainda não definido
};

export const PLANOS: Plano[] = [
  {
    id: "starter", nome: "Starter", precoMensalCentavos: 2990,
    resumo: "Para quem está começando a vender com vídeo.",
    recursos: ["Biblioteca com 260 estilos", "Produtos e personagens", "Roteiros por estilo", "Exportação de roteiros"],
    creditosMensais: null,
  },
  {
    id: "pro", nome: "Pro", precoMensalCentavos: 5990, destaque: true,
    resumo: "Para lojas e criadores que publicam toda semana.",
    recursos: ["Tudo do Starter", "Campanhas com várias peças", "Fila de geração prioritária", "Mais créditos de IA"],
    creditosMensais: null,
  },
  {
    id: "premium", nome: "Premium", precoMensalCentavos: 9990,
    resumo: "Para agências e marcas com volume alto.",
    recursos: ["Tudo do Pro", "Modelos de vídeo premium (quando liberados)", "Mais créditos de IA", "Suporte prioritário"],
    creditosMensais: null,
  },
];

export function formatarBRL(centavos: number) {
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
