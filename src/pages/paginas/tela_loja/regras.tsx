import { TabelaValores } from '../metas/como_funciona'
import { EQUIPE, passos, REGRA_ONLINE } from '../metas/equipes'
import type { Loja } from '../metas/metas_api'
import { reaisBonus } from '../metas/metas_utils'

/** As regras do bônus em uma tela só: os cinco passos e quanto vale cada meta, por equipe. */
export default function Regras({ equipes }: { equipes: Loja[] }) {
  const duas = equipes.length > 1
  return (
    <div className="tela-regras">
      <h2 className="tela-regras-titulo">Como funciona o bônus</h2>
      <ol className="tela-passos">
        {passos(duas ? 'duas' : equipes[0].channel).map((p) => (
          <li key={p.titulo}>
            <strong>{p.titulo}</strong>
            <span>{p.texto}</span>
          </li>
        ))}
      </ol>
      <div className="tela-tabelas">
        {equipes.map(
          (l) =>
            l.bonus && (
              <section key={l.channel} className="card" aria-labelledby={`regras-${l.channel}`}>
                <h3 id={`regras-${l.channel}`}>
                  {duas ? `Quanto vale: ${EQUIPE[l.channel].nome}` : 'Quanto vale cada meta'}
                </h3>
                <TabelaValores bonus={l.bonus} canal={l.channel} />
                <p className="muted">
                  {Number(l.bonus.pending) > 0 ? 'Por enquanto, vai' : 'Vai'} até{' '}
                  <strong>{reaisBonus(l.bonus.full)}</strong> com as metas batidas e{' '}
                  <strong>{reaisBonus(l.bonus.max)}</strong> com o acelerador.
                </p>
              </section>
            ),
        )}
      </div>
      <p className="tela-nota">
        O bônus fecha depois que o mês termina. Registre uma venda por cliente: juntar compras de
        pessoas diferentes distorce o ticket e os itens fora da farda.
        {duas && ` ${REGRA_ONLINE}`}
      </p>
    </div>
  )
}
