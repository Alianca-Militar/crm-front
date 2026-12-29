import type { Chave, Dia, Loja, Metrica } from './metas_api'

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

/** Soma meses: ("2026-12-01", 1) → "2027-01-01". */
export function somaMeses(mes: string, n: number): string {
  const total = Number(mes.slice(0, 4)) * 12 + Number(mes.slice(5, 7)) - 1 + n
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}-01`
}

export const nomeMes = (mes: string) => MESES[Number(mes.slice(5, 7)) - 1]
/** "2027-01-01" → "janeiro de 2027". */
export const mesAno = (mes: string) => `${nomeMes(mes)} de ${mes.slice(0, 4)}`
export const diaMes = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`

const INTEIRO = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
})
const CENTAVOS = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** Reais sem centavos, para ler de longe. */
export function reais(valor: string | number | null | undefined): string {
  return valor === null || valor === undefined ? '—' : INTEIRO.format(Number(valor))
}

/** Valor do bônus: só mostra centavos quando há (R$ 187,50). */
export function reaisBonus(valor: string | number): string {
  const n = Number(valor)
  return Number.isInteger(n) ? INTEIRO.format(n) : CENTAVOS.format(n)
}

/** Atingimento em %, sem arredondar para cima: 94,99% não é 95%. */
export function pct(ratio: string | number | null | undefined): string {
  return ratio === null || ratio === undefined ? '—' : `${Math.floor(Number(ratio) * 100 + 1e-9)}%`
}

export const plural = (n: number, um: string, varios: string) =>
  `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`

export const NOME: Record<Chave, string> = {
  revenue: 'Faturamento',
  mix: 'Itens fora da farda',
  ticket: 'Ticket médio',
  nps: 'NPS',
}

export const EXPLICA: Record<Chave, string> = {
  revenue:
    'Tudo que a loja vendeu no mês, no balcão e online, já com o desconto do caixa e sem o frete.',
  mix: 'Quanto cada venda leva, em média, em itens que não são farda. Insígnia conta.',
  ticket: 'Valor médio de cada venda: o faturamento dividido pelo número de vendas.',
  nps: 'Mostra se o cliente indicaria a loja para um colega.',
}

/** Degraus de cada meta: atingimento e a parte do valor que libera (igual a sales/bonus.py). */
export const DEGRAUS = [
  { ratio: 0.9, parte: 0.5 },
  { ratio: 0.95, parte: 0.75 },
  { ratio: 1, parte: 1 },
]
/** Marcos do faturamento, que abre e acelera o bônus da loja. */
export const MARCOS = [
  { ratio: 0.85, titulo: 'Destrava', texto: 'o bônus da loja' },
  { ratio: 0.9, titulo: '90%', texto: 'metade do valor' },
  { ratio: 0.95, titulo: '95%', texto: '75% do valor' },
  { ratio: 1, titulo: 'Meta', texto: 'valor cheio' },
  { ratio: 1.1, titulo: '+10%', texto: 'no bônus todo' },
  { ratio: 1.2, titulo: '+20%', texto: 'no bônus todo' },
]

export type Ponto = { dia: string; valor: number | null; meta: number }

/** Evolução da métrica dia a dia: o faturamento soma; as médias são a média do mês até o dia. */
export function evolucao(
  dias: Dia[],
  chave: Exclude<Chave, 'nps'>,
  meta: number,
  hoje: string,
): Ponto[] {
  let vendas = 0
  let total = 0
  return dias.map((d) => {
    vendas += d.orders
    total += Number(chave === 'mix' ? d.mix : d.revenue)
    const valor = chave === 'revenue' ? total : vendas ? total / vendas : null
    return {
      dia: d.day,
      valor: d.day > hoje ? null : valor,
      meta: chave === 'revenue' ? Number(d.goal_so_far ?? 0) : meta,
    }
  })
}

/** Média que as próximas vendas precisam ter para o mês fechar em `alvo` por venda. */
export function mediaNecessaria(
  alvo: number,
  total: number,
  vendas: number,
  proximas: number | null,
): number | null {
  if (!proximas) return null
  return Math.max(0, (alvo * (vendas + proximas) - total) / proximas)
}

/** Quanto a meta alcançou do seu valor: "liberado", "guardado" (chave fechada) ou "zero". */
export function situacao(
  m: Metrica,
  destravado: boolean,
): 'montagem' | 'liberado' | 'guardado' | 'zero' {
  if (!m.active) return 'montagem'
  if (Number(m.reached) === 0) return 'zero'
  return destravado ? 'liberado' : 'guardado'
}

export const vendidoHoje = (loja: Loja, hoje: string) =>
  Number(loja.days.find((d) => d.day === hoje)?.revenue ?? 0)
