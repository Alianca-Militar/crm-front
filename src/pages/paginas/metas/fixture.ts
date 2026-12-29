import type { Dia, Loja, Metrica, Painel } from './metas_api'

/** Painel de exemplo para os testes: março de 2027, dia 17, loja G em 51% do faturamento. */
const metrica = (m: Partial<Metrica>): Metrica => ({
  active: true,
  value: null,
  goal: null,
  ratio: null,
  full: '300.00',
  reached: '0.00',
  released: '0.00',
  next: null,
  ...m,
})

const dias: Dia[] = Array.from({ length: 31 }, (_, i) => ({
  day: `2027-03-${String(i + 1).padStart(2, '0')}`,
  open: true,
  orders: i < 17 ? 10 : 0,
  revenue: i < 17 ? '4000.00' : '0.00',
  store_revenue: i < 17 ? '4000.00' : '0.00',
  mix: i < 17 ? '1400.00' : '0.00',
  goal_so_far: String((i + 1) * 5000),
}))

export function lojaExemplo(muda: Partial<Loja> = {}): Loja {
  return {
    store_id: 1,
    code: 'JF',
    name: 'Loja JF',
    channel: 'all',
    live: true,
    goal: {
      revenue: '155000.00',
      mix_per_sale: '150.00',
      avg_ticket: '490.00',
      size: 'G',
      live: true,
      nps: null,
      sla: null,
    },
    actual: {
      orders: 170,
      revenue: '68000.00',
      store_revenue: '68000.00',
      mix: '23800.00',
      ungrouped: '0.00',
      mix_per_sale: '140.00',
      avg_ticket: '400.00',
      uniform_only_orders: 51,
      single_piece_orders: 85,
    },
    bonus: {
      size: 'G',
      unlocked: false,
      gate_value: '131750.00',
      reached: '150.00',
      boost: '0.00',
      total: '0.00',
      full: '850.00',
      max: '1020.00',
      pending: '150.00',
      metrics: {
        revenue: metrica({
          value: '68000.00',
          goal: '155000.00',
          ratio: '0.4387',
          next: { ratio: '0.90', amount: '150.00', value: '139500.00' },
        }),
        mix: metrica({
          value: '140.00',
          goal: '150.00',
          ratio: '0.9333',
          reached: '150.00',
          next: { ratio: '0.95', amount: '225.00', value: '142.50' },
        }),
        ticket: metrica({
          value: '400.00',
          goal: '490.00',
          ratio: '0.8163',
          full: '250.00',
          next: { ratio: '0.90', amount: '125.00', value: '441.00' },
        }),
        nps: metrica({ active: false, full: '150.00' }),
      },
    },
    progress: {
      state: 'open',
      open_days_left: 12,
      today_goal: '7250.00',
      per_day: '7250.00',
      orders_ahead: 130,
      projection: null,
    },
    days: dias,
    addons: [
      { category: 'MEIAS', orders: 40, price: '39.00' },
      { category: 'CINTOS', orders: 22, price: '89.00' },
    ],
    year: [],
    average: null,
    closing: null,
    team: null,
    ...muda,
  }
}

/** BH com as duas equipes: 60% da venda no balcão e 40% online, em montagem. */
export function equipesExemplo(muda: Partial<Loja> = {}): Loja[] {
  const base = lojaExemplo({ store_id: 2, code: 'BH', name: 'Loja BH', live: false, ...muda })
  const { metrics } = base.bonus!
  return [
    {
      ...base,
      channel: 'store',
      actual: { ...base.actual, orders: 100, revenue: '40800.00', avg_ticket: '408.00' },
    },
    {
      ...base,
      channel: 'online',
      actual: { ...base.actual, orders: 70, revenue: '27200.00', avg_ticket: '388.57' },
      bonus: {
        ...base.bonus!,
        size: 'GG',
        metrics: { ...metrics, sla: metrica({ active: false, full: '200.00' }) },
      },
    },
  ]
}

export const painelExemplo = (loja: Loja, muda: Partial<Painel> = {}): Painel => ({
  month: '2027-03-01',
  today: '2027-03-17',
  can_pay: false,
  can_edit: false,
  stores: [loja],
  ...muda,
})
