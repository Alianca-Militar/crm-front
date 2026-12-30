import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { recarregar, saiuVersaoNova } from './versao'
import './versao_nova.css'

const INTERVALO = 5 * 60 * 1000

/**
 * Aba aberta desde antes de uma publicação: a tela antiga lê os dados novos e mostra errado.
 * Avisa, e recarrega sozinha quando a pessoa troca de tela (ali não há nada digitado a perder).
 */
export default function VersaoNova() {
  const { pathname } = useLocation()
  const [nova, setNova] = useState(false)
  const tela = useRef(pathname)

  useEffect(() => {
    let ativo = true
    const conferir = () => {
      if (document.visibilityState !== 'visible') return
      void saiuVersaoNova().then((saiu) => {
        if (ativo && saiu) setNova(true)
      })
    }
    conferir()
    const relogio = window.setInterval(conferir, INTERVALO)
    document.addEventListener('visibilitychange', conferir)
    return () => {
      ativo = false
      window.clearInterval(relogio)
      document.removeEventListener('visibilitychange', conferir)
    }
  }, [])

  useEffect(() => {
    if (tela.current === pathname) return
    tela.current = pathname
    if (nova) recarregar()
  }, [pathname, nova])

  if (!nova) return null
  return (
    <div className="versao-nova" role="status">
      <p>
        <strong>O CRM foi atualizado.</strong> Esta tela é da versão anterior e pode mostrar dados
        errados.
      </p>
      <button type="button" className="btn sm" onClick={recarregar}>
        Atualizar agora
      </button>
    </div>
  )
}
