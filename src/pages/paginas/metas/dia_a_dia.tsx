import { EQUIPE } from './equipes'
import type { Loja } from './metas_api'
import { diaMes, reais } from './metas_utils'

const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const semana = (dia: string) => SEMANA[new Date(`${dia}T12:00:00`).getDay()]

/** Venda de cada dia de loja aberta, até hoje, com a meta do dia ao lado. */
export default function DiaADia({ loja, hoje }: { loja: Loja; hoje: string }) {
  const { coluna } = EQUIPE[loja.channel]
  const dias = loja.days
    .map((d, i) => ({
      ...d,
      meta: Number(d.goal_so_far ?? 0) - Number(loja.days[i - 1]?.goal_so_far ?? 0),
    }))
    .filter((d) => d.day <= hoje && (d.open || Number(d.store_revenue) > 0))
    .reverse()
  if (!dias.length) return null
  const max = Math.max(1, ...dias.map((d) => Math.max(Number(d.store_revenue), d.meta)))
  return (
    <section className="card metas-dias" aria-labelledby="metas-dias">
      <h2 id="metas-dias" className="card-title">
        Dia a dia
      </h2>
      <div className="table-wrap">
        <table className="table compact">
          <thead>
            <tr>
              <th>Dia</th>
              <th className="metas-dia-barra">Vendido contra a meta do dia</th>
              <th className="num">Vendido</th>
              <th className="num">Meta do dia</th>
              {coluna && <th className="num">{coluna}</th>}
              <th className="num">Vendas</th>
              <th className="num">Ticket</th>
              <th className="num">Fora da farda</th>
            </tr>
          </thead>
          <tbody>
            {dias.map((d) => {
              const vendido = Number(d.store_revenue)
              const daEquipe = Number(d.revenue)
              const bateu = d.meta > 0 && vendido >= d.meta
              return (
                <tr key={d.day} className={d.day === hoje ? 'metas-hoje' : undefined}>
                  <td className="nowrap">
                    {diaMes(d.day)} <span className="muted">{semana(d.day)}</span>
                  </td>
                  <td className="metas-dia-barra">
                    <span className={bateu ? 'metas-dia bateu' : 'metas-dia'} aria-hidden="true">
                      <span style={{ width: `${(vendido / max) * 100}%` }} />
                      {d.meta > 0 && <i style={{ left: `${(d.meta / max) * 100}%` }} />}
                    </span>
                  </td>
                  <td className="num strong">
                    {bateu && (
                      <span className="metas-check" title="Meta do dia batida">
                        ✓{' '}
                      </span>
                    )}
                    {reais(vendido)}
                  </td>
                  <td className="num">{d.meta > 0 ? reais(d.meta) : '—'}</td>
                  {coluna && <td className="num">{d.orders ? reais(daEquipe) : '—'}</td>}
                  <td className="num">{d.orders}</td>
                  <td className="num">{d.orders ? reais(daEquipe / d.orders) : '—'}</td>
                  <td className="num">{d.orders ? reais(Number(d.mix) / d.orders) : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="metas-nota">
        A meta do dia divide a meta do mês pelos dias de loja aberta. Sábado pesa 65% de um dia
        útil. O traço na barra é a meta.
      </p>
    </section>
  )
}
