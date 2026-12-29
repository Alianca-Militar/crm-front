import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import Modal from '../../../components/modal/modal'
import MsgNok from '../../../components/msg_nok/msg_nok'
import { formatDateTime } from '../../../lib/format'
import {
  type ProductClassify,
  type ProductOptions,
  type ProductRow,
  useClassifyProducts,
  useProductHistory,
} from './produtos_api'

const schema = z.object({
  group: z.string().min(1, 'Escolha o grupo.'),
  category: z.string().trim().min(1, 'Informe a categoria.').max(60, 'Até 60 letras.'),
  subcategory: z.string().trim().max(60, 'Até 60 letras.'),
})

type FormValues = z.infer<typeof schema>

/** Opção da lista que abre o campo para escrever uma categoria nova. */
const NOVA = '__nova__'

/** O valor, se for o mesmo em todos os produtos escolhidos. */
function shared(products: ProductRow[], field: 'group' | 'category' | 'subcategory'): string {
  const first = products[0]?.[field] ?? ''
  return products.every((p) => (p[field] ?? '') === first) ? first : ''
}

type Props = {
  products: ProductRow[]
  groups: ProductOptions['groups']
  onClose: () => void
  onSaved: (message: string) => void
}

/** Muda a categoria de um ou vários produtos de uma vez (ex.: todos os tamanhos). */
export default function CategoriaForm({ products, groups: all, onClose, onSaved }: Props) {
  // Grupo que só existe em cadastro antigo aparece no filtro da tela, mas não recebe produto.
  const groups = all.filter((g) => g.official)
  const save = useClassifyProducts()
  const [error, setError] = useState<string | null>(null)
  const [novaCategoria, setNovaCategoria] = useState(false)
  const single = products.length === 1 ? products[0] : null
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      group: shared(products, 'group'),
      category: shared(products, 'category'),
      subcategory: shared(products, 'subcategory'),
    },
  })
  const [groupName, categoryName] = useWatch({ control, name: ['group', 'category'] })
  const categories = groups.find((g) => g.name === groupName)?.categories ?? []
  const known = categories.find((c) => c.name === categoryName.trim().toUpperCase())

  function onSubmit(values: FormValues) {
    setError(null)
    save.mutate(
      {
        ...values,
        group: values.group as ProductClassify['group'],
        skus: products.map((p) => p.sku),
      },
      {
        onSuccess: ({ updated, created }) => {
          const total = updated + created
          onSaved(
            total === 0
              ? 'Nada mudou: os produtos já estavam nessa categoria.'
              : `${total.toLocaleString('pt-BR')} ${total === 1 ? 'produto foi' : 'produtos foram'} para ${values.group} › ${values.category.toUpperCase()}.`,
          )
        },
        onError: (err) => setError(err.message),
      },
    )
  }

  const fieldError = (name: keyof FormValues) =>
    errors[name] && (
      <span className="produtos-error" role="alert">
        {errors[name]?.message}
      </span>
    )

  return (
    <Modal
      open
      titulo={single ? 'Editar categoria' : `Mudar a categoria de ${products.length} produtos`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn sm" onClick={onClose}>
            Cancelar
          </button>
          <button
            type="submit"
            form="categoria-form"
            className="btn sm primary"
            disabled={save.isPending}
          >
            {save.isPending ? 'Salvando…' : 'Salvar'}
          </button>
        </>
      }
    >
      <form
        id="categoria-form"
        className="produtos-form"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
      >
        {error && <MsgNok titulo="Não foi possível salvar" mensagem={error} />}

        <ul className="produtos-escolhidos">
          {products.slice(0, 5).map((p) => (
            <li key={p.sku}>
              {p.name} <span className="mono muted">{p.sku}</span>
            </li>
          ))}
          {products.length > 5 && <li className="muted">e mais {products.length - 5}</li>}
        </ul>

        <div className="field">
          <label htmlFor="cat-grupo">Grupo</label>
          <select
            id="cat-grupo"
            {...register('group', {
              onChange: () => {
                // Categoria é de um grupo só: trocar o grupo limpa o que era do outro.
                setNovaCategoria(false)
                setValue('category', '')
                setValue('subcategory', '')
              },
            })}
          >
            <option value="">Escolha…</option>
            {groups.map((g) => (
              <option key={g.name} value={g.name}>
                {g.name}
              </option>
            ))}
          </select>
          {fieldError('group')}
        </div>

        <div className="field">
          <label htmlFor="cat-categoria">Categoria</label>
          {novaCategoria || categories.length === 0 ? (
            <input
              id="cat-categoria"
              autoComplete="off"
              placeholder="Nome da nova categoria"
              {...register('category')}
            />
          ) : (
            <select
              id="cat-categoria"
              value={categoryName}
              onChange={(e) => {
                const nova = e.target.value === NOVA
                setNovaCategoria(nova)
                setValue('category', nova ? '' : e.target.value, { shouldValidate: !nova })
              }}
            >
              <option value="">Escolha…</option>
              {categories.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
              <option value={NOVA}>+ Nova categoria…</option>
            </select>
          )}
          {fieldError('category')}
        </div>

        <div className="field">
          <label htmlFor="cat-subcategoria">Subcategoria (opcional)</label>
          <input
            id="cat-subcategoria"
            list="cat-subcategorias"
            autoComplete="off"
            placeholder="Em branco: fica como está"
            {...register('subcategory')}
          />
          <datalist id="cat-subcategorias">
            {known?.subcategories.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          {fieldError('subcategory')}
        </div>

        {single && <Historico id={single.id} />}
      </form>
    </Modal>
  )
}

function Historico({ id }: { id: number | null }) {
  const history = useProductHistory(id)
  if (id === null || !history.data) return null
  return (
    <section className="produtos-historico" aria-label="Histórico">
      <h3>Quem mudou</h3>
      {history.data.length === 0 && (
        <p className="muted">Ninguém mudou a categoria por esta tela ainda.</p>
      )}
      <ul>
        {history.data.map((h) => (
          <li key={h.occurred_at}>
            <span>
              <strong>{h.actor}</strong> · {formatDateTime(h.occurred_at)}
            </span>
            <span className="muted">
              {h.before} → {h.after}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
