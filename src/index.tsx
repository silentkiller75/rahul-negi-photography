import { type Context, Hono } from 'hono'
import adminApi from './admin-api.ts'
import { type Bundle, type Category, type Env, type Film, type Photo, ensureReady, getSettings, overLimit, publicPhotos, rows } from './db.ts'
import { Bundles, Contact, type Ctx, Films, Home, Missing, Portfolio, url } from './pages.tsx'
import { type Lang, strings } from './strings.ts'

type C = Context<{ Bindings: Env }>
const app = new Hono<{ Bindings: Env }>()

app.use(async (c, next) => {
  await next()
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin')
  c.header('X-Frame-Options', 'DENY')
  c.header('Content-Security-Policy', "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; frame-src https://www.youtube-nocookie.com https://player.vimeo.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
})

app.get('/media/:name', async (c) => {
  const name = c.req.param('name')
  const type = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[name.split('.')[1]]
  const body = type && (await c.env.MEDIA.get(name, { type: 'stream', cacheTtl: 86400 }))
  if (!body) return c.text('Not found', 404)
  // Names are random and never reused, so browsers may keep them for good.
  return c.body(body, 200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=31536000, immutable' })
})

app.use(async (c, next) => { await ensureReady(c.env.DB); await next() })
app.route('/api/admin', adminApi)

async function context(c: C, lang: Lang, path: string): Promise<{ ctx: Ctx; films: Film[] }> {
  const [settings, films] = await Promise.all([getSettings(c.env.DB), rows<Film>(c.env.DB, 'films')])
  return { ctx: { lang, path, origin: new URL(c.req.url).origin, settings, hasFilms: films.length > 0 }, films }
}
async function gallery(c: C) {
  const [cats, all] = await Promise.all([rows<Category>(c.env.DB, 'categories'), rows<Photo>(c.env.DB, 'photos')])
  const photos = publicPhotos(all)
  return cats.map((cat) => ({ ...cat, photos: photos.filter((p) => p.category_id === cat.id) }))
}
const bundlesOf = (c: C) => rows<Bundle>(c.env.DB, 'bundles')

for (const lang of ['en', 'hi'] as const) {
  const at = (p: string) => url(lang, p)

  app.get(at('/'), async (c) => {
    const [{ ctx }, cats, bundles] = await Promise.all([context(c, lang, '/'), gallery(c), bundlesOf(c)])
    const all = cats.flatMap((cat) => cat.photos.map((photo) => ({ photo, cat })))
    const hero = all.find((x) => String(x.photo.id) === ctx.settings.hero) ?? all.find((x) => x.cat.slug === 'wedding') ?? all[0] ?? null
    return c.html(<Home ctx={ctx} cats={cats} bundles={bundles} hero={hero} />)
  })

  app.get(at('/portfolio'), async (c) => {
    const [{ ctx }, cats] = await Promise.all([context(c, lang, '/portfolio'), gallery(c)])
    return c.html(<Portfolio ctx={ctx} cats={cats} />)
  })
  app.get(at('/portfolio/:slug'), async (c) => {
    const slug = c.req.param('slug')!
    const [{ ctx }, cats] = await Promise.all([context(c, lang, '/portfolio/' + slug), gallery(c)])
    const current = cats.find((x) => x.slug === slug)
    return current ? c.html(<Portfolio ctx={ctx} cats={cats} current={current} />) : c.html(<Missing ctx={ctx} />, 404)
  })

  app.get(at('/films'), async (c) => {
    const { ctx, films } = await context(c, lang, '/films')
    return c.html(<Films ctx={ctx} films={films} />)
  })
  app.get(at('/bundles'), async (c) => {
    const [{ ctx }, bundles] = await Promise.all([context(c, lang, '/bundles'), bundlesOf(c)])
    return c.html(<Bundles ctx={ctx} bundles={bundles} />)
  })

  app.get(at('/contact'), async (c) => {
    const [{ ctx }, bundles] = await Promise.all([context(c, lang, '/contact'), bundlesOf(c)])
    return c.html(<Contact ctx={ctx} bundles={bundles} state={{ values: { bundle: c.req.query('bundle') ?? '' } }} />)
  })
  app.post(at('/contact'), async (c) => {
    const [{ ctx }, bundles] = await Promise.all([context(c, lang, '/contact'), bundlesOf(c)])
    const t = strings[lang], body = await c.req.parseBody()
    const max: Record<string, number> = { name: 100, phone: 30, email: 150, date: 10, venue: 150, bundle: 10, message: 2000 }
    const v = Object.fromEntries(Object.entries(max).map(([k, n]) => [k, typeof body[k] === 'string' ? (body[k] as string).trim().slice(0, n) : '']))
    const sent = () => c.html(<Contact ctx={ctx} bundles={bundles} state={{ sent: true, values: v }} />)
    if (body.website) return sent() // only bots fill the hidden field
    const digits = v.phone.replace(/\D/g, '').length
    let error = !v.name ? t.errName : digits < 10 || digits > 15 ? t.errPhone : v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email) ? t.errEmail : ''
    if (!error && (await overLimit(c.env.DB, 'enquiry', c.req.header('CF-Connecting-IP') ?? 'local', 5, 60))) error = t.errMany
    if (error) return c.html(<Contact ctx={ctx} bundles={bundles} state={{ values: v, error }} />, 400)
    const bundle = bundles.find((b) => String(b.id) === v.bundle)?.name_en ?? ''
    await c.env.DB.prepare(`INSERT INTO enquiries (name,phone,email,date,venue,bundle,message,lang,created) VALUES (?,?,?,?,?,?,?,?,?)`)
      .bind(v.name, v.phone, v.email, v.date, v.venue, bundle, v.message, lang, Date.now()).run()
    return sent()
  })
}

app.get('/robots.txt', (c) => c.text(`User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: ${new URL(c.req.url).origin}/sitemap.xml\n`))
app.get('/sitemap.xml', async (c) => {
  const origin = new URL(c.req.url).origin
  const cats = await rows<Category>(c.env.DB, 'categories')
  const paths = ['/', '/portfolio', ...cats.map((x) => '/portfolio/' + x.slug), '/bundles', '/contact']
  const body = paths.flatMap((p) => [url('en', p), url('hi', p)]).map((p) => `<url><loc>${origin}${p}</loc></url>`).join('')
  return c.body(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`, 200, { 'Content-Type': 'application/xml' })
})

app.notFound(async (c) => {
  const lang: Lang = c.req.path.startsWith('/hi/') ? 'hi' : 'en'
  const { ctx } = await context(c, lang, '/')
  return c.html(<Missing ctx={ctx} />, 404)
})

export default app
