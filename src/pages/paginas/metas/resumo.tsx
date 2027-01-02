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
export function Situacao({ loja, bonus, mes }: { loja: Loja; bonus: Bonus; mes: string }) {
  const { closing, progress, actual } = loja
  const falta = Number(bonus.gate_value) - Number(actual.store_revenue)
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
        <strong>Nada liberado{progress.state === 'over' ? '' : ' ainda'}.</strong> O bônus só abre
        quando a loja chega a {pct(CHAVE)} da meta de faturamento.{' '}
        {progress.state === 'over' ? 'Faltaram' : 'Faltam'} {reais(falta)}.
      </p>
    )
  }
  return (
    <p>
      <strong>Bônus aberto.</strong>{' '}
      {Number(bonus.reached) === 0
        ? 'Mas nenhuma meta chegou a 90%, onde começa a pagar.'
        : progress.state === 'over'
          ? 'O mês terminou: falta só o fechamento.'
          : 'O valor ainda muda: itens fora da farda e ticket são médias e vão até o fim do mês.'}
      {Number(bonus.boost) > 0 &&
        ` O faturamento passou da meta e soma ${pct(bonus.boost)} no bônus todo.`}
    </p>
  )
}

/** Marcos do faturamento: onde o bônus destrava, sobe e acelera. */
export function Regua({ loja, bonus }: { loja: Loja; bonus: Bonus }) {
  const meta = Number(bonus.metrics.revenue.goal)
  const ratio = Number(bonus.metrics.revenue.ratio ?? 0)
  const vendido = Number(loja.actual.store_revenue)
  const proximo = MARCOS.findIndex((m) => ratio < m.ratio)
  return (
    <div className="metas-regua">
      <div className="metas-regua-topo">
        <span className="metas-faturado">
          <strong className="display-num">{reais(vendido)}</strong>{' '}
          <span>já faturado no mês, de {reais(meta)}</span>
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

/** Se a venda seguir no ritmo de agora, onde o mês termina. */
export function Projecao({ loja }: { loja: Loja }) {
  const { projection } = loja.progress
  if (loja.closing || !projection?.bonus) return null
  return (
    <p className="metas-projecao">
      No ritmo de agora, a loja fecharia o mês em {pct(projection.ratio)} da meta (
      {reais(projection.revenue)}) e {EQUIPE[loja.channel].cada} receberia{' '}
      <strong>{reaisBonus(projection.bonus.total)}</strong>.
    </p>
  )
}

/** Quanto falta vender hoje, quanto já saiu e quanto tempo ainda há. Só com o mês em andamento. */
export function Numeros({ loja, hoje }: { loja: Loja; hoje: string }) {
  const { progress, actual } = loja
  if (progress.state !== 'open') return null
  const equipe = EQUIPE[loja.channel]
  const hojeVendido = vendidoHoje(loja, hoje)
  const batida = progress.today_goal !== null && Number(progress.today_goal) === 0
  const precisa =
    progress.today_goal === null
      ? 'Loja fechada'
      : batida
        ? 'Meta batida'
        : reais(progress.today_goal)
  const daLoja = Number(actual.store_revenue)
  const parteDaLoja = daLoja > 0 ? Number(actual.revenue) / daLoja : 0
  return (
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
  )
}

/** O bônus de agora, com o que ele pode dar no mês. Verde só com o mês fechado. */
export function Valor({ loja, bonus }: { loja: Loja; bonus: Bonus }) {
  const { closing, progress } = loja
  const total = closing ? closing.amount : bonus.total
  const titulo = closing
    ? 'Bônus fechado'
    : progress.state === 'over'
      ? 'Bônus do mês'
      : bonus.unlocked
        ? 'Bônus se o mês fechasse hoje'
        : 'Bônus liberado'
  const firme = Number(total) > 0 && (closing !== null || progress.state === 'over')
  return (
    <div className="metas-hero-valor">
      <span className="metas-hero-label">
        {titulo}, {EQUIPE[loja.channel].por}
      </span>
      <strong className={firme ? 'display-num ganho' : 'display-num'}>{reaisBonus(total)}</strong>
      <span className="muted">
        de {reaisBonus(bonus.full)} com as metas batidas, até {reaisBonus(bonus.max)} com o
        acelerador
      </span>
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
  return (
    <section className="card metas-resumo" aria-label="Bônus do mês">
      <div className="metas-hero">
        <Valor loja={loja} bonus={bonus} />
        <div className="metas-hero-texto">
          <Situacao loja={loja} bonus={bonus} mes={mes} />
          <Projecao loja={loja} />
        </div>
      </div>
      <Numeros loja={loja} hoje={hoje} />
      <Regua loja={loja} bonus={bonus} />
    </section>
  )
}
