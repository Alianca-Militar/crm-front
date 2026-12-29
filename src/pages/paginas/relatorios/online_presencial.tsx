import type { DateRange } from '../../../components/date_range/date_range_utils'
import MsgNok from '../../../components/msg_nok/msg_nok'
import { mesAno, reais } from '../metas/metas_utils'
import { type StoreChannels, useChannelsReport } from './relatorios_api'

type Canal = StoreChannels['online']
const parte = (valor: string, total: number) =>
  total > 0 ? Math.round((Number(valor) / total) * 100) : 0

function Coluna({ nome, canal, total }: { nome: string; canal: Canal; total: number }) {
  return (
    <div className="canais-coluna">
      <span className="kpi-label">{nome}</span>
      <span className="display-num">{reais(canal.revenue)}</span>
      <span className="kpi-sub">{parte(canal.revenue, total)}% do faturamento</span>
      <dl>
        <div>
          <dt>Vendas</dt>
          <dd>{canal.orders.toLocaleString('pt-BR')}</dd>
        </div>
        <div>
          <dt>Ticket médio</dt>
          <dd>{reais(canal.avg_ticket)}</dd>
        </div>
        <div>
          <dt>Fora da farda por venda</dt>
          <dd>{reais(canal.mix_per_sale)}</dd>
        </div>
      </dl>
    </div>
  )
}

function Loja({ loja }: { loja: StoreChannels }) {
  const conhecido = Number(loja.online.revenue) + Number(loja.store.revenue)
  const online = parte(loja.online.revenue, conhecido)
  return (
    <section className="card" aria-label={loja.name}>
      <h2 className="card-title">{loja.name}</h2>
      {conhecido > 0 ? (
        <>
          <div
            className="canais-barra"
            role="img"
            aria-label={`Online ${online}% e presencial ${100 - online}% do faturamento`}
          >
            <span className="online" style={{ flexGrow: Number(loja.online.revenue) }} />
            <span className="presencial" style={{ flexGrow: Number(loja.store.revenue) }} />
          </div>
          <div className="canais-colunas">
            <Coluna nome="Online" canal={loja.online} total={conhecido} />
            <Coluna nome="Presencial" canal={loja.store} total={conhecido} />
          </div>
          <div className="table-wrap">
            <table className="table compact">
              <thead>
                <tr>
                  <th>Mês</th>
                  <th className="num">Online</th>
                  <th className="num">Presencial</th>
                  <th className="num">Online, %</th>
                  <th className="num">Ticket online</th>
                  <th className="num">Ticket presencial</th>
                </tr>
              </thead>
              <tbody>
                {loja.months.map((m) => (
                  <tr key={m.month}>
                    <td className="nowrap">{mesAno(m.month)}</td>
                    <td className="num">{reais(m.online.revenue)}</td>
                    <td className="num">{reais(m.store.revenue)}</td>
                    <td className="num">
                      {parte(m.online.revenue, Number(m.online.revenue) + Number(m.store.revenue))}%
                    </td>
                    <td className="num">{reais(m.online.avg_ticket)}</td>
                    <td className="num">{reais(m.store.avg_ticket)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="muted">
          {loja.unknown.orders > 0
            ? 'A forma de pagamento desta loja ainda não chega ao CRM, então não dá para separar os canais.'
            : 'Sem vendas no período.'}
        </p>
      )}
      {loja.unknown.orders > 0 && (
        <p className="relatorios-note canais-nota">
          {loja.unknown.orders.toLocaleString('pt-BR')}{' '}
          {loja.unknown.orders === 1 ? 'venda está' : 'vendas estão'} sem forma de pagamento (
          {reais(loja.unknown.revenue)}) e {loja.unknown.orders === 1 ? 'fica' : 'ficam'} fora da
          divisão.
        </p>
      )}
    </section>
  )
}

/** Vendas do período separadas em online e presencial, pela forma de pagamento do caixa. */
export default function OnlinePresencial({ range }: { range: DateRange }) {
  const report = useChannelsReport(range)
  return (
    <>
      {report.isError && (
        <MsgNok titulo="Não foi possível carregar o relatório" mensagem={report.error.message} />
      )}
      {report.isPending && <p className="muted">Carregando…</p>}
      <div className="canais-lojas">
        {report.data?.map((loja) => (
          <Loja key={loja.store_id} loja={loja} />
        ))}
      </div>
      <p className="relatorios-note canais-nota">
        Online são as vendas pagas em “PIX online” ou “SIPAG (online)” no caixa. As outras formas
        contam como presencial. Valores já com o desconto do caixa, sem o frete.
      </p>
    </>
  )
}
