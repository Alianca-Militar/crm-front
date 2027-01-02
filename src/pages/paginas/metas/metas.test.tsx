import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { equipesExemplo, lojaExemplo, painelExemplo } from './fixture'
import Metas from './metas'

const estado = vi.hoisted(() => ({
  painel: undefined as unknown,
  mes: vi.fn(),
  salvar: vi.fn(),
  fechar: vi.fn(),
  pagar: vi.fn(),
}))
vi.mock('./metas_api', () => {
  const mudanca = (mutate: unknown) => ({ mutate, isPending: false, isError: false, error: null })
  return {
    usePainel: (mes: string | null) => {
      estado.mes(mes)
      return { data: estado.painel, isError: false, isPending: false }
    },
    useSalvarMeta: () => mudanca(estado.salvar),
    useFecharMes: () => mudanca(estado.fechar),
    useMarcarPago: () => mudanca(estado.pagar),
    useReabrirMes: () => mudanca(vi.fn()),
    urlExcel: (id: number) => `/excel/${id}`,
  }
})

// O jsdom não mede elemento: o gráfico fica sem largura e só a leitura aparece.
vi.mock('../relatorios/use_width', () => ({ useWidth: () => [{ current: null }, 0] }))

const texto = (el: HTMLElement) => (el.textContent ?? '').replace(/\u00a0/g, ' ')

beforeEach(() => {
  vi.clearAllMocks()
  estado.painel = painelExemplo(lojaExemplo())
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
})

test('antes dos 80%, nada aparece como ganho: só o que falta e as dicas', () => {
  render(<Metas />, { wrapper: MemoryRouter })
  const resumo = texto(screen.getByRole('region', { name: 'Bônus do mês' }))
  expect(resumo).toContain('Bônus liberado, por vendedorR$ 0')
  expect(resumo).toContain('Nada liberado ainda. O bônus só abre quando a loja chega a 80%')
  expect(resumo).toContain('Faltam R$ 56.000.')
  expect(resumo).toContain('R$ 68.000 já faturado no mês, de R$ 155.000')
  const mix = screen.getByRole('region', { name: 'Itens fora da farda' })
  expect(texto(mix)).toContain('Travado: loja abaixo de 80%')
  const degraus = within(mix).getAllByRole('listitem').slice(0, 3)
  expect(degraus.map((d) => d.className)).toEqual(['hoje', '', '']) // aponta onde está, sem ✓
  expect(texto(degraus[0])).toContain('90%, hoje')
  expect(within(mix).getByText('Como chegar lá')).toBeInTheDocument()
  expect(texto(screen.getByRole('region', { name: 'NPS' }))).toContain('Em montagem')
  expect(screen.queryByText('Fechamento e pagamento')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Editar meta' })).not.toBeInTheDocument()
})

test('com a loja acima de 80%, a média vale "se o mês fechasse hoje" e só o faturamento é firme', () => {
  const loja = lojaExemplo()
  const { metrics } = loja.bonus!
  Object.assign(metrics.revenue, { ratio: '0.9200', reached: '150.00', released: '150.00' })
  Object.assign(metrics.mix, { ratio: '1.0500', reached: '300.00', released: '300.00', next: null })
  loja.bonus = { ...loja.bonus!, unlocked: true, reached: '450.00', total: '450.00' }
  estado.painel = painelExemplo(loja)
  const { unmount } = render(<Metas />, { wrapper: MemoryRouter })
  const cartao = (nome: string) => screen.getByRole('region', { name: nome })
  const classes = (nome: string) =>
    within(cartao(nome))
      .getAllByRole('listitem')
      .slice(0, 3)
      .map((d) => d.className)
  const resumo = texto(cartao('Bônus do mês'))
  expect(resumo).toContain('Bônus se o mês fechasse hoje, por vendedorR$ 450')
  expect(resumo).toContain('O valor ainda muda')
  expect(texto(cartao('Faturamento'))).toContain('R$ 150 liberados')
  expect(classes('Faturamento')).toEqual(['feito', '', ''])
  expect(texto(cartao('Itens fora da farda'))).toContain('R$ 300 se o mês fechasse hoje')
  expect(texto(cartao('Itens fora da farda'))).toContain('A média muda a cada venda')
  expect(classes('Itens fora da farda')).toEqual(['', '', 'hoje'])
  unmount()

  // O mês acabou: a média não muda mais e vira valor liberado.
  loja.progress = { ...loja.progress, state: 'over', open_days_left: 0 }
  estado.painel = painelExemplo(loja)
  render(<Metas />, { wrapper: MemoryRouter })
  expect(texto(cartao('Itens fora da farda'))).toContain('R$ 300 liberados')
  expect(classes('Itens fora da farda')).toEqual(['feito', 'feito', 'feito'])
})

test('abre no mês que a API escolhe e anda para os lados', async () => {
  render(<Metas />, { wrapper: MemoryRouter })
  expect(estado.mes).toHaveBeenLastCalledWith(null)
  await userEvent.click(screen.getByRole('button', { name: 'Mês anterior' }))
  expect(estado.mes).toHaveBeenLastCalledWith('2027-02-01')
})

test('loja sem porte mostra ao admin que está em montagem', async () => {
  const loja = lojaExemplo({ bonus: null })
  loja.goal!.size = null
  estado.painel = painelExemplo(loja, { can_edit: true, can_pay: true })
  render(<Metas />, { wrapper: MemoryRouter })
  expect(screen.getByText('Loja em montagem')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Editar meta' }))
  await userEvent.selectOptions(screen.getByLabelText('Porte da loja'), 'GG')
  await userEvent.click(screen.getByLabelText(/próximos meses/))
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(estado.salvar.mock.calls[0][0]).toEqual({
    store: 1,
    channel: 'all',
    month: '2027-03-01',
    revenue: '155000.00',
    mix_per_sale: '150.00',
    avg_ticket: '490.00',
    size: 'GG',
    live: true,
    following: true,
  })
})

test('loja com backoffice: uma aba por equipe, com o faturamento da loja nas duas', async () => {
  const paineis = [lojaExemplo(), ...equipesExemplo()]
  estado.painel = painelExemplo(paineis[0], { stores: paineis, can_edit: true, can_pay: true })
  render(<Metas />, { wrapper: MemoryRouter })
  expect(screen.queryByRole('tablist', { name: 'Equipe' })).not.toBeInTheDocument() // JF
  await userEvent.click(screen.getByRole('tab', { name: 'BH' }))
  expect(screen.getAllByRole('tab', { name: 'BH' })).toHaveLength(1)
  expect(screen.getByRole('tab', { name: 'Frente de loja' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  const resumo = () => texto(screen.getByRole('region', { name: 'Bônus do mês' }))
  expect(resumo()).toContain('R$ 68.000 já faturado no mês')
  expect(resumo()).toContain('Vendas no balcão100R$ 40.800, 60% da loja')
  expect(screen.queryByRole('region', { name: 'SLA de atendimento' })).not.toBeInTheDocument()

  await userEvent.click(screen.getByRole('tab', { name: 'Backoffice' }))
  expect(resumo()).toContain('R$ 68.000 já faturado no mês')
  expect(resumo()).toContain('Vendas online70R$ 27.200, 40% da loja')
  const sla = screen.getByRole('region', { name: 'SLA de atendimento' })
  expect(texto(sla)).toContain('Vai valer R$ 200 por pessoa')
  // Em montagem: avisa que só o Admin vê e não deixa fechar.
  expect(screen.getByRole('region', { name: 'Em montagem' })).toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Fechamento e pagamento' })).not.toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Editar meta' }))
  expect(screen.queryByLabelText('Porte da loja')).not.toBeInTheDocument()
  await userEvent.click(screen.getByLabelText(/Liberar o painel/))
  await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(estado.salvar.mock.calls[0][0]).toMatchObject({ store: 2, channel: 'online', live: true })
})

test('sem loja liberada, explica que as metas estão em montagem', () => {
  estado.painel = painelExemplo(lojaExemplo(), { stores: [] })
  render(<Metas />, { wrapper: MemoryRouter })
  expect(screen.getByText(/ainda estão em montagem/)).toBeInTheDocument()
})

test('G&G fecha o mês terminado com o valor proporcional', async () => {
  const loja = lojaExemplo({ team: ['Ana', 'Bia'] })
  loja.progress.state = 'over'
  Object.assign(loja.bonus!, { unlocked: true, total: '487.50' })
  estado.painel = painelExemplo(loja, { can_pay: true, today: '2027-04-05' })
  render(<Metas />, { wrapper: MemoryRouter })
  const card = screen.getByRole('region', { name: 'Fechamento e pagamento' })
  const pct = within(card).getByLabelText('Percentual da pessoa 2')
  await userEvent.clear(pct)
  await userEvent.type(pct, '150')
  await userEvent.click(within(card).getByRole('button', { name: 'Fechar março' }))
  expect(card).toHaveTextContent('O percentual de Bia precisa ficar entre 0 e 100.')
  await userEvent.clear(pct)
  await userEvent.type(pct, '50')
  expect(texto(card)).toContain('Total a pagar R$ 731,25')
  await userEvent.click(within(card).getByRole('button', { name: 'Fechar março' }))
  await userEvent.click(screen.getByRole('button', { name: 'Fechar o mês' }))
  expect(estado.fechar.mock.calls[0][0]).toEqual({
    store: 1,
    channel: 'all',
    month: '2027-03-01',
    people: [
      { name: 'Ana', percent: '100', note: '' },
      { name: 'Bia', percent: '50', note: '' },
    ],
  })
})

test('mês fechado: mostra o valor congelado, avisa se a venda mudou e marca como pago', async () => {
  const loja = lojaExemplo({
    closing: {
      id: 9,
      amount: '850.00',
      closed_at: '2027-04-05T12:00:00-03:00',
      closed_by: 'G&G',
      paid_on: null,
      people: [{ name: 'Ana', percent: '100.00', amount: '850.00', note: '' }],
      people_total: '850.00',
    },
  })
  loja.progress.state = 'over'
  estado.painel = painelExemplo(loja, { can_pay: true, can_edit: true, today: '2027-04-06' })
  render(<Metas />, { wrapper: MemoryRouter })
  expect(texto(screen.getByRole('region', { name: 'Bônus do mês' }))).toContain('R$ 850')
  const card = screen.getByRole('region', { name: 'Fechamento e pagamento' })
  expect(card).toHaveTextContent('As vendas do mês mudaram depois do fechamento')
  expect(within(card).getByRole('link', { name: 'Baixar Excel' })).toHaveAttribute(
    'href',
    '/excel/9',
  )
  expect(screen.queryByRole('button', { name: 'Editar meta' })).not.toBeInTheDocument()
  await userEvent.click(within(card).getByRole('button', { name: 'Marcar como pago' }))
  expect(estado.pagar).toHaveBeenCalledWith({ id: 9, paid_on: '2027-04-06' })
})
