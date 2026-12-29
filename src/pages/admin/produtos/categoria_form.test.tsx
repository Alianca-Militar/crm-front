import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import CategoriaForm from './categoria_form'
import type { ProductOptions, ProductRow } from './produtos_api'

const mutate = vi.hoisted(() => vi.fn())
vi.mock('./produtos_api', () => ({
  useClassifyProducts: () => ({ mutate, isPending: false }),
  useProductHistory: () => ({ data: [] }),
}))

const row = (sku: string, extra: Partial<ProductRow> = {}): ProductRow => ({
  id: 1,
  sku,
  name: `CANIVETE ${sku}`,
  group: 'EQUIPAMENTOS TATICOS',
  category: 'LANTERNAS',
  subcategory: 'LANTERNAS',
  corporation: null,
  cost: '10.00',
  price: '20.00',
  active: true,
  sold_12m: '0.000',
  last_sale: null,
  ...extra,
})

const groups: ProductOptions['groups'] = [
  {
    name: 'EQUIPAMENTOS TATICOS',
    official: true,
    categories: [{ name: 'LANTERNAS', subcategories: ['LANTERNAS'] }],
  },
  {
    name: 'CUTELARIA',
    official: true,
    categories: [{ name: 'CANIVETES', subcategories: ['CANIVETE/FACAS'] }],
  },
  { name: 'GRUPO ANTIGO', official: false, categories: [] },
]

function open(products: ProductRow[]) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CategoriaForm products={products} groups={groups} onClose={vi.fn()} onSaved={vi.fn()} />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  mutate.mockClear()
  // O jsdom não tem o showModal: sem isto o conteúdo do <dialog> fica oculto.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
})

test('muda vários códigos de uma vez para uma categoria da lista', async () => {
  const user = userEvent.setup()
  open([row('1'), row('2')])
  expect(screen.queryByRole('option', { name: 'GRUPO ANTIGO' })).toBeNull()

  await user.selectOptions(screen.getByLabelText('Grupo'), 'CUTELARIA')
  await user.selectOptions(screen.getByLabelText('Categoria'), 'CANIVETES')
  await user.click(screen.getByRole('button', { name: 'Salvar' }))

  expect(mutate.mock.calls[0][0]).toEqual({
    skus: ['1', '2'],
    group: 'CUTELARIA',
    category: 'CANIVETES',
    subcategory: '',
  })
})

test('permite escrever uma categoria nova e exige a categoria ao trocar o grupo', async () => {
  const user = userEvent.setup()
  open([row('1')])

  await user.selectOptions(screen.getByLabelText('Grupo'), 'CUTELARIA')
  await user.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(await screen.findByText('Informe a categoria.')).toBeInTheDocument()
  expect(mutate).not.toHaveBeenCalled()

  await user.selectOptions(screen.getByLabelText('Categoria'), '+ Nova categoria…')
  await user.type(screen.getByLabelText('Categoria'), 'Afiadores')
  await user.click(screen.getByRole('button', { name: 'Salvar' }))
  expect(mutate.mock.calls[0][0]).toMatchObject({ group: 'CUTELARIA', category: 'Afiadores' })
})
