/** Arquivo principal do site: o nome muda a cada publicação. Em dev não existe (dá null). */
export const versaoNoHtml = (html: string) => html.match(/\/assets\/index-[\w-]+\.js/)?.[0] ?? null

/** O site publicado já é outro que não o aberto nesta aba? Sem resposta, considera que não. */
export async function saiuVersaoNova(): Promise<boolean> {
  const aberta = versaoNoHtml(document.documentElement.outerHTML)
  if (!aberta) return false
  try {
    const resposta = await fetch('/index.html', { cache: 'no-store' })
    const publicada = resposta.ok ? versaoNoHtml(await resposta.text()) : null
    return publicada !== null && publicada !== aberta
  } catch {
    return false
  }
}

export const recarregar = () => window.location.reload()
