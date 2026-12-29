import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import MsgNok from '../../../components/msg_nok/msg_nok'
import logo from '../../../img/logos/invictus-logotipo-horizontal-branca-registrado.svg'
import { api, ApiError } from '../../../lib/api'
import { useLogout, useMe } from '../../../lib/auth'
import { EQUIPE } from '../metas/equipes'
import { type Loja, usePainel } from '../metas/metas_api'
import { mesAno, somaMeses } from '../metas/metas_utils'
import NumerosEquipe from './numeros_equipe'
import Regras from './regras'
import { useAlterna, useEscala, useSempreAtual, useTelaAcesa } from './tela_uso'
import '../metas/metas.css'
import './tela_loja.css'

const TROCA_A_CADA = 30_000
const REGRAS = 'regras'

const hora = (ms: number) =>
  new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

function telaCheia() {
  if (document.fullscreenElement) void document.exitFullscreen()
  else void document.documentElement.requestFullscreen()
}

/** Metas em tela cheia, só leitura: a equipe alterna entre os números dela e as regras do bônus. */
export default function TelaLoja() {
  const me = useMe()
  const location = useLocation()
  const navigate = useNavigate()
  const logout = useLogout()
  const [params, setParams] = useSearchParams()
  const [mes, setMes] = useState<string | null>(null)
  const [alterna, trocarAlterna] = useAlterna()
  const [ref, escala] = useEscala()
  const consulta = usePainel(mes, me.isSuccess)
  useSempreAtual()
  useTelaAcesa(alterna)

  const meId = me.data?.id
  useEffect(() => {
    if (meId) {
      api('/page-views/', { method: 'POST', body: { path: location.pathname } }).catch(() => {})
    }
  }, [meId, location.pathname])

  const painel = consulta.data
  const paineis = painel?.stores ?? []
  const codigos = [...new Set(paineis.map((l) => l.code))]
  const codigo = codigos.find((c) => c === params.get('loja')) ?? codigos[0]
  const equipes = paineis.filter((l) => l.code === codigo)
  const abas: { id: string; nome: string }[] = equipes.length
    ? [
        ...equipes.map((l) => ({
          id: l.channel as string,
          nome: l.channel === 'all' ? 'Nossos números' : EQUIPE[l.channel].nome,
        })),
        { id: REGRAS, nome: 'Como funciona o bônus' },
      ]
    : []
  const aba = abas.find((a) => a.id === params.get('aba'))?.id ?? abas[0]?.id
  const loja: Loja | undefined = equipes.find((l) => l.channel === aba) ?? equipes[0]
  const proxima = abas[(abas.findIndex((a) => a.id === aba) + 1) % (abas.length || 1)]?.id

  const abrir = (novo: { loja?: string; aba?: string }) =>
    setParams(
      {
        ...(codigos.length > 1 && codigo ? { loja: codigo } : {}),
        ...(aba ? { aba } : {}),
        ...novo,
      },
      { replace: true },
    )

  useEffect(() => {
    if (!alterna || !proxima || proxima === aba) return
    const troca = window.setTimeout(() => {
      setParams(
        (atual) => {
          atual.set('aba', proxima)
          return atual
        },
        { replace: true },
      )
    }, TROCA_A_CADA)
    return () => window.clearTimeout(troca)
  }, [alterna, aba, proxima, setParams])

  if (me.isError) {
    if (me.error instanceof ApiError && [401, 403].includes(me.error.status)) {
      return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
    }
    // Sem rede, com o painel já na tela: segue mostrando o último número.
    if (!me.data) return <div className="app-loading">{me.error.message}</div>
  }
  if (!me.data) return <div className="app-loading">Carregando…</div>

  // Só os meses em que a loja tem meta: antes disso não há o que mostrar.
  const temMeta = (m: string) => loja?.year.some((x) => x.month === m && x.goal !== null) ?? false
  const ir = (n: number) => painel && setMes(somaMeses(painel.month, n))
  const monitor = me.data.role === 'tela'

  return (
    <div className="tela-loja" ref={ref}>
      <header className="tela-topo">
        <img src={logo} alt="Invictus" className="tela-logo" />
        <div className="tela-onde">
          <h1>{loja ? loja.name : 'Metas da loja'}</h1>
          {painel && loja && (
            <div className="tela-mes">
              <button
                type="button"
                onClick={() => ir(-1)}
                disabled={!temMeta(somaMeses(painel.month, -1))}
                aria-label="Mês anterior"
              >
                ‹
              </button>
              <span aria-live="polite">{mesAno(painel.month)}</span>
              <button
                type="button"
                onClick={() => ir(1)}
                disabled={!temMeta(somaMeses(painel.month, 1))}
                aria-label="Próximo mês"
              >
                ›
              </button>
            </div>
          )}
        </div>
        {codigos.length > 1 && (
          <div className="tela-abas" role="tablist" aria-label="Loja">
            {codigos.map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={c === codigo}
                onClick={() => setParams({ loja: c }, { replace: true })}
              >
                {c}
              </button>
            ))}
          </div>
        )}
        <div className="tela-acoes">
          {consulta.dataUpdatedAt > 0 && (
            <span className={consulta.isError ? 'tela-hora parada' : 'tela-hora'}>
              {consulta.isError ? 'Sem conexão desde' : 'Atualizado às'}{' '}
              {hora(consulta.dataUpdatedAt)}
            </span>
          )}
          {abas.length > 1 && (
            <button
              type="button"
              className="tela-de-monitor"
              aria-pressed={alterna}
              onClick={trocarAlterna}
            >
              Alternar sozinho
            </button>
          )}
          {document.fullscreenEnabled && (
            <button type="button" className="tela-de-monitor" onClick={telaCheia}>
              Tela cheia
            </button>
          )}
          {monitor ? (
            <button
              type="button"
              onClick={() =>
                logout.mutate(undefined, {
                  onSettled: () => navigate('/login', { replace: true }),
                })
              }
            >
              Sair
            </button>
          ) : (
            <Link to="/metas">Voltar ao CRM</Link>
          )}
        </div>
      </header>

      {abas.length > 0 && (
        <div className="tela-abas principal" role="tablist" aria-label="Tela">
          {abas.map((a) => (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={a.id === aba}
              onClick={() => abrir({ aba: a.id })}
            >
              {a.nome}
            </button>
          ))}
          {loja && !loja.live && (
            <span className="badge tone-yellow">Em montagem: só o Admin vê</span>
          )}
        </div>
      )}

      <main className="tela-corpo">
        {consulta.isError && !painel && (
          <MsgNok titulo="Não foi possível carregar as metas" mensagem={consulta.error.message} />
        )}
        {consulta.isPending && <p className="muted">Carregando…</p>}
        {painel && !loja && (
          <section className="card">
            <p>As metas da loja ainda estão em montagem. Quando ficarem prontas, aparecem aqui.</p>
          </section>
        )}
        {painel && loja && !loja.bonus && (
          <section className="card">
            <p>Ainda não há meta com bônus em {mesAno(painel.month)}.</p>
          </section>
        )}
        {painel && loja?.bonus && aba !== REGRAS && (
          <NumerosEquipe
            key={loja.channel}
            loja={loja}
            bonus={loja.bonus}
            mes={painel.month}
            hoje={painel.today}
            escala={escala}
          />
        )}
        {painel && loja?.bonus && aba === REGRAS && <Regras equipes={equipes} />}
      </main>
    </div>
  )
}
