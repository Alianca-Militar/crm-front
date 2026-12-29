import { useState } from 'react'
import { useWidth } from '../relatorios/use_width'
import { diaMes, type Ponto, reais } from './metas_utils'

const HEIGHT = 150
const PAD = { top: 14, right: 12, bottom: 22, left: 46 }

const curto = (v: number) =>
  v >= 1000 ? `${Math.round(v / 1000).toLocaleString('pt-BR')} mil` : String(Math.round(v))

/** Linha do realizado dia a dia contra a meta (tracejada). `escala` amplia tudo para o monitor. */
export default function EvolucaoChart({
  pontos,
  nome,
  escala = 1,
}: {
  pontos: Ponto[]
  nome: string
  escala?: number
}) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState<number | null>(null)
  const feitos = pontos.filter((p) => p.valor !== null)
  const w = Math.max(width / escala, 220)
  const plotW = w - PAD.left - PAD.right
  const plotH = HEIGHT - PAD.top - PAD.bottom
  const max = Math.max(1, ...pontos.flatMap((p) => [p.meta, p.valor ?? 0])) * 1.08
  const passo = plotW / Math.max(1, pontos.length - 1)
  const x = (i: number) => PAD.left + passo * i
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH
  const linha = (campo: 'valor' | 'meta') =>
    pontos
      .flatMap((p, i) => (p[campo] === null ? [] : [`${x(i)},${y(p[campo])}`]))
      .map((c, i) => `${i ? 'L' : 'M'}${c}`)
      .join(' ')
  const ultimo = feitos.length ? pontos.indexOf(feitos[feitos.length - 1]) : null
  const marcado = hover ?? ultimo
  const p = marcado === null ? null : pontos[marcado]
  const meio = pontos.length ? Math.floor((pontos.length - 1) / 2) : 0

  return (
    <div ref={ref} className="metas-chart">
      <div className="metas-chart-leitura" aria-live="off">
        {p && (
          <>
            <span className="muted">{diaMes(p.dia)}</span>
            <span className="metas-chave feito">{p.valor === null ? '—' : reais(p.valor)}</span>
            <span className="metas-chave meta">meta {reais(p.meta)}</span>
          </>
        )}
      </div>
      {width > 0 && pontos.length > 1 && (
        <svg
          width={w * escala}
          height={HEIGHT * escala}
          viewBox={`0 0 ${w} ${HEIGHT}`}
          role="img"
          aria-label={`${nome} dia a dia, em linha cheia, contra a meta, em linha tracejada`}
          onPointerMove={(event) => {
            const left = event.currentTarget.getBoundingClientRect().left
            const i = Math.round(((event.clientX - left) / escala - PAD.left) / passo)
            setHover(Math.min(pontos.length - 1, Math.max(0, i)))
          }}
          onPointerLeave={() => setHover(null)}
        >
          {[0, 0.5, 1].map((k) => (
            <g key={k}>
              <line
                className="metas-grid"
                x1={PAD.left}
                x2={w - PAD.right}
                y1={y((max / 1.08) * k)}
                y2={y((max / 1.08) * k)}
              />
              <text
                className="metas-eixo"
                x={PAD.left - 6}
                y={y((max / 1.08) * k) + 4}
                textAnchor="end"
              >
                {curto((max / 1.08) * k)}
              </text>
            </g>
          ))}
          <path className="metas-linha-meta" d={linha('meta')} />
          <path className="metas-linha-feito" d={linha('valor')} />
          {marcado !== null && p && p.valor !== null && (
            <circle className="metas-ponto" cx={x(marcado)} cy={y(p.valor)} r={5} />
          )}
          {[0, meio, pontos.length - 1].map((i) => (
            <text
              key={i}
              className="metas-eixo"
              x={x(i)}
              y={HEIGHT - 5}
              textAnchor={i === 0 ? 'start' : i === meio ? 'middle' : 'end'}
            >
              {diaMes(pontos[i].dia)}
            </text>
          ))}
        </svg>
      )}
    </div>
  )
}
