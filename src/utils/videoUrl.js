/**
 * Convierte URLs de video (YouTube, Vimeo, Loom) a su formato embed.
 * Los profesores pueden pegar el link tal cual lo copian del navegador
 * o del botón "Compartir" y el player lo resuelve automáticamente.
 *
 * Soporta:
 *  YouTube: watch?v=ID, youtu.be/ID, /shorts/ID, /live/ID, /embed/ID
 *  Vimeo:   vimeo.com/ID, vimeo.com/ID/HASH (ocultos), player.vimeo.com/video/ID
 *  Loom:    loom.com/share/ID, loom.com/embed/ID
 */
export function toEmbedUrl(url) {
  if (!url) return null
  // Parámetros del player de YouTube:
  //  rel=0 → sugerencias solo del mismo canal (no se pueden eliminar del todo)
  //  iv_load_policy=3 → sin tarjetas/anotaciones superpuestas
  const conParamsYT = (embedUrl) => {
    const e = new URL(embedUrl)
    e.searchParams.set('rel', '0')
    e.searchParams.set('iv_load_policy', '3')
    return e.toString()
  }
  try {
    const u = new URL(url.trim())
    const host = u.hostname.replace(/^www\./, '')

    // --- YouTube ---
    if (host === 'youtu.be') {
      const id = u.pathname.slice(1).split('/')[0]
      return id ? conParamsYT(`https://www.youtube.com/embed/${id}`) : url
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (u.pathname === '/watch') {
        const id = u.searchParams.get('v')
        return id ? conParamsYT(`https://www.youtube.com/embed/${id}`) : url
      }
      if (u.pathname.startsWith('/shorts/') || u.pathname.startsWith('/live/')) {
        return conParamsYT(`https://www.youtube.com/embed/${u.pathname.split('/')[2]}`)
      }
      return conParamsYT(url) // /embed/: agrega params igual
    }

    // --- Vimeo ---
    if (host === 'player.vimeo.com') return url // ya es embed
    if (host === 'vimeo.com') {
      // Formatos: /123456789  |  /123456789/hash (video oculto)
      const partes = u.pathname.split('/').filter(Boolean)
      const id = partes.find(p => /^\d+$/.test(p))
      if (id) {
        const idx = partes.indexOf(id)
        const hash = partes[idx + 1] // hash de video oculto, si existe
        return hash
          ? `https://player.vimeo.com/video/${id}?h=${hash}`
          : `https://player.vimeo.com/video/${id}`
      }
      return url
    }

    // --- Loom ---
    if (host === 'loom.com') {
      if (u.pathname.startsWith('/share/')) {
        return `https://www.loom.com/embed/${u.pathname.split('/')[2]}`
      }
      return url // /embed/ ya está bien
    }

    return url // otra plataforma: se usa tal cual
  } catch {
    return url
  }
}
