import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { DateRange } from '../../../components/date_range/date_range_utils'
import { ApiError, api, ensureCsrf, messageFor } from '../../../lib/api'
import { call, client, type Schemas } from '../../../lib/api_client'
import type { ProductLeaf } from './vendas_produto_utils'

/** Campanhas num período, independente de quando cada uma começou (valores em texto decimal). */
export type CampaignsReport = {
  /** Campanhas com envio no período. */
  campaigns: number
  /** Enviados, entregues e lidos pela data de cada status. */
  sent: number
  delivered: number
  read: number
  /** Links curtos das campanhas cuja janela passa pelo período; cliques feitos no período. */
  links: number
  clicks: number
  people: number
  /** Vendas atribuídas a uma campanha, feitas no período. */
  orders: number
  buyers: number
  revenue: string
  /** Custo dos envios do período; unpriced = envios sem preço no número. */
  cost: string
  unpriced: number
  daily: { day: string; total: string; campaign: string }[]
}

export function useCampaignsReport(range: DateRange) {
  const params = new URLSearchParams({ start: range.start, end: range.end })
  return useQuery({
    queryKey: ['reports', 'campaigns', range.start, range.end],
    queryFn: () => api<CampaignsReport>(`/reports/campaigns/?${params}`),
    placeholderData: keepPreviousData,
  })
}

/** Uma linha por subcategoria (valores em texto decimal). */
type ProductSalesRow = {
  group: string
  category: string
  subcategory: string
  amount: string
  gross: string
  discount: string
  quantity: string
  amount_with_cost: string
  cost: string
}

export function useProductsReport(range: DateRange) {
  const params = new URLSearchParams({ start: range.start, end: range.end })
  return useQuery({
    queryKey: ['reports', 'products', range.start, range.end],
    queryFn: async (): Promise<ProductLeaf[]> =>
      (await api<ProductSalesRow[]>(`/reports/products/?${params}`)).map((r) => ({
        grupo: r.group,
        categoria: r.category,
        subcategoria: r.subcategory,
        valor: Number(r.amount),
        bruto: Number(r.gross),
        desconto: Number(r.discount),
        qtd: Number(r.quantity),
        valorComCusto: Number(r.amount_with_cost),
        custo: Number(r.cost),
      })),
    placeholderData: keepPreviousData,
  })
}

export type CustomerBaseReport = Schemas['CustomerBaseReport']

/** Base de clientes: a foto de hoje; o período vale para vendas sem cliente e receita do RFM. */
export function useCustomerBaseReport(range: DateRange) {
  return useQuery({
    queryKey: ['reports', 'customers', range.start, range.end],
    queryFn: () =>
      call(
        client.GET('/api/reports/customers/', {
          params: { query: { start: range.start, end: range.end } },
        }),
      ),
    placeholderData: keepPreviousData,
  })
}

export type IndicatorsReport = Schemas['IndicatorsReport']

/** Indicadores (PA, ticket médio, markup, faturamento) contra os mesmos dias do ano anterior. */
export function useIndicatorsReport(range: DateRange) {
  return useQuery({
    queryKey: ['reports', 'indicators', range.start, range.end],
    queryFn: () =>
      call(
        client.GET('/api/reports/indicators/', {
          params: { query: { start: range.start, end: range.end } },
        }),
      ),
    placeholderData: keepPreviousData,
  })
}

export type StoreChannels = Schemas['StoreChannels']

/** Vendas online e presenciais do período, por loja e mês. */
export function useChannelsReport(range: DateRange) {
  return useQuery({
    queryKey: ['reports', 'channels', range.start, range.end],
    queryFn: () =>
      call(
        client.GET('/api/reports/channels/', {
          params: { query: { start: range.start, end: range.end } },
        }),
      ),
    placeholderData: keepPreviousData,
  })
}

export type NpsList = Schemas['NpsList']
export type NpsReport = Schemas['NpsReport']
export type NpsFigures = Schemas['NpsFigures']

/** Tamanho da lista do NPS de cada loja (o CRM já põe as vendas novas) e as exportações. */
export function useNpsLists() {
  return useQuery({
    queryKey: ['nps', 'lists'],
    queryFn: () => call(client.GET('/api/nps/lists/')),
    // Com envio pelo CRM em andamento, atualiza a fila a cada 30 s.
    refetchInterval: (query) =>
      query.state.data?.some((l) => l.sending.queued > 0) ? 30_000 : false,
  })
}

/** Põe a lista da loja na fila de envio do CRM (ou retoma a fila parada). */
export function useSendNps() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: { store: number; template: number }) =>
      call(client.POST('/api/nps/send/', { body })),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['nps'] }),
  })
}

/** Satisfação com o atendimento por loja, das pesquisas exportadas no período. */
export function useNpsReport(range: DateRange) {
  return useQuery({
    queryKey: ['nps', 'report', range.start, range.end],
    queryFn: () =>
      call(
        client.GET('/api/reports/nps/', {
          params: { query: { start: range.start, end: range.end } },
        }),
      ),
    placeholderData: keepPreviousData,
  })
}

/** Baixa o CSV da loja para a FastZap. Sem data, exporta a lista e ela zera; com data, baixa de novo. */
async function downloadNps(store: number, date?: string) {
  const token = await ensureCsrf()
  const response = await fetch('/api/nps/export/', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'X-CSRFToken': token, 'Content-Type': 'application/json' },
    body: JSON.stringify(date ? { store, date } : { store }),
  })
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null)
    const { message, fields } = messageFor(response.status, body)
    throw new ApiError(response.status, Object.values(fields)[0]?.[0] ?? message, fields)
  }
  const disposition = response.headers.get('Content-Disposition') ?? ''
  const name = /filename="([^"]+)"/.exec(disposition)?.[1] ?? 'nps.csv'
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

export function useExportNps() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ store, date }: { store: number; date?: string }) => downloadNps(store, date),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['nps'] }),
  })
}
