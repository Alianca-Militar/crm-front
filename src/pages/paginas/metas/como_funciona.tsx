import { type Canal, NOME } from './equipes'
import type { Bonus, Chave } from './metas_api'
import { CHAVE, DEGRAUS, pct, reaisBonus } from './metas_utils'

const CHAVES: Chave[] = ['revenue', 'mix', 'ticket', 'sla', 'nps']

/** A regra do bônus em cinco passos e a tabela de valores da equipe. */
export default function ComoFunciona({ bonus, canal }: { bonus: Bonus; canal: Canal }) {
  const metas = CHAVES.flatMap((chave) => {
    const m = bonus.metrics[chave]
    return m ? [{ chave, m }] : []
  })
  return (
    <section className="card metas-regras" aria-labelledby="metas-regras">
      <h2 id="metas-regras" className="card-title">
        Como funciona o bônus
      </h2>
      <div className="metas-regras-corpo">
        <ol>
          <li>
            <strong>O faturamento abre a porta.</strong> Com a loja abaixo de {pct(CHAVE)} da meta,
            nenhum valor é liberado.
          </li>
          <li>
            <strong>Cada meta paga por degrau.</strong> 90% libera metade, 95% libera 75% e 100%
            libera o valor cheio.
          </li>
          <li>
            <strong>Passar da meta acelera.</strong> Faturamento em 110% soma 10% no bônus todo. Em
            120%, soma 20%.
          </li>
          <li>
            <strong>Vale o valor líquido.</strong> O desconto dado no caixa sai da conta das metas.
          </li>
          <li>
            {canal === 'all' ? (
              <>
                <strong>O resultado é da loja.</strong> Todos ganham juntos.
              </>
            ) : (
              <>
                <strong>As duas equipes puxam juntas.</strong> O faturamento é o da loja toda,
                balcão e online. As outras metas contam só as vendas{' '}
                {canal === 'store' ? 'do balcão' : 'online'}.
              </>
            )}{' '}
            Quem trabalhou parte do mês recebe proporcional.
          </li>
        </ol>
        <div className="table-wrap">
          <table className="table compact">
            <caption className="sr-only">Valor de cada meta por degrau</caption>
            <thead>
              <tr>
                <th>{canal === 'online' ? 'Por pessoa' : 'Por vendedor'}</th>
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
      </div>
      <p className="metas-nota">
        O bônus fecha depois que o mês termina. Registre uma venda por cliente: juntar compras de
        pessoas diferentes distorce o ticket e os itens fora da farda.
        {canal !== 'all' &&
          ' A venda conta como online quando é paga em PIX online ou SIPAG online; as outras, como balcão.'}
      </p>
    </section>
  )
}
