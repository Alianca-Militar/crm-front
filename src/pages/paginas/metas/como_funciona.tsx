import type { Bonus, Chave } from './metas_api'
import { DEGRAUS, NOME, pct, reaisBonus } from './metas_utils'

const CHAVES: Chave[] = ['revenue', 'mix', 'ticket', 'nps']

/** A regra do bônus em cinco passos e a tabela de valores do porte da loja. */
export default function ComoFunciona({ bonus }: { bonus: Bonus }) {
  return (
    <section className="card metas-regras" aria-labelledby="metas-regras">
      <h2 id="metas-regras" className="card-title">
        Como funciona o bônus
      </h2>
      <div className="metas-regras-corpo">
        <ol>
          <li>
            <strong>O faturamento abre a porta.</strong> Com a loja abaixo de 85% da meta, nenhum
            valor é liberado.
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
            <strong>O resultado é da loja.</strong> Todos ganham juntos. Quem trabalhou parte do mês
            recebe proporcional.
          </li>
        </ol>
        <div className="table-wrap">
          <table className="table compact">
            <caption className="sr-only">Valor de cada meta por degrau</caption>
            <thead>
              <tr>
                <th>Por vendedor</th>
                {DEGRAUS.map((d) => (
                  <th key={d.ratio} className="num">
                    {pct(d.ratio)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CHAVES.map((c) => (
                <tr key={c}>
                  <td>
                    {NOME[c]}
                    {!bonus.metrics[c].active && <span className="muted"> (em montagem)</span>}
                  </td>
                  {DEGRAUS.map((d) => (
                    <td key={d.ratio} className="num">
                      {reaisBonus(Number(bonus.metrics[c].full) * d.parte)}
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
      </p>
    </section>
  )
}
