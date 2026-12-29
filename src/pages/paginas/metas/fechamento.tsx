import { useState } from 'react'
import MsgNok from '../../../components/msg_nok/msg_nok'
import Modal from '../../../components/modal/modal'
import { formatDate, formatMoney } from '../../../lib/format'
import { EQUIPE } from './equipes'
import {
  type Bonus,
  type Fechamento,
  type Loja,
  urlExcel,
  useFecharMes,
  useMarcarPago,
  useReabrirMes,
} from './metas_api'
import { diaMes, mesAno, nomeMes, reaisBonus, somaMeses } from './metas_utils'

type Pessoa = { id: number; name: string; percent: string; note: string }
let serial = 0
const pessoa = (name = ''): Pessoa => ({ id: ++serial, name, percent: '100', note: '' })

const valorDe = (total: number, percent: string) => {
  const p = Number(percent.replace(',', '.'))
  return Number.isFinite(p) ? Math.round(total * p) / 100 : 0
}

function problema(pessoas: Pessoa[]): string | null {
  const preenchidas = pessoas.filter((p) => p.name.trim())
  if (!preenchidas.length) return 'Inclua ao menos uma pessoa.'
  const nomes = preenchidas.map((p) => p.name.trim().toLocaleLowerCase('pt-BR'))
  if (new Set(nomes).size !== nomes.length) return 'Há nome repetido na lista.'
  const fora = preenchidas.find((p) => {
    const n = Number(p.percent.replace(',', '.'))
    return p.percent.trim() === '' || !Number.isFinite(n) || n < 0 || n > 100
  })
  return fora ? `O percentual de ${fora.name.trim()} precisa ficar entre 0 e 100.` : null
}

/** Mês terminado, ainda aberto: a lista de quem recebe e o botão de fechar. */
function Fechar({ loja, bonus, mes }: { loja: Loja; bonus: Bonus; mes: string }) {
  const [pessoas, setPessoas] = useState<Pessoa[]>(() =>
    loja.team?.length ? loja.team.map(pessoa) : [pessoa()],
  )
  const [aviso, setAviso] = useState<string | null>(null)
  const [confirmar, setConfirmar] = useState(false)
  const fechar = useFecharMes()
  const total = Number(bonus.total)
  const { por } = EQUIPE[loja.channel]
  const muda = (id: number, campo: Partial<Pessoa>) => {
    setAviso(null)
    setPessoas((lista) => lista.map((p) => (p.id === id ? { ...p, ...campo } : p)))
  }
  const soma = pessoas
    .filter((p) => p.name.trim())
    .reduce((s, p) => s + valorDe(total, p.percent), 0)

  return (
    <>
      <p className="metas-explica">
        O bônus de {nomeMes(mes)} deu <strong>{reaisBonus(total)}</strong> {por}. Informe quem
        recebe e quanto do mês cada um trabalhou.
      </p>
      <div className="table-wrap">
        <table className="table compact metas-equipe">
          <thead>
            <tr>
              <th>Nome</th>
              <th>% do mês</th>
              <th className="num">Valor</th>
              <th>Observação</th>
              <th>
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {pessoas.map((p, i) => (
              <tr key={p.id}>
                <td>
                  <input
                    aria-label={`Nome da pessoa ${i + 1}`}
                    value={p.name}
                    maxLength={80}
                    onChange={(e) => muda(p.id, { name: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    aria-label={`Percentual da pessoa ${i + 1}`}
                    className="metas-pct-input"
                    inputMode="decimal"
                    value={p.percent}
                    onChange={(e) => muda(p.id, { percent: e.target.value })}
                  />
                </td>
                <td className="num strong">
                  {p.name.trim() ? formatMoney(valorDe(total, p.percent)) : '—'}
                </td>
                <td>
                  <input
                    aria-label={`Observação da pessoa ${i + 1}`}
                    value={p.note}
                    maxLength={200}
                    placeholder="Férias, admissão…"
                    onChange={(e) => muda(p.id, { note: e.target.value })}
                  />
                </td>
                <td>
                  <button
                    type="button"
                    className="btn xs"
                    onClick={() => setPessoas((l) => l.filter((x) => x.id !== p.id))}
                    aria-label={`Tirar ${p.name.trim() || `pessoa ${i + 1}`}`}
                  >
                    Tirar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {aviso && <MsgNok titulo="Confira a lista" mensagem={aviso} />}
      {fechar.isError && (
        <MsgNok titulo="Não foi possível fechar" mensagem={fechar.error.message} />
      )}
      <div className="metas-acoes">
        <button
          type="button"
          className="btn sm"
          onClick={() => setPessoas((l) => [...l, pessoa()])}
        >
          Incluir pessoa
        </button>
        <span className="metas-soma">
          Total a pagar <strong>{formatMoney(soma)}</strong>
        </span>
        <button
          type="button"
          className="btn sm primary"
          onClick={() => {
            const erro = problema(pessoas)
            setAviso(erro)
            if (!erro) setConfirmar(true)
          }}
        >
          Fechar {nomeMes(mes)}
        </button>
      </div>
      <Modal
        open={confirmar}
        titulo={`Fechar ${mesAno(mes)}`}
        onClose={() => setConfirmar(false)}
        footer={
          <>
            <button type="button" className="btn sm" onClick={() => setConfirmar(false)}>
              Voltar
            </button>
            <button
              type="button"
              className="btn sm primary"
              disabled={fechar.isPending}
              onClick={() =>
                fechar.mutate(
                  {
                    store: loja.store_id,
                    channel: loja.channel,
                    month: mes,
                    people: pessoas
                      .filter((p) => p.name.trim())
                      .map((p) => ({
                        name: p.name.trim(),
                        percent: p.percent.replace(',', '.'),
                        note: p.note.trim(),
                      })),
                  },
                  { onSettled: () => setConfirmar(false) },
                )
              }
            >
              {fechar.isPending ? 'Fechando…' : 'Fechar o mês'}
            </button>
          </>
        }
      >
        <p>
          O bônus fica congelado em {reaisBonus(total)} {por}, {formatMoney(soma)} no total. Venda
          que chegar depois não muda o valor.
        </p>
        <p className="muted">Enquanto não estiver pago, dá para reabrir e corrigir.</p>
      </Modal>
    </>
  )
}

/** Mês fechado: a lista para a folha, o Excel e a marca de pago. */
function Fechado({
  loja,
  bonus,
  closing,
  hoje,
}: {
  loja: Loja
  bonus: Bonus
  closing: Fechamento
  hoje: string
}) {
  const [data, setData] = useState(hoje)
  const pagar = useMarcarPago()
  const reabrir = useReabrirMes()
  const erro = pagar.error ?? reabrir.error
  const mudou = Number(bonus.total) !== Number(closing.amount)
  return (
    <>
      <p className="metas-explica">
        Fechado em {formatDate(closing.closed_at)}
        {closing.closed_by && ` por ${closing.closed_by}`}, com {reaisBonus(closing.amount)}{' '}
        {EQUIPE[loja.channel].por}.
      </p>
      {mudou && !closing.paid_on && (
        <p className="metas-vazio">
          As vendas do mês mudaram depois do fechamento: hoje o bônus daria{' '}
          {reaisBonus(bonus.total)}. Para usar o valor novo, reabra e feche de novo.
        </p>
      )}
      <div className="table-wrap">
        <table className="table compact">
          <thead>
            <tr>
              <th>Nome</th>
              <th className="num">% do mês</th>
              <th className="num">Valor</th>
              <th>Observação</th>
            </tr>
          </thead>
          <tbody>
            {(closing.people ?? []).map((p) => (
              <tr key={p.name}>
                <td>{p.name}</td>
                <td className="num">{Number(p.percent).toLocaleString('pt-BR')}%</td>
                <td className="num strong">{formatMoney(p.amount)}</td>
                <td>{p.note || '—'}</td>
              </tr>
            ))}
            <tr className="metas-total">
              <td>Total</td>
              <td />
              <td className="num">{formatMoney(closing.people_total)}</td>
              <td />
            </tr>
          </tbody>
        </table>
      </div>
      {erro && <MsgNok titulo="Não foi possível salvar" mensagem={erro.message} />}
      <div className="metas-acoes">
        <a className="btn sm" href={urlExcel(closing.id)} download>
          Baixar Excel
        </a>
        {closing.paid_on ? (
          <>
            <span className="badge tone-green">Pago em {formatDate(closing.paid_on)}</span>
            <button
              type="button"
              className="btn sm"
              disabled={pagar.isPending}
              onClick={() => pagar.mutate({ id: closing.id, paid_on: null })}
            >
              Desmarcar pagamento
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="btn sm"
              disabled={reabrir.isPending}
              onClick={() => reabrir.mutate(closing.id)}
            >
              Reabrir o mês
            </button>
            <label className="metas-data">
              Pago em
              <input type="date" value={data} onChange={(e) => setData(e.target.value)} />
            </label>
            <button
              type="button"
              className="btn sm primary"
              disabled={pagar.isPending || !data}
              onClick={() => pagar.mutate({ id: closing.id, paid_on: data })}
            >
              Marcar como pago
            </button>
          </>
        )}
      </div>
      <p className="metas-nota">
        O CRM não movimenta dinheiro. {loja.name}
        {loja.channel !== 'all' && `, ${EQUIPE[loja.channel].nome}`}: use o Excel para lançar na
        folha.
      </p>
    </>
  )
}

/** Só para quem paga (Admin e G&G): fechar o mês, baixar a lista e marcar como pago. */
export default function FechamentoCard({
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
  const { closing, progress } = loja
  return (
    <section className="card metas-fechamento" aria-labelledby="metas-fechamento">
      <div className="card-head">
        <h2 id="metas-fechamento" className="card-title">
          Fechamento e pagamento
        </h2>
        <span className="badge tone-gray">Só Admin e G&G veem</span>
      </div>
      {closing ? (
        <Fechado
          key={`${closing.id}-${closing.paid_on}`}
          loja={loja}
          bonus={bonus}
          closing={closing}
          hoje={hoje}
        />
      ) : progress.state === 'over' ? (
        <Fechar
          key={`${loja.store_id}-${loja.channel}-${mes}`}
          loja={loja}
          bonus={bonus}
          mes={mes}
        />
      ) : (
        <p className="metas-explica">
          O fechamento de {nomeMes(mes)} abre em {diaMes(somaMeses(mes, 1))}. Feche a partir do dia
          5. Trocas e devoluções ainda não entram na conta.
        </p>
      )}
    </section>
  )
}
