import { useState } from 'react'
import MsgNok from '../../../components/msg_nok/msg_nok'
import MsgOk from '../../../components/msg_ok/msg_ok'
import Ano from './ano'
import ComoFunciona from './como_funciona'
import DiaADia from './dia_a_dia'
import Fechamento from './fechamento'
import MetaForm from './meta_form'
import MetricaCard from './metrica_card'
import { type Chave, type Loja, type Painel, usePainel } from './metas_api'
import { mesAno, somaMeses } from './metas_utils'
import Resumo from './resumo'
import './metas.css'

const CHAVES: Chave[] = ['revenue', 'mix', 'ticket']

/** Loja sem bônus no mês: em montagem (só o admin chega aqui) ou mês sem meta. */
function SemBonus({ loja, mes }: { loja: Loja; mes: string }) {
  return (
    <section className="card">
      <h2 className="card-title">
        {loja.goal ? 'Loja em montagem' : `Sem meta em ${mesAno(mes)}`}
      </h2>
      <p className="metas-explica">
        {loja.goal
          ? 'Só o Admin vê esta loja. Para liberar o painel à equipe, confira as metas e escolha o porte em Editar meta.'
          : 'O bônus só aparece nos meses com meta definida.'}
      </p>
    </section>
  )
}

function LojaPainel({ loja, painel }: { loja: Loja; painel: Painel }) {
  const { month: mes, today: hoje } = painel
  const { bonus } = loja
  return (
    <>
      {bonus ? (
        <>
          <Resumo loja={loja} bonus={bonus} mes={mes} hoje={hoje} />
          <div className="metas-cards">
            {CHAVES.map((c) => (
              <MetricaCard key={c} loja={loja} bonus={bonus} chave={c} hoje={hoje} />
            ))}
          </div>
          <MetricaCard loja={loja} bonus={bonus} chave="nps" hoje={hoje} />
          {painel.can_pay && <Fechamento loja={loja} bonus={bonus} mes={mes} hoje={hoje} />}
          <DiaADia loja={loja} hoje={hoje} />
          <ComoFunciona bonus={bonus} />
        </>
      ) : (
        <SemBonus loja={loja} mes={mes} />
      )}
      <Ano loja={loja} mes={mes} />
    </>
  )
}

/** Metas e bônus da loja: a equipe acompanha, o Admin define as metas e a G&G fecha e paga. */
export default function Metas() {
  const [mes, setMes] = useState<string | null>(null)
  const [lojaId, setLojaId] = useState<number | null>(null)
  const [editando, setEditando] = useState(false)
  const [salvo, setSalvo] = useState('')
  const consulta = usePainel(mes)
  const painel = consulta.data
  const lojas = painel?.stores ?? []
  // Sem escolha: a primeira loja com o painel já liberado.
  const loja =
    lojas.find((l) => l.store_id === lojaId) ??
    lojas.find((l) => l.year.some((m) => m.goal?.size)) ??
    lojas[0]
  const ir = (n: number) => {
    if (!painel) return
    setSalvo('')
    setMes(somaMeses(painel.month, n))
  }

  return (
    <div className="page page-metas">
      <div className="page-head">
        <div className="page-head-text">
          <h1 className="page-title">Metas</h1>
          {loja && <p className="page-subtitle">{loja.name}</p>}
        </div>
        {painel && (
          <div className="page-actions metas-controles">
            {lojas.length > 1 && (
              <div className="seg-tabs" role="tablist" aria-label="Loja">
                {lojas.map((l) => (
                  <button
                    key={l.store_id}
                    type="button"
                    role="tab"
                    className="seg-tab"
                    aria-selected={l.store_id === loja?.store_id}
                    onClick={() => {
                      setSalvo('')
                      setLojaId(l.store_id)
                    }}
                  >
                    {l.code}
                  </button>
                ))}
              </div>
            )}
            <div className="metas-meses">
              <button
                type="button"
                className="btn sm"
                onClick={() => ir(-1)}
                aria-label="Mês anterior"
              >
                ‹
              </button>
              <strong aria-live="polite">{mesAno(painel.month)}</strong>
              <button
                type="button"
                className="btn sm"
                onClick={() => ir(1)}
                aria-label="Próximo mês"
              >
                ›
              </button>
            </div>
            {painel.can_edit && loja && !loja.closing && (
              <button type="button" className="btn sm" onClick={() => setEditando(true)}>
                Editar meta
              </button>
            )}
          </div>
        )}
      </div>

      {consulta.isError && (
        <MsgNok titulo="Não foi possível carregar as metas" mensagem={consulta.error.message} />
      )}
      {salvo && <MsgOk titulo="Meta salva" mensagem={salvo} />}
      {consulta.isPending && <p className="muted">Carregando…</p>}
      {painel && !loja && (
        <section className="card">
          <p className="metas-explica">
            As metas da sua loja ainda estão em montagem. Quando ficarem prontas, aparecem aqui.
          </p>
        </section>
      )}
      {painel && loja && <LojaPainel loja={loja} painel={painel} />}

      {editando && painel && loja && (
        <MetaForm
          loja={loja}
          mes={painel.month}
          onClose={() => setEditando(false)}
          onSaved={() => {
            setSalvo(`${loja.name}, ${mesAno(painel.month)}.`)
            setEditando(false)
          }}
        />
      )}
    </div>
  )
}
