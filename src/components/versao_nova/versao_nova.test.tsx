import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import * as versao from './versao'
import VersaoNova from './versao_nova'

const html = (nome: string) => `<script type="module" src="/assets/index-${nome}.js"></script>`
const publicar = (nome: string) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(html(nome))),
  )
const recarregar = vi.spyOn(versao, 'recarregar').mockImplementation(() => {})

const abrir = () =>
  render(
    <MemoryRouter initialEntries={['/metas']}>
      <VersaoNova />
      <Link to="/vendas">Vendas</Link>
    </MemoryRouter>,
  )
const voltarParaAba = () =>
  act(async () => void document.dispatchEvent(new Event('visibilitychange')))

beforeEach(() => {
  recarregar.mockClear()
  document.head.innerHTML = html('A1')
})
afterEach(() => {
  document.head.innerHTML = ''
  vi.unstubAllGlobals()
})

test('na versão publicada não aparece nada e trocar de tela não recarrega', async () => {
  publicar('A1')
  abrir()
  await waitFor(() => expect(fetch).toHaveBeenCalled())
  await userEvent.click(screen.getByText('Vendas'))
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  expect(recarregar).not.toHaveBeenCalled()
})

test('saiu versão nova: avisa ao voltar para a aba, sem recarregar sozinho', async () => {
  publicar('A1')
  abrir()
  publicar('B2')
  await voltarParaAba()
  expect(await screen.findByRole('status')).toHaveTextContent('O CRM foi atualizado.')
  expect(recarregar).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Atualizar agora' }))
  expect(recarregar).toHaveBeenCalledOnce()
})

test('com versão nova, trocar de tela já recarrega', async () => {
  publicar('B2')
  abrir()
  await screen.findByRole('status')
  await userEvent.click(screen.getByText('Vendas'))
  expect(recarregar).toHaveBeenCalledOnce()
})

test('site fora do ar ou resposta estranha não vira aviso', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('sem rede')))
  expect(await versao.saiuVersaoNova()).toBe(false)
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('manutenção', { status: 503 })),
  )
  expect(await versao.saiuVersaoNova()).toBe(false)
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('<html></html>')),
  )
  expect(await versao.saiuVersaoNova()).toBe(false)
})
