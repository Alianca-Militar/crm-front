import type { Chave, Loja, Metrica } from './metas_api'
import { CHAVE, DEGRAUS, pct, reais, reaisBonus, situacao } from './metas_utils'

type Props = { loja: Loja; chave: Chave; m: Metrica; destravado: boolean }

/** O selo do cartão. Verde só com o valor que não pode mais cair. */
export function Selo({ loja, chave, m, destravado }: Props) {
  const fim = loja.progress.state === 'over'
  switch (situacao(m, chave, destravado, fim)) {
    case 'montagem':
      return <span className="badge tone-gray">Em montagem</span>
    case 'liberado':
      return <span className="badge tone-green">{reaisBonus(m.released)} liberados</span>
    case 'parcial':
      return (
        <span className="badge tone-yellow">{reaisBonus(m.released)} se o mês fechasse hoje</span>
      )
    case 'travado':
      return (
        <span className="badge tone-gray">
          {fim ? 'Não liberou' : `Travado: loja abaixo de ${pct(CHAVE)}`}
        </span>
      )
    case 'zero':
      return <span className="badge tone-gray">{fim ? 'Não liberou' : 'Ainda não liberou'}</span>
  }
}

/**
 * Os três degraus da meta. Liberado: ✓ verde em cada um alcançado. Parcial ou travado: só aponta
 * onde a média está hoje, sem dar o valor como ganho.
 */
export function Degraus({
  loja,
  chave,
  m,
  destravado,
  nome,
  comAlvo = false,
}: Props & { nome: string; comAlvo?: boolean }) {
  const fim = loja.progress.state === 'over'
  const ratio = Number(m.ratio ?? 0)
  const liberado = situacao(m, chave, destravado, fim) === 'liberado'
  const atual = DEGRAUS.findLast((d) => ratio >= d.ratio)
  return (
    <ol className="metas-degraus" aria-label={`Degraus de ${nome}`}>
      {DEGRAUS.map((d) => {
        const feito = liberado && ratio >= d.ratio
        const hoje = !liberado && !fim && d === atual
        return (
          <li key={d.ratio} className={feito ? 'feito' : hoje ? 'hoje' : undefined}>
            <span>
              {feito && <span aria-hidden="true">✓ </span>}
              {pct(d.ratio)}
              {hoje && ', hoje'}
            </span>
            <strong>{reaisBonus(Number(m.full) * d.parte)}</strong>
            {comAlvo && (
              <span className="metas-degrau-alvo">{reais(Number(m.goal) * d.ratio)}</span>
            )}
            {feito && <span className="sr-only">liberado</span>}
          </li>
        )
      })}
    </ol>
  )
}
