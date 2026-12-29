import { type Canal, EQUIPE, NOME, passos, REGRA_ONLINE } from './equipes'
import type { Bonus, Chave } from './metas_api'
import { DEGRAUS, pct, reaisBonus } from './metas_utils'

const CHAVES: Chave[] = ['revenue', 'mix', 'ticket', 'sla', 'nps']

/** Quanto cada meta paga em cada degrau. */
export function TabelaValores({ bonus, canal }: { bonus: Bonus; canal: Canal }) {
  const metas = CHAVES.flatMap((chave) => {
    const m = bonus.metrics[chave]
    return m ? [{ chave, m }] : []
  })
  return (
    <div className="table-wrap">
      <table className="table compact">
        <caption className="sr-only">Valor de cada meta por degrau</caption>
        <thead>
          <tr>
            <th className="metas-por">{EQUIPE[canal].por}</th>
            {DEGRAUS.map((d) => (
              <th key={d.ratio} className="num">
                {pct(d.ratio)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {metas.map(({ chave, m }) => (
            <tr key={chave}>
              <td>
                {NOME[chave]}
                {!m.active && <span className="muted"> (em montagem)</span>}
              </td>
              {DEGRAUS.map((d) => (
                <td key={d.ratio} className="num">
                  {reaisBonus(Number(m.full) * d.parte)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** A regra do bônus em cinco passos e a tabela de valores da equipe. */
export default function ComoFunciona({ bonus, canal }: { bonus: Bonus; canal: Canal }) {
  return (
    <section className="card metas-regras" aria-labelledby="metas-regras">
      <h2 id="metas-regras" className="card-title">
        Como funciona o bônus
      </h2>
      <div className="metas-regras-corpo">
        <ol>
          {passos(canal).map((p) => (
            <li key={p.titulo}>
              <strong>{p.titulo}</strong> {p.texto}
            </li>
          ))}
        </ol>
        <TabelaValores bonus={bonus} canal={canal} />
      </div>
      <p className="metas-nota">
        O bônus fecha depois que o mês termina. Registre uma venda por cliente: juntar compras de
        pessoas diferentes distorce o ticket e os itens fora da farda.
        {canal !== 'all' && ` ${REGRA_ONLINE}`}
      </p>
    </section>
  )
}
