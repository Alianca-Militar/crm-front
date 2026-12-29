import { type RefObject, useEffect, useRef, useState } from 'react'
import { recarregar, saiuVersaoNova } from '../../../components/versao_nova/versao'

const LETRA_BASE = 15 // px: a letra do desenho em 1×
const VERSAO_A_CADA = 5 * 60_000

/** Quanto a letra da tela cresceu (o CSS a ajusta ao monitor), para o gráfico acompanhar. */
export function useEscala(): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null)
  const [escala, setEscala] = useState(1)
  useEffect(() => {
    const medir = () => {
      const letra = ref.current ? parseFloat(getComputedStyle(ref.current).fontSize) : NaN
      if (letra > 0) setEscala(letra / LETRA_BASE)
    }
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [])
  return [ref, escala]
}

/** O monitor fica dias aberto: quando sai versão nova do CRM, recarrega sozinho. */
export function useSempreAtual() {
  useEffect(() => {
    const relogio = window.setInterval(() => {
      void saiuVersaoNova().then((saiu) => {
        if (saiu) recarregar()
      })
    }, VERSAO_A_CADA)
    return () => window.clearInterval(relogio)
  }, [])
}

/** Não deixa o monitor apagar enquanto as telas alternam (onde o navegador permite). */
export function useTelaAcesa(ligada: boolean) {
  useEffect(() => {
    if (!ligada || !('wakeLock' in navigator)) return
    let trava: WakeLockSentinel | null = null
    let ativo = true
    // O navegador solta a trava quando a aba some: pede de novo na volta.
    const pedir = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock.request('screen').then(
        (t) => {
          if (ativo) trava = t
          else void t.release()
        },
        () => {},
      )
    }
    pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => {
      ativo = false
      document.removeEventListener('visibilitychange', pedir)
      void trava?.release()
    }
  }, [ligada])
}

const CHAVE_ALTERNA = 'crm.telaAlterna'

/** Alternar as telas sozinho: a escolha fica guardada neste aparelho. */
export function useAlterna(): [boolean, () => void] {
  const [alterna, setAlterna] = useState(() => {
    try {
      return localStorage.getItem(CHAVE_ALTERNA) === '1'
    } catch {
      return false
    }
  })
  const trocar = () => {
    const novo = !alterna
    setAlterna(novo)
    try {
      localStorage.setItem(CHAVE_ALTERNA, novo ? '1' : '0')
    } catch {
      // sem localStorage: só não lembra a escolha
    }
  }
  return [alterna, trocar]
}
