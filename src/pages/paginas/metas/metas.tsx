import { useState } from 'react'
import { Link } from 'react-router'
import { TELA_DA_LOJA } from '../../../components/menu/nav'
import MsgNok from '../../../components/msg_nok/msg_nok'
import MsgOk from '../../../components/msg_ok/msg_ok'
import Ano from './ano'
import ComoFunciona from './como_funciona'
import DiaADia from './dia_a_dia'
import { type Canal, EQUIPE } from './equipes'
import Fechamento from './fechamento'
import MetaForm from './meta_form'
import MetricaCard from './metrica_card'
import { type Chave, type Loja, type Painel, usePainel } from './metas_api'
import { mesAno, somaMeses } from './metas_utils'
import Resumo from './resumo'
import './metas.css'

const CHAVES: Chave[] = ['revenue', 'mix', 'ticket']
const MONTAGEM: Chave[] = ['sla', 'nps']

/** Equipe sem bônus no mês: falta o porte (só o admin chega aqui) ou o mês não tem meta. */
function SemBonus({ loja, mes }: { loja: Loja; mes: string }) {
  return (
    <section className="card">
      <h2 className="card-title">
        {loja.goal ? 'Loja em montagem' : `Sem meta em ${mesAno(mes)}`}
      </h2>
      <p className="metas-explica">
        {loja.goal
          ? 'Só o Admin vê esta loja. Para liberar o painel à equipe, confira as metas, escolha o porte e marque a liberação em Editar meta.'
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
          {!loja.live && (
            <section className="card metas-montagem" aria-label="Em montagem">
              <span className="badge tone-yellow">Em montagem</span>
              <p>
                Só o Admin vê este painel. Confira as metas e, quando estiver tudo certo, libere
                para a equipe em <strong>Editar meta</strong>.
              </p>
            </section>
          )}
          <Resumo loja={loja} bonus={bonus} mes={mes} hoje={hoje} />
          <div className="metas-cards">
            {CHAVES.map((c) => (
              <MetricaCard key={c} loja={loja} bonus={bonus} chave={c} hoje={hoje} />
            ))}
          </div>
          <div className="metas-cards">
            {MONTAGEM.filter((c) => bonus.metrics[c]).map((c) => (
              <MetricaCard key={c} loja={loja} bonus={bonus} chave={c} hoje={hoje} />
            ))}
          </div>
          {painel.can_pay && loja.live && (
            <Fechamento loja={loja} bonus={bonus} mes={mes} hoje={hoje} />
          )}
          <DiaADia loja={loja} hoje={hoje} />
          <ComoFunciona bonus={bonus} canal={loja.channel} />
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
  const [canal, setCanal] = useState<Canal | null>(null)
  const [editando, setEditando] = useState(false)
  const [salvo, setSalvo] = useState('')
  const consulta = usePainel(mes)
  const painel = consulta.data
  const paineis = painel?.stores ?? []
  const lojas = paineis.filter((l, i) => paineis.findIndex((x) => x.store_id === l.store_id) === i)
  // Sem escolha: a primeira loja com o painel já liberado.
  const escolhida =
    lojas.find((l) => l.store_id === lojaId) ??
    paineis.find((l) => l.year.some((m) => m.goal?.live)) ??
    lojas[0]
  const equipes = paineis.filter((l) => l.store_id === escolhida?.store_id)
  const loja = equipes.find((l) => l.channel === canal) ?? equipes[0]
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
            {loja?.bonus && (
              <Link
                className="btn sm"
                to={`${TELA_DA_LOJA}?loja=${loja.code}&aba=${loja.channel}`}
                target="_blank"
              >
                Tela da loja
              </Link>
            )}
            {painel.can_edit && loja && !loja.closing && (
              <button type="button" className="btn sm" onClick={() => setEditando(true)}>
                Editar meta
              </button>
            )}
          </div>
        )}
      </div>

      {equipes.length > 1 && (
        <div className="seg-tabs metas-equipes" role="tablist" aria-label="Equipe">
          {equipes.map((l) => (
            <button
              key={l.channel}
              type="button"
              role="tab"
              className="seg-tab"
              aria-selected={l.channel === loja?.channel}
              onClick={() => {
                setSalvo('')
                setCanal(l.channel)
              }}
            >
              {EQUIPE[l.channel].nome}
            </button>
          ))}
        </div>
      )}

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
            const equipe = loja.channel === 'all' ? '' : `, ${EQUIPE[loja.channel].nome}`
            setSalvo(`${loja.name}${equipe}, ${mesAno(painel.month)}.`)
            setEditando(false)
          }}
        />
      )}
    </div>
  )
}
