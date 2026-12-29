import { formatDate } from '../../../lib/format'
import { EQUIPE } from './equipes'
import type { Bonus, Loja } from './metas_api'
import {
  CHAVE,
  diaMes,
  MARCOS,
  nomeMes,
  pct,
  plural,
  reais,
  reaisBonus,
  vendidoHoje,
} from './metas_utils'

/** A frase que explica o número grande: travado, destravado, fechado ou ainda por começar. */
function Situacao({ loja, bonus, mes }: { loja: Loja; bonus: Bonus; mes: string }) {
  const { closing, progress, actual } = loja
  const falta = Number(bonus.gate_value) - Number(actual.store_revenue)
  const guardado = Number(bonus.reached)
  if (closing) {
    return (
      <p>
        <strong>Mês fechado.</strong>{' '}
        {closing.paid_on
          ? `Pagamento feito em ${formatDate(closing.paid_on)}.`
          : 'O pagamento entra na próxima folha.'}
      </p>
    )
  }
  if (progress.state === 'future') {
    return (
      <p>
        <strong>Começa em {diaMes(mes)}.</strong> A meta da loja em {nomeMes(mes)} é{' '}
        {reais(bonus.metrics.revenue.goal)}.
      </p>
    )
  }
  if (!bonus.unlocked) {
    return (
      <p>
        <strong>Bônus travado.</strong> Ele destrava quando a loja chega a {pct(CHAVE)} da meta de
        faturamento. {progress.state === 'over' ? 'Faltaram' : 'Faltam'} {reais(falta)}.
        {guardado > 0 && ` Já há ${reaisBonus(guardado)} conquistados nas metas, esperando isso.`}
      </p>
    )
  }
  return (
    <p>
      <strong>Bônus destravado.</strong>{' '}
      {guardado > 0
        ? 'Cada degrau alcançado já vale.'
        : 'Mas nenhuma meta chegou a 90%, onde começa a liberar.'}
      {Number(bonus.boost) > 0 &&
        ` O faturamento passou da meta e soma ${pct(bonus.boost)} no bônus todo.`}
    </p>
  )
}

/** Marcos do faturamento: onde o bônus destrava, sobe e acelera. */
function Regua({ loja, bonus }: { loja: Loja; bonus: Bonus }) {
  const meta = Number(bonus.metrics.revenue.goal)
  const ratio = Number(bonus.metrics.revenue.ratio ?? 0)
  const vendido = Number(loja.actual.store_revenue)
  const proximo = MARCOS.findIndex((m) => ratio < m.ratio)
  return (
    <div className="metas-regua">
      <div className="metas-regua-topo">
        <span>
          Faturamento da loja: <strong>{reais(vendido)}</strong> de {reais(meta)}
        </span>
        <strong className="display-num">{pct(ratio)}</strong>
      </div>
      <div
        className="metas-barra"
        role="img"
        aria-label={`Faturamento em ${pct(ratio)} da meta; o bônus destrava em ${pct(CHAVE)}`}
      >
        <span style={{ width: `${Math.min(ratio / 1.2, 1) * 100}%` }} />
        {[CHAVE, 1].map((r) => (
          <i key={r} style={{ left: `${(r / 1.2) * 100}%` }}>
            <span>{pct(r)}</span>
          </i>
        ))}
      </div>
      <ol className="metas-marcos">
        {MARCOS.map((m, i) => {
          const feito = ratio >= m.ratio
          const falta = meta * m.ratio - vendido
          return (
            <li
              key={m.ratio}
              className={feito ? 'feito' : i === proximo ? 'proximo' : undefined}
              aria-current={i === proximo ? 'step' : undefined}
            >
              <span className="metas-marco-pct">{pct(m.ratio)}</span>
              <strong>{m.titulo === pct(m.ratio) ? 'Libera' : m.titulo}</strong>
              <span>{m.texto}</span>
              <span className="metas-marco-falta">
                {feito ? '✓ alcançado' : `faltam ${reais(falta)}`}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function Numero({ label, valor, nota }: { label: string; valor: string; nota?: string }) {
  return (
    <div className="metas-numero">
      <span className="kpi-label">{label}</span>
      <span className="display-num">{valor}</span>
      {nota && <span className="kpi-sub">{nota}</span>}
    </div>
  )
}

/** Topo da tela: quanto do bônus já saiu, por quê, e o que falta hoje. */
export default function Resumo({
  loja,
  bonus,
  mes,
  hoje,
}: {
  loja: Loja
  bonus: Bonus
  mes: string
  hoje: string
}) {
  const { progress, closing, actual } = loja
  const { projection } = progress
  const equipe = EQUIPE[loja.channel]
  const hojeVendido = vendidoHoje(loja, hoje)
  const batida = progress.today_goal !== null && Number(progress.today_goal) === 0
  const precisa =
    progress.today_goal === null
      ? 'Loja fechada'
      : batida
        ? 'Meta batida'
        : reais(progress.today_goal)
  const total = closing ? closing.amount : bonus.total
  const daLoja = Number(actual.store_revenue)
  const parteDaLoja = daLoja > 0 ? Number(actual.revenue) / daLoja : 0
  return (
    <section className="card metas-resumo" aria-label="Bônus do mês">
      <div className="metas-hero">
        <div className="metas-hero-valor">
          <span className="metas-hero-label">
            {closing ? 'Bônus fechado' : 'Bônus já liberado'}, {equipe.por}
          </span>
          <strong className={Number(total) > 0 ? 'display-num ganho' : 'display-num'}>
            {reaisBonus(total)}
          </strong>
          <span className="muted">
            de {reaisBonus(bonus.full)} com as metas batidas, até {reaisBonus(bonus.max)} com o
            acelerador
          </span>
        </div>
        <div className="metas-hero-texto">
          <Situacao loja={loja} bonus={bonus} mes={mes} />
          {!closing && projection?.bonus && (
            <p className="metas-projecao">
              No ritmo de agora, a loja fecha o mês em {pct(projection.ratio)} da meta (
              {reais(projection.revenue)}) e {equipe.cada} recebe{' '}
              <strong>{reaisBonus(projection.bonus.total)}</strong>.
            </p>
          )}
        </div>
      </div>
      {progress.state === 'open' && (
        <div className="metas-numeros">
          <Numero
            label="Precisa vender hoje"
            valor={precisa}
            nota={batida ? 'o que vier agora acelera o bônus' : 'para o mês fechar na meta'}
          />
          <Numero
            label="Vendido hoje"
            valor={reais(hojeVendido)}
            nota={
              progress.today_goal !== null && !batida && hojeVendido >= Number(progress.today_goal)
                ? 'Passou do necessário'
                : 'até a última carga da loja'
            }
          />
          <Numero
            label={equipe.vendas}
            valor={actual.orders.toLocaleString('pt-BR')}
            nota={
              loja.channel === 'all'
                ? `${reais(actual.revenue)} no total`
                : `${reais(actual.revenue)}, ${pct(parteDaLoja)} da loja`
            }
          />
          <Numero
            label="Ainda dá tempo"
            valor={plural(progress.open_days_left, 'dia', 'dias')}
            nota="de loja aberta, com hoje"
          />
        </div>
      )}
      <Regua loja={loja} bonus={bonus} />
    </section>
  )
}
