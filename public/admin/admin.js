const app = document.getElementById('app'), toastEl = document.getElementById('toast')
let data, tab = 'photos', cat

/** Builds an element. Text is always set as text, never as markup. */
function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.')
  const el = document.createElement(name)
  if (cls.length) el.className = cls.join(' ')
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
    else if (k in el && k !== 'list') el[k] = v
    else el.setAttribute(k, v)
  }
  el.append(...kids.flat().filter((k) => k != null && k !== false))
  return el
}

let timer
function toast(msg, bad) {
  toastEl.textContent = msg
  toastEl.className = bad ? 'bad' : ''
  clearTimeout(timer)
  timer = setTimeout(() => { toastEl.textContent = '' }, bad ? 7000 : 2500)
}

async function call(method, path, body) {
  const form = body instanceof FormData
  const res = await fetch('/api/admin' + path, {
    method, headers: { 'X-Admin': '1', ...(body && !form && { 'Content-Type': 'application/json' }) },
    body: body && (form ? body : JSON.stringify(body)),
  }).catch(() => { throw new Error('No connection. Check the internet and try again.') })
  const out = await res.json().catch(() => ({ error: 'Something went wrong. Please try again.' }))
  if (res.status === 401 && path !== '/login') { login(); throw new Error(out.error) }
  if (!res.ok) throw new Error(out.error)
  return out
}
/** Runs a save, shows how it went, then redraws from the server's copy. */
async function act(fn, done, redraw = true) {
  try {
    await fn()
    if (redraw) { data = await call('GET', '/all'); draw() }
    if (done) toast(done)
    return true
  } catch (e) { toast(e.message, true); return false }
}

function ask(question, yes) {
  return new Promise((done) => {
    const d = h('dialog', { onclose: () => { d.remove(); done(d.returnValue === 'yes') } },
      h('form.stack', { method: 'dialog' }, h('p', { style: 'margin:0' }, question),
        h('div.row', {}, h('button.go', { value: 'yes' }, yes), h('button', { value: 'no' }, 'Keep it'))))
    document.body.append(d)
    d.showModal()
  })
}

// Pictures are shrunk here, in the browser, so uploads are quick and hosting stays free.
async function shrink(img, max, type = 'image/jpeg', q = 0.84) {
  const k = Math.min(1, max / Math.max(img.width, img.height))
  const c = h('canvas', { width: Math.round(img.width * k), height: Math.round(img.height * k) })
  const g = c.getContext('2d')
  g.imageSmoothingQuality = 'high'
  g.drawImage(img, 0, 0, c.width, c.height)
  return { blob: await new Promise((r) => c.toBlob(r, type, q)), w: c.width, h: c.height }
}
async function open(file) {
  try { return await createImageBitmap(file) } catch { throw new Error(`${file.name} could not be opened. Use a JPG or PNG.`) }
}
async function photoForm(file) {
  const img = await open(file)
  const [full, thumb] = [await shrink(img, 2000), await shrink(img, 800, 'image/jpeg', 0.78)]
  img.close()
  const f = new FormData()
  f.append('full', full.blob, 'full.jpg'); f.append('thumb', thumb.blob, 'thumb.jpg')
  f.append('w', full.w); f.append('h', full.h)
  return f
}
const picker = (label, onfiles, multiple, cls = '') =>
  h('label.file' + cls, {}, label, h('input', { type: 'file', accept: 'image/*', multiple, onchange: (e) => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) onfiles(fs) } }))

async function upload(files) {
  let ok = 0
  const failed = []
  for (const [i, file] of files.entries()) {
    toast(`Uploading ${i + 1} of ${files.length}…`)
    clearTimeout(timer)
    try {
      const f = await photoForm(file)
      f.append('category_id', cat)
      await call('POST', '/photos', f)
      ok++
    } catch (e) { failed.push(e.message) }
  }
  await act(async () => {}, null)
  failed.length ? toast(`${ok} uploaded, ${failed.length} failed. ${failed[0]}`, true) : toast(`${ok} uploaded`)
}

function move(table, list, i, by) {
  const ids = list.map((x) => x.id);
  [ids[i], ids[i + by]] = [ids[i + by], ids[i]]
  return act(() => call('PUT', `/${table}/order`, { ids }))
}
const field = (label, name, value = '', props = {}) =>
  h('label', {}, label, h(props.rows ? 'textarea' : 'input', { name, value: value ?? '', ...props }))
const values = (form) => Object.fromEntries(new FormData(form))

const views = {
  photos() {
    const c = data.categories.find((x) => x.id === cat) ?? data.categories[0]
    cat = c?.id
    const list = data.photos.filter((p) => p.category_id === cat)
    const drop = h('div.drop', {
      ondragover: (e) => { e.preventDefault(); drop.classList.add('over') },
      ondragleave: () => drop.classList.remove('over'),
      ondrop: (e) => { e.preventDefault(); drop.classList.remove('over'); upload([...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'))) },
    }, picker('Add photos', upload, true, '.go'), h('p.hint', { style: 'margin:10px auto 0' }, 'Choose several at once, or drop them here. They are made web-sized for you.'))
    return [
      h('h2', {}, 'Photos'),
      h('p.hint', {}, 'The first photo in each ceremony is its cover on the home page. Sample photos leave the website as soon as that ceremony has one of your own.'),
      h('div.cats', {}, data.categories.map((x) => h('button', { type: 'button', 'aria-pressed': String(x.id === cat), onclick: () => { cat = x.id; draw() } }, `${x.name_en} (${data.photos.filter((p) => p.category_id === x.id).length})`))),
      c && drop,
      h('div.grid', {}, list.map((p, i) => h('div.ph', {},
        h('img', { src: p.thumb, alt: p.alt_en || `${c.name_en} photo ${i + 1}`, loading: 'lazy' }),
        p.sample ? h('span.tag', {}, 'Sample') : null,
        String(p.id) === data.settings.hero ? h('span.tag.home', {}, 'Home page') : null,
        h('div.row', {},
          picker('Change', ([f]) => act(async () => { toast('Uploading…'); await call('POST', `/photos/${p.id}/replace`, await photoForm(f)) }, 'Photo changed')),
          h('button', { onclick: async () => { if (await ask('Delete this photo?', 'Delete photo')) act(() => call('DELETE', '/photos/' + p.id), 'Photo deleted') } }, 'Delete')),
        h('div.row', {},
          h('button', { disabled: !i, 'aria-label': 'Move earlier', onclick: () => move('photos', list, i, -1) }, '←'),
          h('button', { disabled: i === list.length - 1, 'aria-label': 'Move later', onclick: () => move('photos', list, i, 1) }, '→'),
          h('button', { disabled: String(p.id) === data.settings.hero, onclick: () => act(() => call('PUT', '/settings', { hero: String(p.id) }), 'Home page photo set') }, 'Use on home page')),
        h('details', {}, h('summary', {}, 'Description and ceremony'),
          h('form.stack', { onsubmit: (e) => { e.preventDefault(); act(() => call('PUT', '/photos/' + p.id, values(e.target)), 'Saved') } },
            field('English', 'alt_en', p.alt_en), field('Hindi', 'alt_hi', p.alt_hi, { lang: 'hi' }),
            h('label', {}, 'Ceremony', h('select', { name: 'category_id' }, data.categories.map((x) => h('option', { value: x.id, selected: x.id === cat }, x.name_en)))),
            h('button.go', {}, 'Save'))),
      ))),
      data.photos.some((p) => p.sample) && h('p', { style: 'margin-top:34px' }, h('button', { onclick: async () => { if (await ask('Delete every sample photo from all ceremonies?', 'Delete samples')) act(() => call('DELETE', '/samples'), 'Samples deleted') } }, 'Delete all sample photos')),
    ]
  },
  ceremonies: () => list('categories', 'Ceremonies', 'These are the headings your photos are grouped under.', 'ceremony', (x = {}) => [
    h('div.pair', {}, field('Name in English', 'name_en', x.name_en, { required: true }), field('Name in Hindi', 'name_hi', x.name_hi, { lang: 'hi' })),
    h('div.pair', {}, field('One line in English', 'note_en', x.note_en), field('One line in Hindi', 'note_hi', x.note_hi, { lang: 'hi' })),
  ]),
  films: () => list('films', 'Films', 'The Films page joins the website menu once you add the first film.', 'film', (x = {}) => [
    h('div.pair', {}, field('Title in English', 'title_en', x.title_en, { required: true }), field('Title in Hindi', 'title_hi', x.title_hi, { lang: 'hi' })),
    field('YouTube or Vimeo link', 'url', x.url, { type: 'url', required: true }),
  ]),
  bundles: () => list('bundles', 'Bundles', data.settings.whatsapp ? 'Each bundle gets a button that opens WhatsApp with its name already typed.' : 'Add your WhatsApp number under Details, and each bundle gets a button that opens WhatsApp. Until then the button opens the enquiry form.', 'bundle', (x = {}) => [
    h('div.pair', {}, field('Name in English', 'name_en', x.name_en, { required: true }), field('Name in Hindi', 'name_hi', x.name_hi, { lang: 'hi' }), field('Price, as you want it shown', 'price', x.price, { placeholder: 'From ₹…' })),
    h('div.pair', {}, field('What is included, one per line (English)', 'items_en', x.items_en, { rows: 5 }), field('What is included, one per line (Hindi)', 'items_hi', x.items_hi, { rows: 5, lang: 'hi' })),
  ]),
  enquiries: () => [
    h('h2', {}, 'Enquiries'), h('p.hint', {}, 'Messages from the website form. The latest are first.'),
    data.enquiries.length ? data.enquiries.map((q) => {
      const digits = q.phone.replace(/\D/g, '').replace(/^0+/, '')
      return h('div.item.enq' + (q.seen ? '' : '.fresh'), {},
        h('h3', {}, q.name), h('p', {}, h('a', { href: 'tel:' + q.phone.replace(/[^\d+]/g, '') }, q.phone), q.email ? [' · ', h('a', { href: 'mailto:' + q.email }, q.email)] : null),
        h('p', {}, [q.date && `Wedding on ${q.date}`, q.venue, q.bundle && `Bundle: ${q.bundle}`].filter(Boolean).join(' · ')),
        h('p', {}, q.message), h('p.hint', {}, `Sent ${new Date(q.created).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}, ${q.lang === 'hi' ? 'Hindi' : 'English'} page`),
        h('div.row', {}, h('a.file', { href: `https://wa.me/${digits.length === 10 ? '91' + digits : digits}`, target: '_blank', rel: 'noopener' }, 'Reply on WhatsApp'),
          h('button', { onclick: () => act(() => call('PUT', '/enquiries/' + q.id, { seen: !q.seen })) }, q.seen ? 'Mark as new' : 'Mark as read'),
          h('button', { onclick: async () => { if (await ask(`Delete the enquiry from ${q.name}?`, 'Delete enquiry')) act(() => call('DELETE', '/enquiries/' + q.id), 'Enquiry deleted') } }, 'Delete')))
    }) : h('p', {}, 'No enquiries yet.'),
  ],
  details() {
    const s = data.settings
    return [
      h('h2', {}, 'Details'), h('p.hint', {}, 'Anything you leave empty stays off the website.'),
      h('div.item.stack', { style: 'margin-top:18px' }, h('h3', {}, 'Logo'),
        s.logo ? h('div', {}, h('span.logo', {}, h('img', { src: s.logo, alt: 'Current logo' }))) : h('p.hint', {}, 'The name is shown as text until you add a logo.'),
        h('p.hint', {}, 'A PNG with a clear background in white or yellow looks best on the red header.'),
        h('div.row', {}, picker(s.logo ? 'Change logo' : 'Add logo', ([f]) => act(async () => {
          const { blob } = await shrink(await open(f), 600, 'image/png')
          const fd = new FormData(); fd.append('full', blob, 'logo.png')
          await call('POST', '/logo', fd)
        }, 'Logo saved')), s.logo && h('button', { onclick: async () => { if (await ask('Remove the logo?', 'Remove logo')) act(() => call('DELETE', '/logo'), 'Logo removed') } }, 'Remove'))),
      h('form.item.stack', { onsubmit: (e) => { e.preventDefault(); act(() => call('PUT', '/settings', values(e.target)), 'Details saved') } },
        h('h3', {}, 'Contact'),
        h('div.pair', {}, field('WhatsApp number, with country code', 'whatsapp', s.whatsapp, { type: 'tel', placeholder: '+91' }), field('Phone', 'phone', s.phone, { type: 'tel', placeholder: '+91' }),
          field('Email', 'email', s.email, { type: 'email' }), field('Instagram name or link', 'instagram', s.instagram)),
        h('h3', { style: 'margin-top:12px' }, 'About Rahul'), h('p.hint', {}, 'Leave empty to keep the text that is there now.'),
        h('div.pair', {}, field('English', 'about_en', s.about_en, { rows: 6 }), field('Hindi', 'about_hi', s.about_hi, { rows: 6, lang: 'hi' })),
        h('div', {}, h('button.go', {}, 'Save details'))),
    ]
  },
}

/** Shared screen for the simple lists: ceremonies, films and bundles. */
function list(table, title, hint, one, fields) {
  const items = data[table]
  return [
    h('h2', {}, title), h('p.hint', {}, hint),
    h('form.new.stack', { onsubmit: (e) => { e.preventDefault(); act(() => call('POST', '/' + table, values(e.target)), `New ${one} added`) } }, h('h3', {}, `Add a ${one}`), fields(), h('div', {}, h('button.go', {}, `Add ${one}`))),
    items.map((x, i) => h('form.item.stack', { onsubmit: (e) => { e.preventDefault(); act(() => call('PUT', `/${table}/${x.id}`, values(e.target)), 'Saved') } }, fields(x),
      h('div.row', {}, h('button.go', {}, 'Save'),
        h('button', { type: 'button', disabled: !i, onclick: () => move(table, items, i, -1) }, 'Move up'),
        h('button', { type: 'button', disabled: i === items.length - 1, onclick: () => move(table, items, i, 1) }, 'Move down'),
        h('button', { type: 'button', onclick: async () => { if (await ask(`Delete ${x.name_en ?? x.title_en}?`, `Delete ${one}`)) act(() => call('DELETE', `/${table}/${x.id}`), `The ${one} was deleted`) } }, 'Delete')))),
  ]
}

function todo() {
  const s = data.settings
  const left = [
    !s.whatsapp && ['Add your WhatsApp number so couples can book', 'details'], !s.logo && ['Add your logo', 'details'],
    !data.bundles.length && ['Add your bundles', 'bundles'], !data.photos.some((p) => !p.sample) && ['Upload your own photos', 'photos'],
  ].filter(Boolean)
  return left.length ? h('div.todo', {}, h('b', {}, 'Still to do'), h('ul', {}, left.map(([text, to]) => h('li', {}, h('a', { href: '#' + to, onclick: (e) => { e.preventDefault(); tab = to; draw() } }, text))))) : null
}

function draw() {
  const fresh = data.enquiries.filter((q) => !q.seen).length
  const tabs = { photos: 'Photos', ceremonies: 'Ceremonies', bundles: 'Bundles', films: 'Films', enquiries: `Enquiries${fresh ? ` (${fresh} new)` : ''}`, details: 'Details' }
  app.replaceChildren(
    h('header.bar', {}, h('div', {}, h('h1', {}, 'Rahul Negi Photography'), h('a', { href: '/', target: '_blank' }, 'View website'),
      h('button.plain', { onclick: () => act(async () => { await call('POST', '/logout'); login() }, null, false) }, 'Sign out')),
    h('div.tabs', { role: 'tablist' }, Object.entries(tabs).map(([k, v]) => h('button', { role: 'tab', 'aria-selected': String(k === tab), onclick: () => { tab = k; draw() } }, v)))),
    h('main', {}, todo(), ...views[tab]().flat().filter(Boolean)))
}

function login() {
  const msg = h('p.bad', { role: 'alert' })
  const form = h('form', { onsubmit: async (e) => {
    e.preventDefault()
    msg.textContent = ''
    try { await call('POST', '/login', values(form)); await start() } catch (err) { msg.textContent = err.message }
  } }, h('h1', {}, 'Sign in'), h('label', {}, 'Password', h('input', { type: 'password', name: 'password', required: true, autocomplete: 'current-password' })), msg, h('button.go', {}, 'Sign in'))
  app.replaceChildren(h('div.login', {}, form))
  form.querySelector('input').focus()
}
async function start() { data = await call('GET', '/all'); draw() }
start().catch((e) => { if (!app.querySelector('form')) app.replaceChildren(h('p.wait', {}, e.message)) })
