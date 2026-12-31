import { raw } from 'hono/html'
import type { Child } from 'hono/jsx'
import { chowki, flourish, lotusMark, ridge, vasudhara } from './aipan.ts'
import type { Bundle, Category, Film, Photo, Settings } from './db.ts'
import { type Lang, strings } from './strings.ts'
import { instagramHandle, videoEmbed, waLink } from './util.ts'

export type Ctx = { lang: Lang; path: string; origin: string; settings: Settings; hasFilms: boolean }
type WithPhotos = Category & { photos: Photo[] }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
/** Hindi text when there is some, otherwise the English. */
export const pick = (o: object, key: string, lang: Lang): string => {
  const r = o as Record<string, string>
  return (lang === 'hi' && r[`${key}_hi`]) || r[`${key}_en`] || ''
}
export const url = (lang: Lang, path: string) => (lang === 'hi' ? '/hi' + (path === '/' ? '' : path) : path)
const alt = (p: Photo, c: Category, lang: Lang) => pick(p, 'alt', lang) || strings[lang].photoOf(pick(c, 'name', lang))

function Layout(p: { ctx: Ctx; title?: string; desc?: string; image?: string; missing?: boolean; page: string; children?: Child }) {
  const { ctx } = p, { lang, path, origin, settings } = ctx, t = strings[lang]
  const title = p.title ? `${p.title} | ${t.site}` : `${t.site}, ${t.basedV}`
  const desc = p.desc || t.intro
  const nav: [string, string][] = [['/portfolio', t.portfolio], ...(ctx.hasFilms ? [['/films', t.films] as [string, string]] : []), ['/bundles', t.bundles], ['/contact', t.contact]]
  const wa = waLink(settings.whatsapp ?? '', t.waHello)
  const ld = {
    '@context': 'https://schema.org', '@type': 'ProfessionalService', name: strings.en.site, url: origin, description: strings.en.intro,
    address: { '@type': 'PostalAddress', addressLocality: 'Almora', addressRegion: 'Uttarakhand', addressCountry: 'IN' },
    ...(settings.phone && { telephone: settings.phone }), ...(settings.email && { email: settings.email }), ...(p.image && { image: origin + p.image }),
  }
  return (
    <>
      {raw('<!DOCTYPE html>')}
      <html lang={lang}>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>{title}</title>
          <meta name="description" content={desc} />
          {p.missing ? <meta name="robots" content="noindex" /> : <>
            <link rel="canonical" href={origin + url(lang, path)} />
            <link rel="alternate" hreflang="en" href={origin + url('en', path)} />
            <link rel="alternate" hreflang="hi" href={origin + url('hi', path)} />
          </>}
          <meta property="og:title" content={title} />
          <meta property="og:description" content={desc} />
          {p.image && <meta property="og:image" content={origin + p.image} />}
          <meta name="theme-color" content="#8c2416" />
          <link rel="icon" href="/icon.svg" type="image/svg+xml" />
          <link rel="preload" href={`/fonts/yatra-one-${lang === 'hi' ? 'devanagari' : 'latin'}-400-normal.woff2`} as="font" type="font/woff2" crossorigin="" />
          <link rel="stylesheet" href="/site.css" />
          <script src="/boot.js" />
          <script src="/vendor/gsap.min.js" defer />
          <script src="/vendor/ScrollTrigger.min.js" defer />
          <script src="/motion.js" defer />
          <script src="/site.js" defer />
          <script type="application/ld+json">{raw(JSON.stringify(ld).replace(/</g, '\\u003c'))}</script>
        </head>
        <body class={p.page}>
          <a class="skip" href="#main">{t.skip}</a>
          <div class="intro-cloth" aria-hidden="true">{raw(lotusMark())}<p>{t.site}</p>{raw(vasudhara('intro'))}</div>
          <header class="top">
            <a class="brand" href={url(lang, '/')}>
              {settings.logo ? <img src={settings.logo} alt={t.site} /> : <>{raw(lotusMark())}<span>{t.site}</span></>}
            </a>
            <nav aria-label={t.menu}>
              {nav.map(([to, label]) => <a href={url(lang, to)} aria-current={path === to || path.startsWith(to + '/') ? 'page' : undefined}>{label}</a>)}
            </nav>
            <a class="lang" href={url(lang === 'hi' ? 'en' : 'hi', path)} lang={lang === 'hi' ? 'en' : 'hi'} hreflang={lang === 'hi' ? 'en' : 'hi'}>{lang === 'hi' ? 'English' : 'हिन्दी'}</a>
          </header>
          <main id="main">{p.children}</main>
          <footer>
            {raw(ridge(t.peaks))}
            <div class="foot">
              <p class="big">{t.site}</p>
              <p>{t.basedV}</p>
              <Reach ctx={ctx} />
              <p class="quiet">{t.peaksNote}: {t.peaks.join(', ')}</p>
            </div>
          </footer>
          {wa && <a class="wa" href={wa} target="_blank" rel="noopener"><WaIcon /><span>{t.chat}</span></a>}
        </body>
      </html>
    </>
  )
}

const WaIcon = () => raw('<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 20.5l1.3-4.4a8.5 8.5 0 1 1 3.2 3.1z"/><path d="M9 8.2c-.6 3.4 3.2 7.200 6.700 6.700l.8-1.700-2.200-1.200-1 .9c-1-.4-2-1.400-2.400-2.400l.9-1-1.200-2.200z" fill="currentColor" stroke="none"/></svg>')

function Reach({ ctx }: { ctx: Ctx }) {
  const s = ctx.settings, t = strings[ctx.lang], ig = instagramHandle(s.instagram ?? '')
  const wa = waLink(s.whatsapp ?? '', t.waHello)
  if (!wa && !s.phone && !s.email && !ig) return null
  return (
    <ul class="reach">
      {wa && <li><a href={wa} target="_blank" rel="noopener">WhatsApp</a></li>}
      {s.phone && <li><a href={`tel:${s.phone.replace(/[^\d+]/g, '')}`}>{s.phone}</a></li>}
      {s.email && <li><a href={`mailto:${s.email}`}>{s.email}</a></li>}
      {ig && <li><a href={`https://www.instagram.com/${ig}/`} target="_blank" rel="noopener">@{ig}</a></li>}
    </ul>
  )
}

function Shot(p: { photo: Photo; cat: Category; ctx: Ctx; sizes: string; eager?: boolean }) {
  const { photo: x, ctx } = p
  // Thumbnails are 800px on their longer side.
  const small = Math.round(x.w * Math.min(1, 800 / Math.max(x.w, x.h)))
  return (
    <span class="pic">
      <img src={x.thumb} srcset={`${x.thumb} ${small}w, ${x.src} ${x.w}w`} sizes={p.sizes} width={x.w} height={x.h} alt={alt(x, p.cat, ctx.lang)} loading={p.eager ? 'eager' : 'lazy'} decoding="async" />
      {x.sample ? <span class="sample">{strings[ctx.lang].sample}</span> : null}
    </span>
  )
}

/** The six ceremonies as one uneven wall of photos. */
function Wall({ ctx, cats }: { ctx: Ctx; cats: WithPhotos[] }) {
  return (
    <div class="wall">
      {cats.map((c) => (
        <a class="tile" href={url(ctx.lang, '/portfolio/' + c.slug)} data-more={c.photos.length > 1 ? JSON.stringify(c.photos.slice(1, 4).map((p) => p.thumb)) : undefined}>
          {c.photos[0] ? <Shot photo={c.photos[0]} cat={c} ctx={ctx} sizes="(max-width:700px) 92vw, (max-width:860px) 46vw, 32vw" /> : <span class="blank">{raw(lotusMark())}</span>}
          <span class="cap"><b>{pick(c, 'name', ctx.lang)}</b><span>{pick(c, 'note', ctx.lang)}</span></span>
        </a>
      ))}
    </div>
  )
}

/** Every heading on the public site: one word picked out in colour, with an Aipan line below. */
function Title({ ctx, text, h1 }: { ctx: Ctx; text: string; h1?: boolean }) {
  const H = h1 ? 'h1' : 'h2'
  const hit = strings[ctx.lang].accents.find((a) => text.includes(a))
  const [before, after] = hit ? text.split(hit) : [text, '']
  return <div class="title"><H>{before}{hit && <em>{hit}</em>}{after}</H>{raw(flourish())}</div>
}

export function Home({ ctx, cats, bundles, hero }: { ctx: Ctx; cats: WithPhotos[]; bundles: Bundle[]; hero: { photo: Photo; cat: Category } | null }) {
  const t = strings[ctx.lang]
  return (
    <Layout ctx={ctx} page="home" image={hero?.photo.src}>
      <section class="hero geru">
        <div class="say">
          <h1>{t.name} <span>{t.craft}</span></h1>
          {raw(flourish())}
          <p class="lead">{t.intro}</p>
          <p class="acts"><a class="btn" href={url(ctx.lang, '/portfolio')}>{t.see}</a><a class="txt" href={url(ctx.lang, '/contact')}>{t.ask}</a></p>
          <p class="note">{t.frameNote}</p>
        </div>
        <div class="frame">
          {raw(chowki(hero && { src: hero.photo.src, alt: alt(hero.photo, hero.cat, ctx.lang) }, esc))}
          {hero?.photo.sample ? <span class="sample">{t.sample}</span> : null}
        </div>
      </section>
      <section class="plain">
        <div class="drip">{raw(vasudhara('v1'))}</div>
        <Title ctx={ctx} text={t.ceremonies} />
        <Wall ctx={ctx} cats={cats} />
      </section>
      <section class="about">
        <Title ctx={ctx} text={t.aboutH} />
        <p class="lead">{pick(ctx.settings, 'about', ctx.lang) || t.about}</p>
        <dl>
          <div><dt>{t.based}</dt><dd>{t.basedV}</dd></div>
          <div><dt>{t.travel}</dt><dd>{t.travelV}</dd></div>
          <div><dt>{t.covers}</dt><dd>{cats.map((c) => pick(c, 'name', ctx.lang)).join(', ')}</dd></div>
        </dl>
      </section>
      <BundleBand ctx={ctx} bundles={bundles} />
      <Enquire ctx={ctx} bundles={bundles} />
    </Layout>
  )
}

export function Portfolio({ ctx, cats, current }: { ctx: Ctx; cats: WithPhotos[]; current?: WithPhotos }) {
  const t = strings[ctx.lang]
  const shown = (current ? [current] : cats).flatMap((c) => c.photos.map((photo) => ({ photo, cat: c as Category })))
  const title = current ? pick(current, 'name', ctx.lang) : t.portfolio
  return (
    <Layout ctx={ctx} page="inner" title={title} desc={current && pick(current, 'note', ctx.lang)} image={shown[0]?.photo.src}>
      <section class="head geru"><Title ctx={ctx} text={title} h1 />{current && <p>{pick(current, 'note', ctx.lang)}</p>}</section>
      <section class="plain">
        <div class="drip">{raw(vasudhara('v1'))}</div>
        <nav class="pills" aria-label={t.ceremonies}>
          <a href={url(ctx.lang, '/portfolio')} aria-current={current ? undefined : 'page'}>{t.all}</a>
          {cats.map((c) => <a href={url(ctx.lang, '/portfolio/' + c.slug)} aria-current={c.id === current?.id ? 'page' : undefined}>{pick(c, 'name', ctx.lang)}</a>)}
        </nav>
        {shown.length ? (
          <div class="shots" data-close={t.close} data-prev={t.prev} data-next={t.next}>
            {shown.map(({ photo, cat }, i) => (
              <a href={photo.src}><Shot photo={photo} cat={cat} ctx={ctx} eager={i < 3} sizes="(max-width:860px) 48vw, 32vw" /></a>
            ))}
          </div>
        ) : <div class="none">{raw(lotusMark())}<p>{t.empty}</p></div>}
        {shown.some((s) => s.photo.sample && s.photo.credit) && <p class="credits">{t.sample}: {[...new Set(shown.filter((s) => s.photo.sample).map((s) => s.photo.credit))].join('; ')}</p>}
      </section>
    </Layout>
  )
}

export function Films({ ctx, films }: { ctx: Ctx; films: Film[] }) {
  const t = strings[ctx.lang]
  return (
    <Layout ctx={ctx} page="inner" title={t.films}>
      <section class="head geru"><Title ctx={ctx} text={t.films} h1 /></section>
      <section class="plain dark">
        <div class="drip">{raw(vasudhara('v1'))}</div>
        {films.length ? <div class="films">{films.map((x) => (
          <figure>
            <span class="pic"><iframe src={videoEmbed(x.url) ?? 'about:blank'} title={pick(x, 'title', ctx.lang)} loading="lazy" allow="fullscreen; picture-in-picture; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" /></span>
            <figcaption>{pick(x, 'title', ctx.lang)}</figcaption>
          </figure>))}</div>
          : <div class="none">{raw(lotusMark())}<p>{t.filmsNone}</p></div>}
      </section>
    </Layout>
  )
}

function BundleBand({ ctx, bundles, h1 }: { ctx: Ctx; bundles: Bundle[]; h1?: boolean }) {
  const { lang, settings } = ctx, t = strings[lang]
  const wa = waLink(settings.whatsapp ?? '', t.waHello)
  return (
    <section class="pichhaura">
      <div class="cloth">
        <Title ctx={ctx} text={t.bundles} h1={h1} />
        <p class="lead">{bundles.length ? t.bundlesIntro : t.bundlesNone}</p>
        {bundles.length ? <div class="bundles">{bundles.map((b) => {
          const name = pick(b, 'name', lang), link = waLink(settings.whatsapp ?? '', t.waBundle(name))
          return (
            <article>
              <h3>{name}</h3>
              {b.price && <p class="price">{b.price}</p>}
              <ul>{pick(b, 'items', lang).split('\n').filter((x) => x.trim()).map((x) => <li>{x}</li>)}</ul>
              {link ? <a class="btn" href={link} target="_blank" rel="noopener">{t.book}</a>
                : <a class="btn" href={`${url(lang, '/contact')}?bundle=${b.id}`}>{t.askBundle}</a>}
            </article>
          )
        })}</div> : wa ? <a class="btn" href={wa} target="_blank" rel="noopener">{t.chat}</a> : <a class="btn" href={url(lang, '/contact')}>{t.ask}</a>}
      </div>
    </section>
  )
}

export const Bundles = ({ ctx, bundles }: { ctx: Ctx; bundles: Bundle[] }) => (
  <Layout ctx={ctx} page="inner cloths" title={strings[ctx.lang].bundles}><BundleBand ctx={ctx} bundles={bundles} h1 /></Layout>
)

export type FormState = { values?: Record<string, string>; error?: string; sent?: boolean }

function Enquire({ ctx, bundles, h1, state = {} }: { ctx: Ctx; bundles: Bundle[]; h1?: boolean; state?: FormState }) {
  const { lang, settings: s } = ctx, t = strings[lang], v = state.values ?? {}
  const direct = s.whatsapp || s.phone || s.email || s.instagram
  if (state.sent) {
    const wa = waLink(s.whatsapp ?? '', t.waSent(v.name ?? '', v.date ?? '', v.venue ?? ''))
    return <section class="enquire geru sent joy"><div>{raw(lotusMark())}<h1>{t.sentH}</h1><p class="lead">{t.sentP}</p>{wa && <a class="btn" href={wa} target="_blank" rel="noopener">{t.sentWa}</a>}</div></section>
  }
  return (
    <section class="enquire geru">
      <div class="intro">
        <Title ctx={ctx} text={t.formH} h1={h1} />
        <p class="lead">{t.formP}</p>
        {direct && <><h3>{t.direct}</h3><Reach ctx={ctx} /></>}
      </div>
      <form method="post" action={url(lang, '/contact')}>
        {state.error && <p class="error" role="alert">{state.error}</p>}
        <label>{t.fName}<input name="name" required maxlength={100} autocomplete="name" value={v.name} /></label>
        <label>{t.fPhone}<input name="phone" required type="tel" maxlength={30} autocomplete="tel" value={v.phone} /></label>
        <label>{t.fDate}<input name="date" type="date" value={v.date} /></label>
        <label>{t.fVenue}<input name="venue" maxlength={150} value={v.venue} /></label>
        <label>{t.fEmail}<input name="email" type="email" maxlength={150} autocomplete="email" value={v.email} /></label>
        {bundles.length > 0 && <label>{t.fBundle}<select name="bundle"><option value="">{t.fNone}</option>{bundles.map((b) => <option value={String(b.id)} selected={String(b.id) === v.bundle}>{pick(b, 'name', lang)}</option>)}</select></label>}
        <label class="wide">{t.fMsg}<textarea name="message" rows={4} maxlength={2000}>{v.message}</textarea></label>
        <label class="hp" aria-hidden="true">Website<input name="website" tabindex={-1} autocomplete="off" /></label>
        <button class="btn" type="submit">{t.send}</button>
      </form>
    </section>
  )
}

export const Contact = ({ ctx, bundles, state }: { ctx: Ctx; bundles: Bundle[]; state?: FormState }) => (
  <Layout ctx={ctx} page="inner" title={strings[ctx.lang].contact}><Enquire ctx={ctx} bundles={bundles} state={state} h1 /></Layout>
)

export function Missing({ ctx }: { ctx: Ctx }) {
  const t = strings[ctx.lang]
  return <Layout ctx={ctx} page="inner" title={t.missH} missing><section class="enquire geru sent"><div>{raw(lotusMark())}<h1>{t.missH}</h1><p class="lead">{t.missP}</p><a class="btn" href={url(ctx.lang, '/')}>{t.home}</a></div></section></Layout>
}
