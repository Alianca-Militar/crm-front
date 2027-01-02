import { describe, expect, it } from 'vitest'
import { dicas } from './dicas'
import { equipesExemplo, lojaExemplo } from './fixture'
import { evolucao, mediaNecessaria, pct, reaisBonus, situacao, somaMeses } from './metas_utils'

const limpo = (t: string) => t.replace(/\u00a0/g, ' ')

describe('contas da tela Metas', () => {
  it('soma meses na virada do ano', () => {
    expect(somaMeses('2026-12-01', 1)).toBe('2027-01-01')
    expect(somaMeses('2027-01-01', -1)).toBe('2026-12-01')
  })

  it('não arredonda o atingimento para cima', () => {
    expect(pct('0.9499')).toBe('94%')
    expect(pct('0.95')).toBe('95%')
    expect(pct(1.1)).toBe('110%')
    expect(pct(null)).toBe('—')
  })

  it('mostra centavos do bônus só quando há', () => {
    expect(limpo(reaisBonus('850.00'))).toBe('R$ 850')
    expect(limpo(reaisBonus('187.50'))).toBe('R$ 187,50')
  })

  it('calcula a média que as próximas vendas precisam ter', () => {
    // 100 vendas a R$ 100; para fechar 150 vendas em R$ 110, as 50 que faltam precisam de R$ 130.
    expect(mediaNecessaria(110, 10_000, 100, 50)).toBe(130)
    expect(mediaNecessaria(90, 10_000, 100, 50)).toBe(70)
    expect(mediaNecessaria(110, 10_000, 100, 0)).toBeNull()
  })

  it('evolui o faturamento somando e as médias pela média do mês', () => {
    const { days } = lojaExemplo()
    const faturamento = evolucao(days, 'revenue', 155_000, '2027-03-17')
    expect(faturamento[1]).toEqual({ dia: '2027-03-02', valor: 8000, meta: 10_000 })
    expect(faturamento[17].valor).toBeNull() // dia que ainda não chegou
    expect(evolucao(days, 'mix', 150, '2027-03-17')[1]).toMatchObject({ valor: 140, meta: 150 })
  })

  it('média só vira valor liberado quando o mês acaba; faturamento já é firme', () => {
    const { metrics } = lojaExemplo().bonus!
    const cheio = { ...metrics.revenue, reached: '300.00' }
    expect(situacao(metrics.mix, 'mix', false, false)).toBe('travado')
    expect(situacao(metrics.mix, 'mix', true, false)).toBe('parcial')
    expect(situacao(metrics.mix, 'mix', true, true)).toBe('liberado')
    expect(situacao(cheio, 'revenue', true, false)).toBe('liberado')
    expect(situacao(metrics.ticket, 'ticket', true, false)).toBe('zero')
    expect(situacao(metrics.nps, 'nps', true, false)).toBe('montagem')
  })

  it('no começo do mês o atingimento não some em 0%', () => {
    expect(pct('0.0099')).toBe('0,9%')
    expect(pct('0.0999')).toBe('9,9%')
    expect(pct('0.9499')).toBe('94%')
    expect(pct(0)).toBe('0%')
  })
})

describe('dicas', () => {
  const ler = (loja: ReturnType<typeof lojaExemplo>, chave: 'revenue' | 'mix' | 'ticket' | 'nps') =>
    dicas(loja, chave, loja.bonus!.metrics[chave]).map(limpo)

  it('cada equipe tem as suas dicas', () => {
    const [balcao, online] = equipesExemplo()
    expect(ler(balcao, 'revenue')[0]).toContain('Faltam R$ 87.000 para a meta.')
    expect(ler(balcao, 'revenue')[1]).toContain('somam na mesma meta')
    expect(ler(balcao, 'mix').at(-1)).toContain('provador')
    expect(ler(online, 'revenue')[2]).toContain('WhatsApp')
    expect(ler(online, 'mix').at(-1)).toContain('mande a foto')
  })

  it('faturamento: quanto falta, por dia e em vendas', () => {
    const [falta, vendas] = ler(lojaExemplo(), 'revenue')
    expect(falta).toBe(
      'Faltam R$ 87.000 para a meta. São R$ 7.250 por dia útil, em 12 dias de loja aberta.',
    )
    expect(vendas).toContain('cerca de 19 vendas por dia')
  })

  it('fora da farda: próximo degrau, vendas só com farda e o que oferecer', () => {
    const [degrau, soFarda] = ler(lojaExemplo(), 'mix')
    // (142,50 × 300 − 23.800) ÷ 130 = 145,77
    expect(degrau).toBe(
      'Para fechar em R$ 143 por venda (95% da meta) e liberar R$ 225, as próximas 130 vendas precisam de R$ 146 fora da farda cada. Hoje a média é R$ 140.',
    )
    expect(soFarda).toContain('51 vendas saíram só com farda, 30% do total')
    expect(soFarda).toContain('Meias (R$ 39) e Cintos (R$ 89)')
  })

  it('não cobra um número impossível quando faltam poucas vendas', () => {
    const loja = lojaExemplo()
    loja.progress.orders_ahead = 5
    expect(ler(loja, 'ticket')[0]).toBe(
      'Com 5 vendas pela frente, chegar a R$ 441 por venda ficou difícil neste mês.',
    )
  })

  it('somem com a meta batida, o mês encerrado ou a meta em montagem', () => {
    const batida = lojaExemplo()
    batida.bonus!.metrics.mix.ratio = '1.0000'
    expect(ler(batida, 'mix')).toEqual([])
    const encerrado = lojaExemplo()
    encerrado.progress.state = 'over'
    expect(ler(encerrado, 'revenue')).toEqual([])
    expect(ler(lojaExemplo(), 'nps')).toEqual([])
  })
})
