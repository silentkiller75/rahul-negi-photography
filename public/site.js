// Opens portfolio photos in a full-screen viewer. Without this script the links still open the photo.
const shots = document.querySelector('.shots')
if (shots) {
  const links = [...shots.querySelectorAll('a')]
  const view = document.createElement('dialog')
  view.className = 'view'
  const reel = document.createElement('div')
  reel.className = 'reel'
  reel.tabIndex = 0
  const icon = { x: 'M6 6l12 12M18 6L6 18', p: 'M15 5l-7 7 7 7', n: 'M9 5l7 7-7 7' }
  const button = (cls, label, fn) => {
    const b = document.createElement('button')
    b.className = cls
    b.ariaLabel = label
    b.innerHTML = `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${icon[cls]}"/></svg>`
    b.onclick = fn
    return b
  }
  const here = () => Math.round(reel.scrollLeft / reel.clientWidth)
  const go = (i, behavior = 'smooth') => reel.scrollTo({ left: Math.max(0, Math.min(links.length - 1, i)) * reel.clientWidth, behavior })
  view.append(reel, button('p', shots.dataset.prev, () => go(here() - 1)), button('n', shots.dataset.next, () => go(here() + 1)), button('x', shots.dataset.close, () => view.close()))
  view.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (step) { e.preventDefault(); go(here() + step) }
  })
  let last = 0
  view.addEventListener('close', () => { document.documentElement.style.overflow = ''; links[last].focus() })
  reel.addEventListener('scroll', () => { last = here() }, { passive: true })
  document.body.append(view)
  links.forEach((a, i) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    if (!reel.childElementCount) {
      reel.append(...links.map((l) => {
        const img = new Image()
        img.loading = 'lazy'
        img.alt = l.querySelector('img').alt
        img.src = l.href
        return img
      }))
    }
    last = i
    document.documentElement.style.overflow = 'hidden'
    view.showModal()
    go(i, 'instant')
  }))
}
