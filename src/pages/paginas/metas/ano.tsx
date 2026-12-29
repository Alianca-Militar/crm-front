import { EQUIPE } from './equipes'
import type { Loja } from './metas_api'
import { nomeMes, pct, reais, reaisBonus } from './metas_utils'

/** Os 12 meses: meta, venda e quanto o bônus deu em cada um. */
export default function Ano({ loja, mes }: { loja: Loja; mes: string }) {
  const { coluna } = EQUIPE[loja.channel]
  return (
    <section className="card metas-ano" aria-labelledby="metas-ano">
      <h2 id="metas-ano" className="card-title">
        O ano de {mes.slice(0, 4)}
      </h2>
      <div className="table-wrap">
        <table className="table compact">
          <thead>
            <tr>
              <th>Mês</th>
              <th className="num">Meta</th>
              <th className="num">Vendido</th>
              <th className="num">%</th>
              {coluna && <th className="num">{coluna}</th>}
              <th className="num">Fora da farda</th>
              <th className="num">Ticket</th>
              <th className="num">Bônus</th>
            </tr>
          </thead>
          <tbody>
            {loja.year.map(({ month, goal, actual, bonus }) => {
              const daLoja = Number(actual.store_revenue)
              const vendeu = actual.orders > 0
              const meta = goal ? Number(goal.revenue) : null
              return (
                <tr key={month} className={month === mes ? 'metas-hoje' : undefined}>
                  <td className="metas-mes">{nomeMes(month)}</td>
                  <td className="num">{reais(meta)}</td>
                  <td className="num">{daLoja > 0 ? reais(daLoja) : '—'}</td>
                  <td className="num">{daLoja > 0 && meta ? pct(daLoja / meta) : '—'}</td>
                  {coluna && <td className="num">{vendeu ? reais(actual.revenue) : '—'}</td>}
                  <td className="num">{vendeu ? reais(actual.mix_per_sale) : '—'}</td>
                  <td className="num">{vendeu ? reais(actual.avg_ticket) : '—'}</td>
                  <td className="num strong">{bonus === null ? '—' : reaisBonus(bonus)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {Number(loja.actual.ungrouped) > 0 && (
        <p className="metas-nota">
          {reais(loja.actual.ungrouped)} em produtos sem categoria não contam fora da farda neste
          mês.
        </p>
      )}
    </section>
  )
}
