// Runs before the page paints, so it stays tiny.
{
  const root = document.documentElement
  root.classList.add('js')
  // Marks each photo as it arrives (or fails), which ends its skeleton.
  const done = (e) => {
    const t = e.target
    if (!t.closest) return
    if (t.tagName === 'IMG') t.classList.add('done')
    if (/^(IMG|IFRAME)$/.test(t.tagName)) t.closest('.pic')?.classList.add('done')
  }
  document.addEventListener('load', done, true)
  document.addEventListener('error', done, true)
  // Pictures inside an SVG do not report loading reliably, so an ordinary image checks for them.
  document.addEventListener('DOMContentLoaded', () => {
    for (const pic of document.querySelectorAll('image')) {
      const probe = new Image()
      probe.onload = probe.onerror = () => pic.closest('.pic')?.classList.add('done')
      probe.src = pic.getAttribute('href')
    }
  })
  // The opening plays once per visit, and never for people who ask for less motion.
  try {
    if (!sessionStorage.getItem('seen') && !matchMedia('(prefers-reduced-motion: reduce)').matches) root.classList.add('intro')
    sessionStorage.setItem('seen', '1')
  } catch { /* storage blocked: skip the opening */ }
}
