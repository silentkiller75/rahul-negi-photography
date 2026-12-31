import { sampleHero, samples } from './samples.ts'

export type Env = { DB: D1Database; MEDIA: KVNamespace; ADMIN_PASSWORD?: string }
export type Category = { id: number; slug: string; name_en: string; name_hi: string; note_en: string; note_hi: string; sort: number }
export type Photo = { id: number; category_id: number; src: string; thumb: string; w: number; h: number; alt_en: string; alt_hi: string; credit: string; sample: number; sort: number }
export type Film = { id: number; title_en: string; title_hi: string; url: string; sort: number }
export type Bundle = { id: number; name_en: string; name_hi: string; items_en: string; items_hi: string; price: string; sort: number }
export type Settings = Record<string, string>

export const SETTING_KEYS = ['whatsapp', 'phone', 'email', 'instagram', 'about_en', 'about_hi', 'logo', 'hero'] as const

const schema = [
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name_en TEXT NOT NULL, name_hi TEXT NOT NULL DEFAULT '', note_en TEXT NOT NULL DEFAULT '', note_hi TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS photos (id INTEGER PRIMARY KEY, category_id INTEGER NOT NULL, src TEXT NOT NULL, thumb TEXT NOT NULL, w INTEGER NOT NULL, h INTEGER NOT NULL, alt_en TEXT NOT NULL DEFAULT '', alt_hi TEXT NOT NULL DEFAULT '', credit TEXT NOT NULL DEFAULT '', sample INTEGER NOT NULL DEFAULT 0, sort INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS films (id INTEGER PRIMARY KEY, title_en TEXT NOT NULL, title_hi TEXT NOT NULL DEFAULT '', url TEXT NOT NULL, sort INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS bundles (id INTEGER PRIMARY KEY, name_en TEXT NOT NULL, name_hi TEXT NOT NULL DEFAULT '', items_en TEXT NOT NULL DEFAULT '', items_hi TEXT NOT NULL DEFAULT '', price TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS enquiries (id INTEGER PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, date TEXT NOT NULL, venue TEXT NOT NULL, bundle TEXT NOT NULL, message TEXT NOT NULL, lang TEXT NOT NULL, created INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS hits (kind TEXT NOT NULL, ip TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS hits_ip ON hits (kind, ip, at)`,
]

const seedCategories: [string, string, string, string, string][] = [
  ['haldi', 'Haldi', 'हल्दी', 'Turmeric, family and a lot of laughing.', 'हल्दी, परिवार और ढेर सारी हँसी।'],
  ['mehndi', 'Mehndi', 'मेहंदी', 'Hands, patterns and the long quiet hours.', 'हाथ, बेल-बूटे और इत्मीनान के घंटे।'],
  ['sangeet', 'Sangeet', 'संगीत', 'Songs, dhol and everyone on their feet.', 'गीत, ढोल और थिरकते कदम।'],
  ['wedding', 'Wedding', 'विवाह', 'From the welcome of the baraat to the vidai.', 'बारात के स्वागत से विदाई तक।'],
  ['reception', 'Reception', 'रिसेप्शन', 'Lights, guests and the couple at ease.', 'रोशनी, मेहमान और नया जोड़ा।'],
  ['pre-wedding', 'Pre-wedding', 'प्री-वेडिंग', 'Just the two of you, somewhere you like.', 'बस आप दोनों, आपकी पसंद की जगह पर।'],
]

let ready: Promise<void> | undefined

/** Creates tables and first content on a fresh database, once per isolate. */
export function ensureReady(db: D1Database): Promise<void> {
  ready ??= setup(db).catch((e) => { ready = undefined; throw e })
  return ready
}

async function setup(db: D1Database) {
  await db.batch(schema.map((s) => db.prepare(s)))
  if (await db.prepare(`SELECT 1 FROM settings WHERE key='seeded'`).first()) return
  // Fixed ids + OR IGNORE: two isolates seeding at once cannot duplicate rows.
  const id = (slug: string) => seedCategories.findIndex((c) => c[0] === slug) + 1
  await db.batch([
    ...seedCategories.map((c, i) =>
      db.prepare(`INSERT OR IGNORE INTO categories (id,slug,name_en,name_hi,note_en,note_hi,sort) VALUES (?,?,?,?,?,?,?)`).bind(i + 1, ...c, i)),
    ...samples.map((p, i) =>
      db.prepare(`INSERT OR IGNORE INTO photos (id,category_id,src,thumb,w,h,alt_en,alt_hi,credit,sample,sort) VALUES (?,?,?,?,?,?,?,?,?,1,?)`)
        .bind(i + 1, id(p.category), `/samples/${p.file}.jpg`, `/samples/${p.file}-s.jpg`, p.w, p.h, p.alt_en, p.alt_hi, p.credit, i)),
    db.prepare(`INSERT OR IGNORE INTO settings VALUES ('hero',?)`).bind(String(samples.findIndex((p) => p.file === sampleHero) + 1)),
    db.prepare(`INSERT OR IGNORE INTO settings VALUES ('seeded','1')`),
  ])
}

export async function getSettings(db: D1Database): Promise<Settings> {
  const { results } = await db.prepare(`SELECT key,value FROM settings`).all<{ key: string; value: string }>()
  return Object.fromEntries(results.map((r) => [r.key, r.value]))
}

export async function rows<T>(db: D1Database, table: 'categories' | 'photos' | 'films' | 'bundles'): Promise<T[]> {
  return (await db.prepare(`SELECT * FROM ${table} ORDER BY sort, id`).all<T>()).results
}

/** Sample photos step aside in a category as soon as it has a real one. */
export function publicPhotos(photos: Photo[]): Photo[] {
  const real = new Set(photos.filter((p) => !p.sample).map((p) => p.category_id))
  return photos.filter((p) => !p.sample || !real.has(p.category_id))
}

/** Records a hit and says whether this address is over the limit. */
export async function overLimit(db: D1Database, kind: string, ip: string, max: number, minutes: number): Promise<boolean> {
  const now = Date.now()
  const [, , count] = await db.batch<{ n: number }>([
    db.prepare(`DELETE FROM hits WHERE at < ?`).bind(now - 86400_000),
    db.prepare(`INSERT INTO hits VALUES (?,?,?)`).bind(kind, ip, now),
    db.prepare(`SELECT COUNT(*) n FROM hits WHERE kind=? AND ip=? AND at>?`).bind(kind, ip, now - minutes * 60_000),
  ])
  return count.results[0].n > max
}
