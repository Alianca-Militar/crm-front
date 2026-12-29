import type { Chave, Loja } from './metas_api'

export type Canal = Loja['channel']

/** Como cada equipe aparece na tela. Loja sem backoffice tem uma só: a loja toda. */
export const EQUIPE: Record<
  Canal,
  { nome: string; por: string; cada: string; vendas: string; coluna: string }
> = {
  all: {
    nome: 'Loja toda',
    por: 'por vendedor',
    cada: 'cada vendedor',
    vendas: 'Vendas no mês',
    coluna: '',
  },
  store: {
    nome: 'Frente de loja',
    por: 'por vendedor',
    cada: 'cada vendedor',
    vendas: 'Vendas no balcão',
    coluna: 'No balcão',
  },
  online: {
    nome: 'Backoffice',
    por: 'por pessoa',
    cada: 'cada pessoa',
    vendas: 'Vendas online',
    coluna: 'Online',
  },
}

export const NOME: Record<Chave, string> = {
  revenue: 'Faturamento',
  mix: 'Itens fora da farda',
  ticket: 'Ticket médio',
  sla: 'SLA de atendimento',
  nps: 'NPS',
}

const VENDA: Record<Canal, string> = { all: '', store: ' do balcão', online: ' online' }

/** O que cada meta mede, com as palavras da equipe. */
export function explica(chave: Chave, canal: Canal): string {
  const venda = VENDA[canal]
  switch (chave) {
    case 'revenue':
      return `Tudo que a loja vendeu no mês, no balcão e online, já com o desconto do caixa e sem o frete.${
        canal === 'all' ? '' : ' A meta é a mesma para as duas equipes.'
      }`
    case 'mix':
      return `Quanto cada venda${venda} leva, em média, em itens que não são farda. Insígnia conta.`
    case 'ticket':
      return canal === 'all'
        ? 'Valor médio de cada venda: o faturamento dividido pelo número de vendas.'
        : `Valor médio de cada venda${venda}.`
    case 'sla':
      return 'Prazo para responder o cliente e para enviar o pedido.'
    case 'nps':
      return `Mostra se o cliente${canal === 'online' ? ' da venda online' : ''} indicaria a loja para um colega.`
  }
}

/** O que falta para uma meta em montagem começar a valer. */
export const quandoVale = (chave: Chave) =>
  chave === 'sla'
    ? 'quando a medição do atendimento começar'
    : 'quando a pesquisa com o cliente começar'
