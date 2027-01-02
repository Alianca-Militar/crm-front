import { Degraus, Selo } from './degraus'
import { dicas } from './dicas'
import EvolucaoChart from './evolucao_chart'
import { EQUIPE, explica, NOME, quandoVale } from './equipes'
import type { Bonus, Chave, Loja } from './metas_api'
import { evolucao, pct, plural, reais, reaisBonus } from './metas_utils'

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
  const titulo = `metas-${chave}`

  if (!m.active) {
    return (
      <section className="card metas-card" aria-labelledby={titulo}>
        <div className="card-head">
          <h2 id={titulo} className="card-title">
            {NOME[chave]}
          </h2>
          <Selo loja={loja} chave={chave} m={m} destravado={bonus.unlocked} />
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
  const firme = chave === 'revenue' || passou
  return (
    <section className="card metas-card" aria-labelledby={titulo}>
      <div className="card-head">
        <h2 id={titulo} className="card-title">
          {NOME[chave]}
        </h2>
        <Selo loja={loja} chave={chave} m={m} destravado={bonus.unlocked} />
      </div>
      <p className="metas-explica">{explica(chave, loja.channel)}</p>

      <div className="metas-valor">
        <strong className="display-num">{vendeu ? reais(m.value) : '—'}</strong>
        <span className="muted">
          meta {reais(m.goal)}
          {chave !== 'revenue' && ' por venda'}
        </span>
        {vendeu && (
          <strong className={ratio >= 1 && firme ? 'metas-pct ganho' : 'metas-pct'}>
            {pct(ratio)}
          </strong>
        )}
      </div>

      <Degraus
        loja={loja}
        chave={chave}
        m={m}
        destravado={bonus.unlocked}
        nome={NOME[chave]}
        comAlvo
      />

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
        <p className={firme ? 'metas-batida' : 'metas-batida parcial'}>
          {passou
            ? 'Meta batida no mês.'
            : chave === 'revenue'
              ? 'Meta batida. Agora vale o acelerador: 110% soma 10% e 120% soma 20% no bônus todo.'
              : `Na meta hoje, com ${plural(loja.actual.orders, 'venda', 'vendas')}. A média muda a cada venda: o que vale é como ela fecha o mês.`}
        </p>
      )}
    </section>
  )
}
