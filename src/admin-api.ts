import { Hono } from 'hono'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { type Env, type Photo, SETTING_KEYS, getSettings, overLimit, rows } from './db.ts'
import { imageType, instagramHandle, sha256, slugify, videoEmbed } from './util.ts'

const WEEK = 7 * 86400
const MAX_IMAGE = 5 * 1024 * 1024
// The only columns the admin page may write, per table.
const FIELDS = {
  categories: ['name_en', 'name_hi', 'note_en', 'note_hi'],
  photos: ['alt_en', 'alt_hi', 'category_id'],
  films: ['title_en', 'title_hi', 'url'],
  bundles: ['name_en', 'name_hi', 'items_en', 'items_hi', 'price'],
} as const
type Table = keyof typeof FIELDS
const isTable = (t: string): t is Table => Object.hasOwn(FIELDS, t)

const api = new Hono<{ Bindings: Env }>()

// A cross-site page cannot add this header without a CORS preflight, which we never grant.
api.use(async (c, next) => {
  if (c.req.method !== 'GET' && c.req.header('X-Admin') !== '1') return c.json({ error: 'Refused' }, 403)
  c.header('Cache-Control', 'no-store')
  await next()
})

api.post('/login', async (c) => {
  if (!c.env.ADMIN_PASSWORD) return c.json({ error: 'No admin password is set yet. Add ADMIN_PASSWORD as a secret in Cloudflare.' }, 503)
  const ip = c.req.header('CF-Connecting-IP') ?? 'local'
  if (await overLimit(c.env.DB, 'login', ip, 10, 15)) return c.json({ error: 'Too many tries. Wait 15 minutes and try again.' }, 429)
  const { password } = await c.req.json<{ password?: string }>().catch(() => ({ password: '' }))
  // Comparing digests keeps the comparison independent of the password itself.
  if ((await sha256(String(password ?? ''))) !== (await sha256(c.env.ADMIN_PASSWORD))) return c.json({ error: 'That password is not right.' }, 401)
  const token = crypto.randomUUID() + crypto.randomUUID()
  await c.env.DB.batch([
    c.env.DB.prepare(`DELETE FROM sessions WHERE expires < ?`).bind(Date.now()),
    c.env.DB.prepare(`INSERT INTO sessions VALUES (?,?)`).bind(await sessionHash(token, c.env.ADMIN_PASSWORD), Date.now() + WEEK * 1000),
    c.env.DB.prepare(`DELETE FROM hits WHERE kind='login' AND ip=?`).bind(ip),
  ])
  setCookie(c, 'admin', token, { httpOnly: true, sameSite: 'Strict', secure: new URL(c.req.url).protocol === 'https:', path: '/', maxAge: WEEK })
  return c.json({ ok: true })
})

/** Mixing the password in means changing it signs every device out. */
const sessionHash = (token: string, password: string) => sha256(`${token}:${password}`)

api.use(async (c, next) => {
  const token = getCookie(c, 'admin')
  const ok = token && c.env.ADMIN_PASSWORD &&
    (await c.env.DB.prepare(`SELECT 1 FROM sessions WHERE hash=? AND expires>?`).bind(await sessionHash(token, c.env.ADMIN_PASSWORD), Date.now()).first())
  if (!ok) return c.json({ error: 'Please sign in again.' }, 401)
  await next()
})

api.post('/logout', async (c) => {
  await c.env.DB.prepare(`DELETE FROM sessions WHERE hash=?`).bind(await sessionHash(getCookie(c, 'admin')!, c.env.ADMIN_PASSWORD!)).run()
  deleteCookie(c, 'admin', { path: '/' })
  return c.json({ ok: true })
})

api.get('/all', async (c) => {
  const db = c.env.DB
  const [settings, categories, photos, films, bundles, enquiries] = await Promise.all([
    getSettings(db), rows(db, 'categories'), rows(db, 'photos'), rows(db, 'films'), rows(db, 'bundles'),
    db.prepare(`SELECT * FROM enquiries ORDER BY created DESC LIMIT 500`).all().then((r) => r.results),
  ])
  return c.json({ settings, categories, photos, films, bundles, enquiries })
})

api.put('/settings', async (c) => {
  const body = await c.req.json<Record<string, unknown>>()
  const text = SETTING_KEYS.filter((k) => k !== 'logo' && typeof body[k] === 'string')
  const clean: Record<string, string> = {}
  for (const k of text) clean[k] = (body[k] as string).trim().slice(0, 3000)
  for (const k of ['whatsapp', 'phone']) {
    const digits = clean[k]?.replace(/\D/g, '')
    if (digits && (digits.length < 10 || digits.length > 15)) return c.json({ error: `The ${k === 'phone' ? 'phone' : 'WhatsApp'} number looks wrong. Include the country code, like +91.` }, 400)
  }
  if (clean.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email)) return c.json({ error: 'That email address looks wrong.' }, 400)
  if (clean.instagram) {
    clean.instagram = instagramHandle(clean.instagram)
    if (!clean.instagram) return c.json({ error: 'That Instagram name looks wrong.' }, 400)
  }
  const put = c.env.DB.prepare(`INSERT INTO settings VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value`)
  if (text.length) await c.env.DB.batch(text.map((k) => put.bind(k, clean[k])))
  return c.json({ ok: true })
})

class BadImage extends Error {}

async function store(env: Env, f: unknown): Promise<string> {
  if (!(f instanceof File)) throw new BadImage('No picture was received.')
  if (f.size > MAX_IMAGE) throw new BadImage('That picture is too large.')
  const buf = await f.arrayBuffer()
  const ext = imageType(new Uint8Array(buf))
  if (!ext) throw new BadImage('Use a JPG, PNG or WebP picture.')
  const name = `${crypto.randomUUID()}.${ext}`
  await env.MEDIA.put(name, buf)
  return `/media/${name}`
}
const drop = (env: Env, ...urls: (string | undefined)[]) =>
  Promise.all(urls.filter((u) => u?.startsWith('/media/')).map((u) => env.MEDIA.delete(u!.slice(7))))

api.post('/logo', async (c) => {
  const url = await store(c.env, (await c.req.formData()).get('full'))
  const old = (await getSettings(c.env.DB)).logo
  await c.env.DB.prepare(`INSERT INTO settings VALUES ('logo',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value`).bind(url).run()
  await drop(c.env, old)
  return c.json({ url })
})
api.delete('/logo', async (c) => {
  const old = (await getSettings(c.env.DB)).logo
  await c.env.DB.prepare(`DELETE FROM settings WHERE key='logo'`).run()
  await drop(c.env, old)
  return c.json({ ok: true })
})

async function storePhoto(env: Env, form: FormData) {
  const w = Number(form.get('w')), h = Number(form.get('h'))
  if (!(w > 0 && h > 0 && w < 20000 && h < 20000)) throw new BadImage('That picture could not be read.')
  const [src, thumb] = await Promise.all([store(env, form.get('full')), store(env, form.get('thumb'))])
  return { src, thumb, w: Math.round(w), h: Math.round(h) }
}

api.post('/photos', async (c) => {
  const form = await c.req.formData()
  const cat = Number(form.get('category_id'))
  if (!(await c.env.DB.prepare(`SELECT 1 FROM categories WHERE id=?`).bind(cat).first())) return c.json({ error: 'Choose a ceremony first.' }, 400)
  const p = await storePhoto(c.env, form)
  const row = await c.env.DB.prepare(`INSERT INTO photos (category_id,src,thumb,w,h,sort) VALUES (?,?,?,?,?,(SELECT COALESCE(MAX(sort),0)+1 FROM photos)) RETURNING *`)
    .bind(cat, p.src, p.thumb, p.w, p.h).first()
  return c.json(row)
})

api.post('/photos/:id/replace', async (c) => {
  const old = await c.env.DB.prepare(`SELECT * FROM photos WHERE id=?`).bind(c.req.param('id')).first<Photo>()
  if (!old) return c.json({ error: 'That photo is gone.' }, 404)
  const p = await storePhoto(c.env, await c.req.formData())
  // The old description belongs to the old picture.
  const row = await c.env.DB.prepare(`UPDATE photos SET src=?,thumb=?,w=?,h=?,sample=0,credit='',alt_en='',alt_hi='' WHERE id=? RETURNING *`)
    .bind(p.src, p.thumb, p.w, p.h, old.id).first()
  await drop(c.env, old.src, old.thumb)
  return c.json(row)
})

api.delete('/samples', async (c) => {
  await c.env.DB.prepare(`DELETE FROM photos WHERE sample=1`).run()
  return c.json({ ok: true })
})

api.put('/enquiries/:id', async (c) => {
  const { seen } = await c.req.json<{ seen: boolean }>()
  await c.env.DB.prepare(`UPDATE enquiries SET seen=? WHERE id=?`).bind(seen ? 1 : 0, c.req.param('id')).run()
  return c.json({ ok: true })
})
api.delete('/enquiries/:id', async (c) => {
  await c.env.DB.prepare(`DELETE FROM enquiries WHERE id=?`).bind(c.req.param('id')).run()
  return c.json({ ok: true })
})

api.put('/:table/order', async (c) => {
  const table = c.req.param('table')
  if (!isTable(table)) return c.notFound()
  const { ids } = await c.req.json<{ ids: number[] }>()
  const st = c.env.DB.prepare(`UPDATE ${table} SET sort=? WHERE id=?`)
  if (Array.isArray(ids) && ids.length) await c.env.DB.batch(ids.map((id, i) => st.bind(i, Number(id))))
  return c.json({ ok: true })
})

/** Keeps known columns only, and checks the ones the public site depends on. */
function clean(table: Table, body: Record<string, unknown>, creating: boolean): [string[], (string | number)[]] | string {
  const cols = FIELDS[table].filter((f) => body[f] !== undefined)
  const vals = cols.map((f) => (f === 'category_id' ? Number(body[f]) : String(body[f]).trim().slice(0, 3000)))
  const get = (f: string) => vals[(cols as string[]).indexOf(f)]
  const main = table === 'films' ? 'title_en' : 'name_en'
  if (table !== 'photos' && (creating || (cols as string[]).includes(main)) && !get(main)) return 'The English name is needed.'
  if (table === 'films' && (creating || (cols as string[]).includes('url')) && !videoEmbed(String(get('url') ?? ''))) return 'Paste a YouTube or Vimeo link.'
  if (!cols.length) return 'Nothing to save.'
  return [cols as string[], vals]
}

api.post('/:table', async (c) => {
  const table = c.req.param('table')
  if (!isTable(table) || table === 'photos') return c.notFound()
  const r = clean(table, await c.req.json(), true)
  if (typeof r === 'string') return c.json({ error: r }, 400)
  const [cols, vals] = r
  if (table === 'categories') {
    const base = slugify(String(vals[cols.indexOf('name_en')])) || 'gallery'
    const taken = await c.env.DB.prepare(`SELECT 1 FROM categories WHERE slug=?`).bind(base).first()
    cols.push('slug'); vals.push(taken ? `${base}-${Date.now().toString(36)}` : base)
  }
  const row = await c.env.DB.prepare(`INSERT INTO ${table} (${cols.join()},sort) VALUES (${cols.map(() => '?').join()},(SELECT COALESCE(MAX(sort),0)+1 FROM ${table})) RETURNING *`).bind(...vals).first()
  return c.json(row)
})

api.put('/:table/:id', async (c) => {
  const table = c.req.param('table')
  if (!isTable(table)) return c.notFound()
  const r = clean(table, await c.req.json(), false)
  if (typeof r === 'string') return c.json({ error: r }, 400)
  const row = await c.env.DB.prepare(`UPDATE ${table} SET ${r[0].map((x) => x + '=?').join()} WHERE id=? RETURNING *`).bind(...r[1], c.req.param('id')).first()
  return row ? c.json(row) : c.json({ error: 'That item is gone.' }, 404)
})

api.delete('/:table/:id', async (c) => {
  const table = c.req.param('table'), id = c.req.param('id')
  if (!isTable(table)) return c.notFound()
  if (table === 'categories' && (await c.env.DB.prepare(`SELECT 1 FROM photos WHERE category_id=?`).bind(id).first()))
    return c.json({ error: 'Delete or move the photos in this ceremony first.' }, 400)
  const row = await c.env.DB.prepare(`DELETE FROM ${table} WHERE id=? RETURNING *`).bind(id).first<Partial<Photo>>()
  if (table === 'photos') await drop(c.env, row?.src, row?.thumb)
  return c.json({ ok: true })
})

api.onError((e, c) => {
  if (e instanceof BadImage) return c.json({ error: e.message }, 400)
  console.error(e)
  return c.json({ error: 'Something went wrong. Please try again.' }, 500)
})

export default api
