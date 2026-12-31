/** Digits only, for wa.me. A bare 10-digit Indian mobile gets its 91. */
export function waNumber(raw: string): string {
  const d = raw.replace(/\D/g, '').replace(/^0+/, '')
  return d.length === 10 ? '91' + d : d
}

export function waLink(raw: string, text: string): string {
  const n = waNumber(raw)
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : ''
}

export function instagramHandle(raw: string): string {
  const s = raw.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '')
  return /^[A-Za-z0-9._]{1,30}/.exec(s)?.[0] ?? ''
}

/** Turns a pasted YouTube or Vimeo link into a safe embed address, or null. */
export function videoEmbed(raw: string): string | null {
  let u: URL
  try { u = new URL(raw.trim()) } catch { return null }
  const host = u.hostname.replace(/^(www|m)\./, '')
  let id: string | undefined
  if (host === 'youtu.be') id = u.pathname.slice(1)
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com')
    id = u.searchParams.get('v') ?? /^\/(?:shorts|embed|live)\/([^/]+)/.exec(u.pathname)?.[1]
  if (id && /^[\w-]{11}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const m = /\/(\d{6,})(?:\/([0-9a-f]+))?/.exec(u.pathname)
    const h = m?.[2] ?? u.searchParams.get('h')
    if (m) return `https://player.vimeo.com/video/${m[1]}${h && /^[0-9a-f]+$/.test(h) ? `?h=${h}` : ''}`
  }
  return null
}

/** Trusts the bytes, not the declared type. SVG is refused: it can carry script. */
export function imageType(b: Uint8Array): 'jpg' | 'png' | 'webp' | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg'
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png'
  const s = String.fromCharCode(...b.slice(0, 12))
  return s.startsWith('RIFF') && s.endsWith('WEBP') ? 'webp' : null
}

export function slugify(s: string): string {
  return s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50)
}

export async function sha256(s: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join('')
}
