import type { Chave, Loja } from './metas_api'
import { CHAVE, pct } from './metas_utils'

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

export const REGRA_ONLINE =
  'A venda conta como online quando é paga em PIX online ou SIPAG online; as outras, como balcão.'

/** A regra do bônus em cinco passos. "duas": as equipes de uma loja com backoffice, juntas. */
export function passos(canal: Canal | 'duas'): { titulo: string; texto: string }[] {
  const conta = { duas: 'de cada equipe', store: 'do balcão', online: 'online', all: '' }[canal]
  return [
    {
      titulo: 'O faturamento abre a porta.',
      texto: `Com a loja abaixo de ${pct(CHAVE)} da meta, nenhum valor é liberado.`,
    },
    {
      titulo: 'Cada meta paga por degrau.',
      texto:
        '90% libera metade, 95% libera 75% e 100% libera o valor cheio. Itens fora da farda e ticket são médias: sobem e descem até o fim do mês.',
    },
    {
      titulo: 'Passar da meta acelera.',
      texto: 'Faturamento em 110% soma 10% no bônus todo. Em 120%, soma 20%.',
    },
    {
      titulo: 'Vale o valor líquido.',
      texto: 'O desconto dado no caixa sai da conta das metas.',
    },
    {
      titulo: canal === 'all' ? 'O resultado é da loja.' : 'As duas equipes puxam juntas.',
      texto: `${
        canal === 'all'
          ? 'Todos ganham juntos.'
          : `O faturamento é o da loja toda, balcão e online. As outras metas contam só as vendas ${conta}.`
      } Quem trabalhou parte do mês recebe proporcional.`,
    },
  ]
}
