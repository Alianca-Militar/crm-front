import { EQUIPE, NOME, quandoVale } from '../metas/equipes'
import EvolucaoChart from '../metas/evolucao_chart'
import type { Bonus, Chave, Loja } from '../metas/metas_api'
import { DEGRAUS, evolucao, pct, reais, reaisBonus, situacao } from '../metas/metas_utils'
import { Numeros, Projecao, Regua, Situacao, Valor } from '../metas/resumo'

const CHAVES: Chave[] = ['revenue', 'mix', 'ticket', 'sla', 'nps']

/** NPS e SLA são nota, não dinheiro. */
const valorDe = (chave: Chave, valor: string | number | null) =>
  valor === null
    ? '—'
    : chave === 'sla' || chave === 'nps'
      ? Number(valor).toLocaleString('pt-BR')
      : reais(valor)
const unidade = (chave: Chave) => (chave === 'mix' || chave === 'ticket' ? ' por venda' : '')

/** Uma meta para ler de longe: resultado, degraus, gráfico e o próximo passo. */
function Meta({
  loja,
  bonus,
  chave,
  hoje,
  escala,
}: {
  loja: Loja
  bonus: Bonus
  chave: Chave
  hoje: string
  escala: number
}) {
  const m = bonus.metrics[chave]
  if (!m) return null
  const titulo = `tela-${chave}`
  const ratio = Number(m.ratio ?? 0)
  const vendas = chave === 'revenue' ? Number(loja.actual.store_revenue) : loja.actual.orders
  const vendeu = m.value !== null && vendas > 0
  const estado = situacao(m, bonus.unlocked)
  return (
    <section className="card tela-meta" aria-labelledby={titulo}>
      <div className="tela-meta-topo">
        <h2 id={titulo}>{NOME[chave]}</h2>
        {estado === 'liberado' && (
          <span className="badge tone-green">{reaisBonus(m.released)} liberados</span>
        )}
        {estado === 'guardado' && (
          <span className="badge tone-yellow">{reaisBonus(m.reached)} esperando destravar</span>
        )}
      </div>
      <div className="metas-valor">
        <strong className="display-num">{vendeu ? valorDe(chave, m.value) : '—'}</strong>
        <span className="muted">
          meta {valorDe(chave, m.goal)}
          {unidade(chave)}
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
              {feito && <span className="sr-only">alcançado</span>}
            </li>
          )
        })}
      </ol>
      {vendeu && chave !== 'nps' && chave !== 'sla' && (
        <EvolucaoChart
          pontos={evolucao(loja.days, chave, Number(m.goal), hoje)}
          nome={NOME[chave]}
          escala={escala}
        />
      )}
      {loja.progress.state !== 'over' && (
        <p className="tela-proximo">
          {m.next ? (
            <>
              Próximo passo: <strong>{valorDe(chave, Math.ceil(Number(m.next.value)))}</strong>
              {unidade(chave)} libera <strong>{reaisBonus(m.next.amount)}</strong>.
            </>
          ) : (
            <strong>Meta batida.</strong>
          )}
        </p>
      )}
    </section>
  )
}

/** Os números de uma equipe: o bônus, o faturamento da loja e cada meta. */
export default function NumerosEquipe({
  loja,
  bonus,
  mes,
  hoje,
  escala,
}: {
  loja: Loja
  bonus: Bonus
  mes: string
  hoje: string
  escala: number
}) {
  const valendo = CHAVES.filter((c) => bonus.metrics[c]?.active)
  const montagem = CHAVES.filter((c) => bonus.metrics[c] && !bonus.metrics[c].active)
  return (
    <div className="tela-numeros">
      <section className="card-dark tela-bonus" aria-label="Bônus do mês">
        <Valor loja={loja} bonus={bonus} />
        <div className="tela-bonus-texto">
          <Situacao loja={loja} bonus={bonus} mes={mes} />
          <Projecao loja={loja} />
        </div>
      </section>
      <section className="card tela-faturamento" aria-label="Faturamento da loja">
        <Numeros loja={loja} hoje={hoje} />
        <Regua loja={loja} bonus={bonus} />
      </section>
      <div className="tela-metas">
        {valendo.map((c) => (
          <Meta key={c} loja={loja} bonus={bonus} chave={c} hoje={hoje} escala={escala} />
        ))}
      </div>
      {montagem.length > 0 && (
        <ul className="tela-montagem" aria-label="Metas em montagem">
          {montagem.map((c) => (
            <li key={c}>
              <strong>{NOME[c]}</strong> em montagem: vai valer {reaisBonus(bonus.metrics[c]!.full)}{' '}
              {EQUIPE[loja.channel].por} {quandoVale(c)}.
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
