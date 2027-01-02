import { useState } from 'react'
import { Link } from 'react-router'
import type { DateRange } from '../../../components/date_range/date_range_utils'
import MsgNok from '../../../components/msg_nok/msg_nok'
import { useMe } from '../../../lib/auth'
import {
  type NpsFigures,
  type NpsList,
  useExportNps,
  useNpsLists,
  useNpsReport,
  useSendNps,
} from './relatorios_api'

const int = (v: number) => v.toLocaleString('pt-BR')
/** "40.0" → "40,0" (valores decimais chegam em texto). */
const dec = (v: string | null | undefined, suffix = '') =>
  v == null ? '—' : `${Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}${suffix}`
const dataBr = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`
const dataHora = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
const tom = (score: number) => (score >= 9 ? 'tone-green' : score >= 7 ? 'tone-gray' : 'tone-red')

/** Envio pelo CRM: escolhe o template, confirma e acompanha a fila (uma mensagem a cada 30 s). */
function EnvioCrm({ lista, podeEnviar }: { lista: NpsList; podeEnviar: boolean }) {
  const enviar = useSendNps()
  const [template, setTemplate] = useState<number | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const { sending, templates } = lista
  const escolhido = template ?? templates[0]?.id ?? null
  const parado = sending.queued > 0 && !sending.running

  if (templates.length === 0 && sending.queued === 0 && sending.sent_today === 0) return null

  const disparar = () => {
    if (escolhido == null) return
    enviar.mutate(
      { store: lista.store_id, template: escolhido },
      { onSettled: () => setConfirmando(false) },
    )
  }

  return (
    <div className="nps-envio">
      <div className="nps-envio-status" role="status">
        {sending.queued > 0 && sending.running && (
          <p>
            <strong>Enviando pelo CRM:</strong> {int(sending.queued)} na fila
            {sending.next_at && ` · próxima às ${dataHora(sending.next_at)}`}
          </p>
        )}
        {parado && (
          <p className="nps-erro">
            <strong>Envio parado</strong> com {int(sending.queued)} na fila
            {sending.last_error && `: ${sending.last_error}`}
          </p>
        )}
        {(sending.sent_today > 0 || sending.failed > 0) && (
          <p className="muted">
            Hoje: {int(sending.sent_today)} {sending.sent_today === 1 ? 'enviada' : 'enviadas'}
            {sending.failed > 0 && ` · ${int(sending.failed)} com erro nos últimos 7 dias`}
          </p>
        )}
        {!parado && sending.failed > 0 && sending.last_error && (
          <p className="muted nps-envio-erro">Último erro: {sending.last_error}</p>
        )}
      </div>

      {podeEnviar && templates.length > 0 && (
        <div className="nps-envio-acoes">
          {templates.length > 1 && (
            <label className="field">
              <span className="field-label">Template</span>
              <select value={escolhido ?? ''} onChange={(e) => setTemplate(Number(e.target.value))}>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} · {t.number}
                  </option>
                ))}
              </select>
            </label>
          )}
          {parado ? (
            <button type="button" className="btn md" disabled={enviar.isPending} onClick={disparar}>
              {enviar.isPending ? 'Retomando…' : 'Retomar envio'}
            </button>
          ) : confirmando ? (
            <div className="nps-confirmar">
              <span>
                Enviar para {int(lista.waiting)} {lista.waiting === 1 ? 'cliente' : 'clientes'} pelo
                WhatsApp{templates.length === 1 ? ` (${templates[0].name})` : ''}?
              </span>
              <button
                type="button"
                className="btn md primary"
                disabled={enviar.isPending}
                onClick={disparar}
              >
                {enviar.isPending ? 'Enviando…' : 'Confirmar'}
              </button>
              <button
                type="button"
                className="btn md"
                disabled={enviar.isPending}
                onClick={() => setConfirmando(false)}
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn md primary"
              disabled={lista.waiting === 0}
              onClick={() => setConfirmando(true)}
            >
              Enviar pelo CRM
            </button>
          )}
        </div>
      )}
      {enviar.isError && <p className="nps-erro">{enviar.error.message}</p>}
    </div>
  )
}

function Lista({ lista, podeExportar }: { lista: NpsList; podeExportar: boolean }) {
  const exportar = useExportNps()
  const ocupado = exportar.isPending
  const enviaPeloCrm = lista.templates.length > 0
  return (
    <section className="card nps-lista" aria-label={`Lista do NPS · ${lista.name}`}>
      <div className="nps-lista-head">
        <div>
          <h3 className="card-title">{lista.name}</h3>
          <p className="muted nps-lista-sub">
            {lista.last_export_at
              ? `Última exportação em ${dataHora(lista.last_export_at)}`
              : 'Ainda não exportada'}
          </p>
        </div>
        <div className="nps-lista-total">
          <span className="display-num">{int(lista.waiting)}</span>
          <span className="muted">
            {lista.waiting === 1 ? 'contato na lista' : 'contatos na lista'}
          </span>
        </div>
      </div>
      <EnvioCrm lista={lista} podeEnviar={podeExportar} />
      {podeExportar && (
        <button
          type="button"
          className={`btn md${enviaPeloCrm ? '' : ' primary'}`}
          disabled={ocupado || lista.waiting === 0}
          onClick={() => exportar.mutate({ store: lista.store_id })}
        >
          {ocupado ? 'Exportando…' : 'Exportar CSV e zerar a lista'}
        </button>
      )}
      {exportar.isError && <p className="nps-erro">{exportar.error.message}</p>}
      {lista.exports.length > 0 && (
        <details className="nps-historico">
          <summary>Baixar de novo uma lista exportada</summary>
          <ul>
            {lista.exports.map((e) => (
              <li key={e.day}>
                <span>
                  {dataBr(e.day)} · {int(e.total)} {e.total === 1 ? 'contato' : 'contatos'}
                </span>
                {podeExportar && (
                  <button
                    type="button"
                    className="btn sm"
                    disabled={ocupado}
                    onClick={() => exportar.mutate({ store: lista.store_id, date: e.day })}
                  >
                    Baixar
                  </button>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}

function Numeros({ f, titulo }: { f: NpsFigures; titulo: string }) {
  const total = f.answered
  const parte = (n: number) => (total ? (n / total) * 100 : 0)
  return (
    <section className="card nps-loja" aria-label={titulo}>
      <h3 className="card-title">{titulo}</h3>
      {total === 0 ? (
        <p className="muted">
          {f.sent > 0
            ? `${int(f.sent)} pesquisas enviadas no período, nenhuma resposta ainda.`
            : 'Nenhuma pesquisa enviada no período.'}
        </p>
      ) : (
        <>
          <div className="relatorios-nps-nums">
            <div>
              <div className="relatorios-nps-label">NPS do atendimento</div>
              <div className="relatorios-nps-value display-num">{dec(f.nps)}</div>
            </div>
            <div>
              <div className="relatorios-nps-label">Nota média</div>
              <div className="relatorios-nps-value display-num">{dec(f.avg_score)}</div>
            </div>
            <div>
              <div className="relatorios-nps-label">Respostas</div>
              <div className="relatorios-nps-value display-num">{int(total)}</div>
            </div>
          </div>
          <div
            className="relatorios-nps-bar"
            role="img"
            aria-label={`Satisfeitos ${dec(f.satisfied_pct, '%')}, insatisfeitos ${dec(f.unsatisfied_pct, '%')}`}
          >
            <div className="promotores" style={{ width: `${parte(f.satisfied)}%` }} />
            <div className="neutros" style={{ width: `${parte(f.neutral)}%` }} />
            <div className="detratores" style={{ width: `${parte(f.unsatisfied)}%` }} />
          </div>
          <div className="legend">
            <span className="legend-item">
              <span className="legend-swatch promotores" />
              Satisfeitos (9–10) {int(f.satisfied)}
            </span>
            <span className="legend-item">
              <span className="legend-swatch neutros" />
              Neutros (7–8) {int(f.neutral)}
            </span>
            <span className="legend-item">
              <span className="legend-swatch detratores" />
              Insatisfeitos (0–6) {int(f.unsatisfied)}
            </span>
          </div>
          <div className="nps-notas" role="img" aria-label="Quantidade de respostas por nota">
            {f.distribution.map((qtd, nota) => (
              <div key={nota} className="nps-nota-col">
                <span className="nps-nota-qtd">{qtd || ''}</span>
                <div className="nps-nota-track">
                  <span
                    className={nota >= 9 ? 'promotores' : nota >= 7 ? 'neutros' : 'detratores'}
                    style={{ height: `${(qtd / Math.max(1, ...f.distribution)) * 100}%` }}
                  />
                </div>
                <span className="nps-nota-num">{nota}</span>
              </div>
            ))}
          </div>
        </>
      )}
      <dl className="nps-funil">
        <div>
          <dt>Enviadas</dt>
          <dd>{int(f.sent)}</dd>
        </div>
        <div>
          <dt>Abriram</dt>
          <dd>
            {int(f.opened)} <small>{dec(f.open_rate, '%')}</small>
          </dd>
        </div>
        <div>
          <dt>Responderam</dt>
          <dd>
            {int(f.answered)} <small>{dec(f.response_rate, '%')}</small>
          </dd>
        </div>
      </dl>
    </section>
  )
}

/** Listas do NPS por loja (exportar para a FastZap) e a satisfação com o atendimento. */
export default function Satisfacao({ range }: { range: DateRange }) {
  const me = useMe()
  const podeExportar = me.data?.role === 'admin' || me.data?.role === 'gerente'
  const listas = useNpsLists()
  const report = useNpsReport(range)
  const lojas = new Map(report.data?.stores.map((s) => [s.store_id, s.name]))

  return (
    <>
      <h2 className="nps-secao">Listas para disparo</h2>
      {listas.isError && (
        <MsgNok titulo="Não foi possível carregar as listas" mensagem={listas.error.message} />
      )}
      {listas.isPending && <p className="muted">Carregando…</p>}
      <div className="nps-grid">
        {listas.data?.map((l) => (
          <Lista key={l.store_id} lista={l} podeExportar={podeExportar} />
        ))}
      </div>
      <p className="relatorios-note">
        Entram na lista as vendas pagas até ontem com cliente identificado e telefone, fora dos
        bloqueios, uma vez por cliente a cada 90 dias. Venda com mais de 30 dias sai da lista. Ao
        exportar, o CSV vai para a FastZap e a lista recomeça do zero. No envio pelo CRM sai uma
        mensagem a cada 30 segundos, das 9h às 20h; três erros seguidos param a fila. O link da
        pesquisa vale por 7 dias.
      </p>

      <h2 className="nps-secao">Resultado</h2>
      {report.isError && (
        <MsgNok titulo="Não foi possível carregar o relatório" mensagem={report.error.message} />
      )}
      {report.data && (
        <>
          <div className="nps-grid">
            {report.data.stores.length > 1 && (
              <Numeros f={report.data.total} titulo="Todas as lojas" />
            )}
            {report.data.stores.map((s) => (
              <Numeros key={s.store_id} f={s} titulo={s.name} />
            ))}
          </div>

          <section className="card">
            <h3 className="card-title">Respostas ({int(report.data.comments.length)})</h3>
            {report.data.comments.length === 0 ? (
              <p className="muted">Nenhuma resposta no período.</p>
            ) : (
              <div className="table-wrap">
                <table className="table compact">
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>Loja</th>
                      <th className="num">Nota</th>
                      <th>Comentário</th>
                      <th>Cliente</th>
                      <th>Vendedor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.data.comments.map((c) => (
                      <tr key={c.id}>
                        <td className="nowrap">{dataHora(c.answered_at)}</td>
                        <td className="nowrap">{lojas.get(c.store_id) ?? '—'}</td>
                        <td className="num">
                          <span className={`badge sm square ${tom(c.score)}`}>{c.score}</span>
                        </td>
                        <td className="nps-comentario">
                          {c.comment ?? <span className="muted">—</span>}
                        </td>
                        <td className="nowrap">
                          <Link to={`/clientes/${c.customer_id}`}>
                            {c.customer_name ?? 'Cliente'}
                          </Link>
                        </td>
                        <td className="nowrap">{c.seller_name ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
      <p className="relatorios-note">
        Nota do atendimento na loja, de 0 a 10. NPS = % de satisfeitos (9–10) − % de insatisfeitos
        (0–6). O período é o da exportação da lista: quem recebeu a pesquisa entre as datas.
      </p>
    </>
  )
}
