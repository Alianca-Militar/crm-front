import { dicas } from './dicas'
import EvolucaoChart from './evolucao_chart'
import { EQUIPE, explica, NOME, quandoVale } from './equipes'
import type { Bonus, Chave, Loja } from './metas_api'
import { DEGRAUS, evolucao, pct, reais, reaisBonus, situacao } from './metas_utils'

/** Uma meta: resultado, degraus que liberam dinheiro, evolução do mês e o que fazer. */
export default function MetricaCard({
  loja,
  bonus,
  chave,
  hoje,
}: {
  loja: Loja
  bonus: Bonus
  chave: Chave
  hoje: string
}) {
  const m = bonus.metrics[chave]
  if (!m) return null
  const estado = situacao(m, bonus.unlocked)
  const titulo = `metas-${chave}`

  if (estado === 'montagem') {
    return (
      <section className="card metas-card" aria-labelledby={titulo}>
        <div className="card-head">
          <h2 id={titulo} className="card-title">
            {NOME[chave]}
          </h2>
          <span className="badge tone-gray">Em montagem</span>
        </div>
        <p className="metas-explica">{explica(chave, loja.channel)}</p>
        <p className="metas-vazio">
          Vai valer {reaisBonus(m.full)} {EQUIPE[loja.channel].por} {quandoVale(chave)}. Até lá,
          fica fora da conta do bônus.
        </p>
      </section>
    )
  }

  const ratio = Number(m.ratio ?? 0)
  const lista = dicas(loja, chave, m)
  const vendas = chave === 'revenue' ? Number(loja.actual.store_revenue) : loja.actual.orders
  const vendeu = m.value !== null && vendas > 0
  const passou = loja.progress.state === 'over'
  return (
    <section className="card metas-card" aria-labelledby={titulo}>
      <div className="card-head">
        <h2 id={titulo} className="card-title">
          {NOME[chave]}
        </h2>
        {estado === 'liberado' && (
          <span className="badge tone-green">{reaisBonus(m.released)} liberados</span>
        )}
        {estado === 'guardado' && (
          <span className="badge tone-yellow">{reaisBonus(m.reached)} esperando destravar</span>
        )}
        {estado === 'zero' && <span className="badge tone-gray">Ainda não liberou</span>}
      </div>
      <p className="metas-explica">{explica(chave, loja.channel)}</p>

      <div className="metas-valor">
        <strong className="display-num">{vendeu ? reais(m.value) : '—'}</strong>
        <span className="muted">
          meta {reais(m.goal)}
          {chave !== 'revenue' && ' por venda'}
        </span>
        {vendeu && (
          <strong className={ratio >= 1 ? 'metas-pct ganho' : 'metas-pct'}>{pct(ratio)}</strong>
        )}
      </div>

      <ol className="metas-degraus" aria-label={`Degraus de ${NOME[chave]}`}>
        {DEGRAUS.map((d) => {
          const feito = ratio >= d.ratio
          return (
            <li key={d.ratio} className={feito ? 'feito' : undefined}>
              <span>
                {feito && <span aria-hidden="true">✓ </span>}
                {pct(d.ratio)}
              </span>
              <strong>{reaisBonus(Number(m.full) * d.parte)}</strong>
              <span className="metas-degrau-alvo">{reais(Number(m.goal) * d.ratio)}</span>
              {feito && <span className="sr-only">alcançado</span>}
            </li>
          )
        })}
      </ol>

      {vendeu && chave !== 'nps' && chave !== 'sla' && (
        <EvolucaoChart
          pontos={evolucao(loja.days, chave, Number(m.goal), hoje)}
          nome={NOME[chave]}
        />
      )}

      {lista.length > 0 && (
        <div className="metas-dicas">
          <h3>Como chegar lá</h3>
          <ul>
            {lista.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
      )}
      {ratio >= 1 && (
        <p className="metas-batida">
          {passou
            ? 'Meta batida no mês.'
            : chave === 'revenue'
              ? 'Meta batida. Agora vale o acelerador: 110% soma 10% e 120% soma 20% no bônus todo.'
              : 'Meta batida. Agora é manter a média até o fim do mês.'}
        </p>
      )}
    </section>
  )
}
