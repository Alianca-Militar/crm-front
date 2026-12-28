import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { call, client, type Schemas } from '../../../lib/api_client'

export type ProductRow = Schemas['ProductRow']
export type ProductOptions = Schemas['ProductOptions']
export type ProductClassify = Schemas['ProductClassifyRequest']
export type Pending = 'category' | 'cost' | 'price'

export const PAGE_SIZE = 50
/** Limite de códigos por troca (sales/products_api.py). */
export const MAX_SELECTION = 200

/** Filtros da tela (vazio = sem filtro). */
export type ProductFilters = {
  q: string
  group: string
  category: string
  pending: Pending | ''
}

const productsKey = ['products'] as const

export function useProducts(f: ProductFilters, page: number) {
  return useQuery({
    queryKey: [...productsKey, 'list', f, page],
    queryFn: () =>
      call(
        client.GET('/api/products/', {
          params: {
            query: {
              q: f.q.trim() || undefined,
              // Sem categoria não tem grupo nem categoria para filtrar.
              group: f.pending === 'category' ? undefined : f.group || undefined,
              category: f.pending === 'category' ? undefined : f.category || undefined,
              pending: f.pending || undefined,
              page,
            },
          },
        }),
      ),
    placeholderData: keepPreviousData,
  })
}

export function useProductOptions() {
  return useQuery({
    queryKey: [...productsKey, 'options'],
    queryFn: () => call(client.GET('/api/products/filter-options/')),
  })
}

/** Quem mudou a categoria na tela. Vendido sem cadastro (id vazio) ainda não tem histórico. */
export function useProductHistory(id: number | null) {
  return useQuery({
    queryKey: [...productsKey, 'history', id],
    queryFn: () =>
      call(client.GET('/api/products/{id}/history/', { params: { path: { id: id ?? 0 } } })),
    enabled: id !== null,
  })
}

export function useClassifyProducts() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: ProductClassify) =>
      call(client.POST('/api/products/classify/', { body: data })),
    // O relatório, a Home e os filtros de campanha usam a mesma classificação.
    onSuccess: () => queryClient.invalidateQueries(),
  })
}
