import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { call, client, type Schemas } from '../../../lib/api_client'

export type Painel = Schemas['GoalsPanel']
export type Loja = Painel['stores'][number]
export type Bonus = NonNullable<Loja['bonus']>
export type Chave = keyof Bonus['metrics']
export type Metrica = NonNullable<Bonus['metrics'][Chave]>
export type Dia = Loja['days'][number]
export type MesDoAno = Loja['year'][number]
export type Fechamento = NonNullable<Loja['closing']>
export type Porte = NonNullable<NonNullable<Loja['goal']>['size']>
export type MetaNova = Schemas['GoalUpdateRequest']
export type FechamentoNovo = Schemas['ClosingCreateRequest']

const KEY = ['goals'] as const
const A_CADA = 5 * 60_000 // a venda das lojas chega a cada meia hora

/** Metas, vendas e bônus do mês ("2027-03-01"). Sem mês: o de hoje, ou o próximo com meta. */
export function usePainel(mes: string | null, enabled = true) {
  return useQuery({
    enabled,
    queryKey: [...KEY, mes],
    queryFn: () =>
      call(client.GET('/api/goals/', { params: { query: mes ? { month: mes } : {} } })),
    placeholderData: keepPreviousData,
    refetchInterval: A_CADA,
  })
}

/** As mudanças devolvem o painel do mês já atualizado. */
function useMudanca<T>(mutationFn: (data: T) => Promise<Painel>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (painel) => {
      queryClient.setQueryData([...KEY, painel.month], painel)
      return queryClient.invalidateQueries({ queryKey: KEY })
    },
  })
}

export const useSalvarMeta = () =>
  useMudanca((data: MetaNova) => call(client.PUT('/api/goals/', { body: data })))

export const useFecharMes = () =>
  useMudanca((data: FechamentoNovo) => call(client.POST('/api/goals/closings/', { body: data })))

/** Marca o dia do pagamento (null desmarca). */
export const useMarcarPago = () =>
  useMudanca(({ id, paid_on }: { id: number; paid_on: string | null }) =>
    call(
      client.PATCH('/api/goals/closings/{id}/', { params: { path: { id } }, body: { paid_on } }),
    ),
  )

export const useReabrirMes = () =>
  useMudanca((id: number) =>
    call(client.DELETE('/api/goals/closings/{id}/', { params: { path: { id } } })),
  )

export const urlExcel = (id: number) => `/api/goals/closings/${id}/export/`
