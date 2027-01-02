import { titleCase } from '../../../lib/format'
import type { Chave, Loja, Metrica } from './metas_api'
import { mediaNecessaria, pct, plural, reais, reaisBonus } from './metas_utils'

const lista = new Intl.ListFormat('pt-BR', { style: 'long', type: 'conjunction' })
/** Média das próximas vendas acima de 1,5 vez a de hoje: não dá mais tempo. */
const LONGE = 1.5
const parte = (n: number, total: number) => `${Math.round((n / total) * 100)}%`

/** O que falta para o próximo degrau, em média por venda. */
function dicaMedia(loja: Loja, m: Metrica, total: number, oQue: string): string[] {
  if (!m.next || m.value === null) return []
  const { orders } = loja.actual
  const alvo = Number(m.next.value)
  const media = mediaNecessaria(alvo, total, orders, loja.progress.orders_ahead)
  const degrau = `${reais(Math.ceil(alvo))} por venda (${pct(m.next.ratio)} da meta) e liberar ${reaisBonus(m.next.amount)}`
  if (media === null)
    return [`Hoje está em ${reais(m.value)}. O próximo passo é chegar a ${degrau}.`]
  const frente = loja.progress.orders_ahead ?? 0
  // Longe demais para as vendas que faltam: cobrar o número só desanima.
  if (media > Number(m.value) * LONGE) {
    const segurar =
      Number(m.reached) > 0
        ? ` Segure a média: hoje ela está no degrau de ${reaisBonus(m.reached)}.`
        : ''
    return [
      `Com ${plural(frente, 'venda', 'vendas')} pela frente, chegar a ${reais(Math.ceil(alvo))} por venda ficou difícil neste mês.${segurar}`,
    ]
  }
  const proximas =
    frente === 1 ? 'a próxima venda precisa' : `as próximas ${frente} vendas precisam`
  return [
    `Para fechar em ${degrau}, ${proximas} de ${reais(Math.ceil(media))} ${oQue}. Hoje a média é ${reais(m.value)}.`,
  ]
}

const JUNTOS =
  'O balcão e o online somam na mesma meta. Combinem no começo do dia quem puxa cada parte.'
const PARADOS =
  'Responda hoje os orçamentos e as conversas de WhatsApp que ficaram parados: são os clientes mais perto de fechar.'

function dicasFaturamento(loja: Loja): string[] {
  const { progress, actual, goal } = loja
  if (!goal) return []
  const falta = Number(goal.revenue) - Number(actual.store_revenue)
  const porDia = Number(progress.per_day ?? 0)
  const quanto = `Faltam ${reais(falta)} para a meta. São ${reais(porDia)} por dia útil, em ${plural(progress.open_days_left, 'dia de loja aberta', 'dias de loja aberta')}.`
  if (loja.channel === 'store') {
    return [
      quanto,
      JUNTOS,
      'Cliente não achou o tamanho ou ficou de pensar? Pegue o contato e passe ao backoffice, que fecha online.',
    ]
  }
  if (loja.channel === 'online') return [quanto, JUNTOS, PARADOS]
  const ticket = Number(actual.avg_ticket ?? 0)
  const vendas = ticket > 0 ? Math.ceil(porDia / ticket) : null
  return [
    quanto,
    vendas
      ? `No ticket atual, isso dá cerca de ${plural(vendas, 'venda', 'vendas')} por dia. Combine no começo do turno quem puxa cada parte.`
      : 'Combine no começo do turno quantas vendas cada um puxa no dia.',
    PARADOS,
  ]
}

function dicasMix(loja: Loja, m: Metrica): string[] {
  const { actual, addons } = loja
  const dicas = dicaMedia(loja, m, Number(actual.mix), 'fora da farda cada')
  const mais = addons
    .slice(0, 3)
    .map((a) => `${titleCase(a.category)}${a.price ? ` (${reais(a.price)})` : ''}`)
  const oferta = mais.length
    ? ` Antes de fechar, ofereça um complemento. Os que mais saem aqui: ${lista.format(mais)}.`
    : ' Antes de fechar, ofereça um complemento.'
  if (actual.orders > 0 && actual.uniform_only_orders > 0) {
    dicas.push(
      `${plural(actual.uniform_only_orders, 'venda saiu', 'vendas saíram')} só com farda, ${parte(actual.uniform_only_orders, actual.orders)} do total.${oferta}`,
    )
  }
  dicas.push(
    loja.channel === 'store'
      ? 'Leve o complemento junto até o provador: quem veste a farda já vê o cinto, a meia e a bota.'
      : 'Na venda online, mande a foto do complemento junto com o orçamento da farda.',
  )
  return dicas
}

function dicasTicket(loja: Loja, m: Metrica): string[] {
  const { actual } = loja
  const dicas = dicaMedia(loja, m, Number(actual.revenue), 'cada')
  if (actual.orders > 0 && actual.single_piece_orders > 0) {
    dicas.push(
      `${plural(actual.single_piece_orders, 'venda foi', 'vendas foram')} de uma peça só, ${parte(actual.single_piece_orders, actual.orders)} do total. Ofereça a segunda: a gandola com a calça, o cinto com a calça, a meia com a bota.`,
    )
  }
  dicas.push(
    loja.channel === 'online'
      ? 'Mande o orçamento do conjunto completo, e não só da peça que o cliente pediu.'
      : 'Mostre primeiro a opção mais completa e explique a diferença para a mais simples.',
  )
  return dicas
}

/** O que a equipe pode fazer para a meta sair, com os números do mês. Vazio = meta batida. */
export function dicas(loja: Loja, chave: Chave, m: Metrica): string[] {
  if (loja.progress.state !== 'open' || !m.active) return []
  if (m.ratio !== null && Number(m.ratio) >= 1) return []
  if (chave === 'revenue') return dicasFaturamento(loja)
  if (chave === 'mix') return dicasMix(loja, m)
  if (chave === 'ticket') return dicasTicket(loja, m)
  return []
}
