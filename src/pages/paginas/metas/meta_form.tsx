import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import Modal from '../../../components/modal/modal'
import MsgNok from '../../../components/msg_nok/msg_nok'
import { type Loja, type Porte, useSalvarMeta } from './metas_api'
import { mesAno, reais } from './metas_utils'

const valor = z.coerce
  .number('Informe um valor em reais')
  .positive('Informe um valor maior que zero')
const schema = z.object({
  revenue: valor,
  mix_per_sale: valor,
  avg_ticket: valor,
  size: z.enum(['', 'P', 'M', 'G', 'GG']),
  following: z.boolean(),
})
type Entrada = z.input<typeof schema>
type Metas = z.output<typeof schema>

const CAMPOS: { nome: 'revenue' | 'mix_per_sale' | 'avg_ticket'; label: string }[] = [
  { nome: 'revenue', label: 'Faturamento do mês (R$)' },
  { nome: 'mix_per_sale', label: 'Itens fora da farda, por venda (R$)' },
  { nome: 'avg_ticket', label: 'Ticket médio (R$)' },
]
const PORTES: { valor: '' | Porte; label: string }[] = [
  { valor: '', label: 'Em montagem: a equipe não vê' },
  { valor: 'P', label: 'P: R$ 600 por vendedor' },
  { valor: 'M', label: 'M: R$ 800 por vendedor' },
  { valor: 'G', label: 'G: R$ 1.000 por vendedor' },
  { valor: 'GG', label: 'GG: R$ 1.650 por vendedor' },
]

/** Meta e porte de uma loja num mês (só admin; a API confere de novo). */
export default function MetaForm({
  loja,
  mes,
  onClose,
  onSaved,
}: {
  loja: Loja
  mes: string
  onClose: () => void
  onSaved: () => void
}) {
  const salvar = useSalvarMeta()
  const { goal, average } = loja
  const inicial = (v?: string) => (v ? String(Number(v)) : '')
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Entrada, unknown, Metas>({
    resolver: zodResolver(schema),
    defaultValues: {
      revenue: inicial(goal?.revenue),
      mix_per_sale: inicial(goal?.mix_per_sale),
      avg_ticket: inicial(goal?.avg_ticket),
      size: goal?.size ?? '',
      following: false,
    },
  })

  function onSubmit(m: Metas) {
    salvar.mutate(
      {
        store: loja.store_id,
        month: mes,
        revenue: m.revenue.toFixed(2),
        mix_per_sale: m.mix_per_sale.toFixed(2),
        avg_ticket: m.avg_ticket.toFixed(2),
        size: m.size || null,
        following: m.following,
      },
      { onSuccess: onSaved },
    )
  }

  return (
    <Modal
      open
      titulo={`Meta de ${mesAno(mes)}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn sm" onClick={onClose}>
            Cancelar
          </button>
          <button
            type="submit"
            form="meta-form"
            className="btn sm primary"
            disabled={salvar.isPending}
          >
            {salvar.isPending ? 'Salvando…' : 'Salvar'}
          </button>
        </>
      }
    >
      <form
        id="meta-form"
        className="metas-form"
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        noValidate
      >
        {salvar.isError && (
          <MsgNok titulo="Não foi possível salvar" mensagem={salvar.error.message} />
        )}
        <p className="muted metas-form-loja">{loja.name}</p>
        {CAMPOS.map(({ nome, label }) => (
          <div key={nome} className="field">
            <label htmlFor={`meta-${nome}`}>{label}</label>
            <input
              id={`meta-${nome}`}
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              aria-invalid={errors[nome] ? true : undefined}
              aria-describedby={errors[nome] ? `meta-${nome}-erro` : undefined}
              {...register(nome)}
            />
            {errors[nome] && (
              <span id={`meta-${nome}-erro`} className="metas-erro" role="alert">
                {errors[nome]?.message}
              </span>
            )}
          </div>
        ))}
        <div className="field">
          <label htmlFor="meta-size">Porte da loja</label>
          <select id="meta-size" {...register('size')}>
            {PORTES.map((p) => (
              <option key={p.valor} value={p.valor}>
                {p.label}
              </option>
            ))}
          </select>
          {average && (
            <span className="metas-nota">
              Média dos últimos {average.months} meses: {reais(average.revenue)}, faixa de loja{' '}
              {average.size}.
            </span>
          )}
        </div>
        <label className="metas-marcar">
          <input type="checkbox" {...register('following')} />
          Usar o porte, o ticket e os itens fora da farda também nos próximos meses do ano
        </label>
      </form>
    </Modal>
  )
}
