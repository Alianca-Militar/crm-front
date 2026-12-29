import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Role } from '../../../lib/auth'
import { equipesExemplo, lojaExemplo, painelExemplo } from '../metas/fixture'
import type { Painel } from '../metas/metas_api'
import TelaLoja from './tela_loja'

const estado = vi.hoisted(() => ({ painel: undefined as unknown, role: 'tela', erro: false }))
vi.mock('../metas/metas_api', () => ({
  usePainel: () => ({
    data: estado.painel,
    isError: estado.erro,
    isPending: false,
    dataUpdatedAt: new Date('2027-03-17T15:00:00').getTime(),
    error: { message: 'Sem conexão com o servidor.' },
  }),
}))
vi.mock('../../../lib/auth', () => ({
  useMe: () => ({ data: { id: 1, role: estado.role as Role }, isSuccess: true, isError: false }),
  useLogout: () => ({ mutate: vi.fn() }),
}))
vi.mock('../../../lib/api', async (original) => ({
  ...(await original<object>()),
  api: vi.fn(() => Promise.resolve()),
}))
vi.mock('../relatorios/use_width', () => ({ useWidth: () => [{ current: null }, 0] }))

const texto = (el: HTMLElement) => (el.textContent ?? '').replace(/\u00a0/g, ' ')
const bh = (muda: Partial<Painel> = {}) =>
  painelExemplo(lojaExemplo(), { stores: equipesExemplo({ live: true }), ...muda })
function abrir(url = '/tela-da-loja') {
  const router = createMemoryRouter(
    [
      { path: '/tela-da-loja', element: <TelaLoja /> },
      { path: '/metas', element: <p>CRM</p> },
    ],
    { initialEntries: [url] },
  )
  render(<RouterProvider router={router} />)
  return router
}
const abas = () =>
  within(screen.getByRole('tablist', { name: 'Tela' }))
    .getAllByRole('tab')
    .map((t) => `${t.textContent}${t.getAttribute('aria-selected') === 'true' ? '*' : ''}`)

beforeEach(() => {
  estado.painel = bh()
  estado.role = 'tela'
  estado.erro = false
  localStorage.clear()
})
afterEach(() => vi.useRealTimers())

test('BH alterna entre frente de loja, backoffice e as regras', () => {
  abrir()
  expect(abas()).toEqual(['Frente de loja*', 'Backoffice', 'Como funciona o bônus'])
  expect(screen.getByText('Vendas no balcão')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('tab', { name: 'Backoffice' }))
  expect(screen.getByText('Vendas online')).toBeInTheDocument()
  expect(texto(screen.getByRole('list', { name: 'Metas em montagem' }))).toContain('SLA')
  fireEvent.click(screen.getByRole('tab', { name: 'Como funciona o bônus' }))
  expect(screen.getByText('As duas equipes puxam juntas.')).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Quanto vale: Backoffice' })).toBeInTheDocument()
})

test('loja sem backoffice tem os números dela e as regras', () => {
  estado.painel = painelExemplo(lojaExemplo())
  abrir()
  expect(abas()).toEqual(['Nossos números*', 'Como funciona o bônus'])
})

test('é só leitura: nada de editar, fechar o mês ou ver pagamento', () => {
  abrir('/tela-da-loja?aba=online')
  expect(screen.queryByText(/Editar meta|Fechar|Pagamento/)).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Voltar ao CRM' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument()
})

test('antes de liberar, a equipe só vê que está em montagem', () => {
  estado.painel = bh({ stores: [] })
  abrir()
  expect(screen.getByText(/ainda estão em montagem/)).toBeInTheDocument()
})

test('o Admin vê o aviso de montagem, troca de loja e volta ao CRM', () => {
  estado.role = 'admin'
  estado.painel = bh({ stores: [...equipesExemplo(), lojaExemplo()] })
  abrir('/tela-da-loja?loja=BH&aba=online')
  expect(screen.getByText('Em montagem: só o Admin vê')).toBeInTheDocument()
  expect(abas()[1]).toBe('Backoffice*')
  fireEvent.click(screen.getByRole('tab', { name: 'JF' }))
  expect(abas()).toEqual(['Nossos números*', 'Como funciona o bônus'])
  expect(screen.getByRole('link', { name: 'Voltar ao CRM' })).toHaveAttribute('href', '/metas')
})

test('alternar sozinho passa por todas as telas e lembra a escolha', () => {
  vi.useFakeTimers()
  const router = abrir()
  fireEvent.click(screen.getByRole('button', { name: 'Alternar sozinho' }))
  const vistas: (string | null)[] = []
  for (let i = 0; i < 3; i++) {
    act(() => void vi.advanceTimersByTime(30_000))
    vistas.push(new URLSearchParams(router.state.location.search).get('aba'))
  }
  expect(vistas).toEqual(['online', 'regras', 'store'])
  expect(localStorage.getItem('crm.telaAlterna')).toBe('1')
})

test('sem rede, segue mostrando o último número e avisa a hora', () => {
  estado.erro = true
  abrir()
  expect(screen.getByText('Sem conexão desde 15:00')).toBeInTheDocument()
  expect(screen.getByText('Vendas no balcão')).toBeInTheDocument()
})
