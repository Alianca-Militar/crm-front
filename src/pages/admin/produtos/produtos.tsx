import { useRef, useState } from 'react'
import MsgNok from '../../../components/msg_nok/msg_nok'
import MsgOk from '../../../components/msg_ok/msg_ok'
import { formatDate, formatMoney } from '../../../lib/format'
import CategoriaForm from './categoria_form'
import {
  MAX_SELECTION,
  PAGE_SIZE,
  type Pending,
  type ProductFilters,
  type ProductRow,
  useProductOptions,
  useProducts,
} from './produtos_api'
import './produtos.css'

const EMPTY: ProductFilters = { q: '', group: '', category: '', pending: '' }

const ABAS: { key: Pending | ''; label: string }[] = [
  { key: '', label: 'Todos' },
  { key: 'category', label: 'Sem categoria' },
  { key: 'cost', label: 'Sem custo' },
  { key: 'price', label: 'Sem preço' },
]

const n = (value: number) => value.toLocaleString('pt-BR')

/** Cadastro de produtos: muda a categoria e mostra o que está pendente. */
export default function Produtos() {
  const [filters, setFilters] = useState<ProductFilters>(EMPTY)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  // A seleção vale entre páginas: por isso guarda a linha, não só o código.
  const [selected, setSelected] = useState<Map<string, ProductRow>>(new Map())
  const [editing, setEditing] = useState<ProductRow[] | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const list = useProducts(filters, page)
  const options = useProductOptions()

  const rows = list.data?.results ?? []
  const total = list.data?.count ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const semCategoria = filters.pending === 'category'
  const group = options.data?.groups.find((g) => g.name === filters.group)
  const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.sku))
  const overLimit = selected.size > MAX_SELECTION

  function update(patch: Partial<ProductFilters>) {
    setFilters((current) => ({ ...current, ...patch }))
    setPage(1)
  }

  // A busca espera a pessoa parar de digitar antes de consultar.
  function onSearch(value: string) {
    setSearch(value)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => update({ q: value }), 350)
  }

  function clear() {
    window.clearTimeout(timer.current)
    setSearch('')
    update({ q: '', group: '', category: '' })
  }

  function toggle(items: ProductRow[], on: boolean) {
    const next = new Map(selected)
    for (const item of items) {
      if (on) next.set(item.sku, item)
      else next.delete(item.sku)
    }
    setSelected(next)
  }

  return (
    <div className="page page-produtos">
      <div className="page-head">
        <div className="page-head-text">
          <h1 className="page-title">Produtos</h1>
          <p className="page-subtitle">
            Categoria usada nos relatórios, nas metas e nos filtros de campanha. A troca vale também
            para as vendas antigas.
          </p>
        </div>
      </div>

      {saved && <MsgOk mensagem={saved} onClose={() => setSaved(null)} />}

      <div role="tablist" aria-label="Pendências" className="seg-tabs">
        {ABAS.map((a) => (
          <button
            key={a.key}
            type="button"
            role="tab"
            aria-selected={a.key === filters.pending}
            className="seg-tab"
            onClick={() => update({ pending: a.key })}
          >
            {a.label}
            {a.key && options.data && (
              <span className="seg-tab-count">{n(options.data.pending[a.key])}</span>
            )}
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <div className="field wide">
          <label htmlFor="prod-q">Buscar</label>
          <input
            id="prod-q"
            type="search"
            placeholder="Nome, código ou código de barras"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
        {!semCategoria && (
          <>
            <div className="field">
              <label htmlFor="prod-grupo">Grupo</label>
              <select
                id="prod-grupo"
                value={filters.group}
                onChange={(e) => update({ group: e.target.value, category: '' })}
              >
                <option value="">Todos</option>
                {options.data?.groups.map((g) => (
                  <option key={g.name} value={g.name}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="prod-categoria">Categoria</label>
              <select
                id="prod-categoria"
                value={filters.category}
                disabled={!group}
                onChange={(e) => update({ category: e.target.value })}
              >
                <option value="">{group ? 'Todas' : 'Escolha o grupo'}</option>
                {group?.categories.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>

      {list.isError && <MsgNok titulo="Não foi possível carregar" mensagem={list.error.message} />}

      <div className="produtos-bar" aria-live="polite">
        {selected.size > 0 ? (
          <>
            <span>
              <strong>{n(selected.size)}</strong>{' '}
              {selected.size === 1 ? 'produto selecionado' : 'produtos selecionados'}
              {overLimit && ` · mude até ${MAX_SELECTION} por vez`}
            </span>
            <button type="button" className="btn sm" onClick={() => setSelected(new Map())}>
              Limpar seleção
            </button>
            <button
              type="button"
              className="btn sm primary"
              disabled={overLimit}
              onClick={() => setEditing([...selected.values()])}
            >
              Mudar categoria
            </button>
          </>
        ) : (
          <>
            <span>
              {list.data ? (
                <>
                  <strong>{n(total)}</strong> {total === 1 ? 'produto' : 'produtos'}
                </>
              ) : (
                'Carregando…'
              )}
              {list.isFetching && list.data && <span className="muted"> · atualizando…</span>}
            </span>
            {Boolean(search || filters.group) && (
              <button type="button" className="btn sm" onClick={clear}>
                Limpar filtros
              </button>
            )}
          </>
        )}
      </div>

      <div className="table-wrap">
        <table className="table produtos-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  aria-label="Selecionar todos desta página"
                  checked={allOnPage}
                  disabled={rows.length === 0}
                  onChange={(e) => toggle(rows, e.target.checked)}
                />
              </th>
              <th>Produto</th>
              <th>Categoria</th>
              <th className="num">Custo</th>
              <th className="num">Preço</th>
              <th className="num" title="Peças vendidas nos últimos 12 meses">
                Peças 12m
              </th>
              <th>Última venda</th>
              <th aria-label="Ações" />
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.sku}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`Selecionar ${p.name}`}
                    checked={selected.has(p.sku)}
                    onChange={(e) => toggle([p], e.target.checked)}
                  />
                </td>
                <td>
                  <span className="produtos-nome">{p.name}</span>
                  <span className="produtos-codigo mono">
                    {p.sku}
                    {p.corporation && ` · ${p.corporation}`}
                    {p.id === null && ' · fora do cadastro'}
                    {!p.active && ' · inativo'}
                  </span>
                </td>
                <td>
                  {p.group ? (
                    <>
                      <span className="produtos-grupo">{p.group}</span>
                      <span className="produtos-categoria">
                        {[p.category, p.subcategory].filter(Boolean).join(' › ')}
                      </span>
                    </>
                  ) : (
                    <span className="badge sm square tone-yellow">Sem categoria</span>
                  )}
                </td>
                <td className="num">{Number(p.cost) ? formatMoney(p.cost) : '—'}</td>
                <td className="num">{Number(p.price) ? formatMoney(p.price) : '—'}</td>
                <td className="num">{Number(p.sold_12m) ? n(Number(p.sold_12m)) : '—'}</td>
                <td className="nowrap">{formatDate(p.last_sale)}</td>
                <td className="nowrap">
                  <button
                    type="button"
                    className="btn xs"
                    aria-label={`Editar ${p.name}`}
                    onClick={() => setEditing([p])}
                  >
                    Editar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.isPending && <div className="table-empty">Carregando…</div>}
        {list.data && total === 0 && (
          <div className="table-empty">
            {semCategoria && !filters.q
              ? 'Tudo classificado: nenhum produto sem categoria.'
              : 'Nenhum produto encontrado com esses filtros.'}
          </div>
        )}
      </div>

      <div className="pager">
        <span>
          {total
            ? `Mostrando ${n((page - 1) * PAGE_SIZE + 1)}–${n(Math.min(page * PAGE_SIZE, total))} de ${n(total)}`
            : ''}
        </span>
        <div className="pager-buttons">
          <span className="produtos-page">
            Página {n(page)} de {n(pages)}
          </span>
          <button
            type="button"
            className="btn sm"
            disabled={!list.data?.previous}
            onClick={() => setPage(page - 1)}
          >
            Anterior
          </button>
          <button
            type="button"
            className="btn sm"
            disabled={!list.data?.next}
            onClick={() => setPage(page + 1)}
          >
            Próxima
          </button>
        </div>
      </div>

      {editing && (
        <CategoriaForm
          products={editing}
          groups={options.data?.groups ?? []}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setSaved(message)
            toggle(editing, false)
            setEditing(null)
            // Os itens saem da aba "Sem categoria": volta para uma página que ainda existe.
            if (semCategoria) setPage(1)
          }}
        />
      )}
    </div>
  )
}
