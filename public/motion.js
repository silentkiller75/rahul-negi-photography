// Animations. Everything here is extra: the page is complete without it.
{
  const root = document.documentElement
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const all = (s, el = document) => [...el.querySelectorAll(s)]

  // Buttons that send a form show that they are working.
  document.querySelector('form')?.addEventListener('submit', (e) => e.target.querySelector('.btn')?.classList.add('busy'))
  addEventListener('pageshow', () => all('.busy').forEach((b) => b.classList.remove('busy')))

  header()

  if (window.gsap && !calm) {
    gsap.registerPlugin(ScrollTrigger)
    opening()
    scrolling()
    if (matchMedia('(hover: hover)').matches) hovering()
    else inView()
  } else root.classList.remove('intro')
  depth()

  /** The header leaves on the way down and returns on the way up; a yellow highlight glides between its links. */
  function header() {
    const top = document.querySelector('.top'), nav = top.querySelector('nav')
    let last = scrollY
    addEventListener('scroll', () => {
      if (Math.abs(scrollY - last) < 8) return
      top.classList.toggle('away', scrollY > last && scrollY > 200)
      last = scrollY
    }, { passive: true })
    if (!matchMedia('(hover: hover)').matches) return
    const glow = document.createElement('i')
    glow.className = 'glow'
    nav.append(glow)
    const to = (a) => {
      if (glow.style.opacity !== '1') glow.style.transition = 'opacity .2s' // appear in place, then glide
      glow.style.width = a.offsetWidth + 'px'
      glow.style.transform = `translateX(${a.offsetLeft}px)`
      glow.offsetWidth
      glow.style.transition = ''
      glow.style.opacity = '1'
    }
    const off = () => { glow.style.opacity = '0' }
    all('a', nav).forEach((a) => {
      a.addEventListener('pointerenter', () => to(a))
      a.addEventListener('focus', () => a.matches(':focus-visible') && to(a))
      a.addEventListener('blur', off)
    })
    nav.addEventListener('pointerleave', off)
  }

  /** The cloth lifts once the lotus is drawn and the main photo is in, or after 2.6s at most. */
  function opening() {
    if (!root.classList.contains('intro')) return
    const cloth = document.querySelector('.intro-cloth')
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    const loaded = document.readyState === 'complete' ? null : new Promise((r) => addEventListener('load', r, { once: true }))
    const lift = () => {
      cloth.style.animation = 'none'
      gsap.to(cloth, { yPercent: -100, y: -120, duration: 0.9, ease: 'power3.inOut', onComplete: () => root.classList.remove('intro') })
    }
    Promise.all([wait(1300), Promise.race([loaded, wait(2600)])]).then(lift)
  }

  /** Loads the 3D scenes last, and not at all where they would cost too much. */
  function depth() {
    const report = checker()
    if (navigator.connection?.saveData) return report('3D is off: data saver is on in this browser or phone.')
    if (navigator.deviceMemory < 1.5) return report('3D is off: this device has very little memory.')
    if (!document.createElement('canvas').getContext('webgl2')) return report('3D is off: this browser cannot use the graphics chip. Turn on hardware acceleration in the browser settings, or try Chrome.')
    const go = () => (window.requestIdleCallback ?? setTimeout)(() => import('/scene.js').then(
      () => report(calm ? '3D is on as a still picture: this device has animations turned off in its settings.' : '3D is on and moving.'),
      (e) => report('3D could not load: ' + e.message)))
    if (document.readyState === 'complete') go()
    else addEventListener('load', go, { once: true })
  }

  /** Opening the site with ?check at the end of the address says what 3D is doing on this device. */
  function checker() {
    if (!new URLSearchParams(location.search).has('check')) return () => {}
    return (text) => {
      const p = document.createElement('p')
      p.className = 'check'
      p.textContent = text
      document.body.append(p)
    }
  }

  function scrolling() {
    // The rice paste runs down as you scroll.
    all('.drip svg').forEach((el) => gsap.fromTo(el, { clipPath: 'inset(0 0 78% 0)' }, {
      clipPath: 'inset(0 0 0% 0)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 96%', end: 'top 55%', scrub: 0.6 },
    }))
    // Only things still below the screen are held back, so nothing blinks on arrival.
    const below = (el) => el.getBoundingClientRect().top > innerHeight
    const rise = (els, trigger, vars = {}) => gsap.from(els, { y: 44, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09, scrollTrigger: { trigger, start: 'top 86%' }, ...vars })
    all('.plain > .title, .about > *, .cloth > :not(.bundles), .enquire .intro > *').filter(below).forEach((el) => rise(el, el))
    all('.flourish').filter(below).forEach((el) => {
      gsap.set(all('.ln', el), { strokeDasharray: 1, strokeDashoffset: 1 })
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 86%' } })
        .to(all('.ln', el), { strokeDashoffset: 0, duration: 1, stagger: 0.06, ease: 'power2.inOut' }, 0.3)
        .from(all('.dt', el), { autoAlpha: 0, duration: 0.2, stagger: 0.05 }, 1)
    })
    all('.bundles').filter(below).forEach((el) => rise(el.children, el))
    all('.enquire form').filter(below).forEach((el) => rise(all('label:not(.hp), .btn', el), el, { stagger: 0.05, y: 26 }))
    // Ceremony photos open like a curtain.
    all('.tile .pic, .shots .pic').filter(below).forEach((el) => gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0% round 16px)' }, { clipPath: 'inset(0% 0% 0% 0% round 16px)', clearProps: 'clipPath', duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el.parentElement, start: 'top 90%' } }))
    // The snow line is drawn at the end of the page.
    const ridge = document.querySelector('.ridge')
    if (ridge && below(ridge)) {
      gsap.set(all('.ln', ridge), { strokeDasharray: 1, strokeDashoffset: 1 })
      gsap.timeline({ scrollTrigger: { trigger: ridge, start: 'top 88%' } })
        .to(all('.ln', ridge), { strokeDashoffset: 0, duration: 1.8, stagger: 0.25, ease: 'power2.inOut' })
        .from(all('.dt', ridge), { autoAlpha: 0, duration: 0.2, stagger: 0.04 }, 1.1)
        .from(all('text', ridge), { autoAlpha: 0, y: 8, duration: 0.5, stagger: 0.15 }, 1.2)
    }
  }

  /** Loads the ceremony's other photos only when asked, then fades through them. */
  function reel(tile) {
    const pic = tile.querySelector('.pic'), more = JSON.parse(tile.dataset.more)
    let on = false, at = 0, timer, dots
    const slides = [null, ...more.map(() => undefined)] // null is the cover itself
    const load = async (i) => {
      if (slides[i] !== undefined) return true
      const img = new Image()
      img.src = more[i - 1]
      img.alt = ''
      try { await img.decode() } catch { return false }
      if (slides[i] !== undefined) return true
      img.className = 'next done'
      gsap.set(img, { autoAlpha: 0 })
      pic.append(img)
      slides[i] = img
      return true
    }
    const show = (i) => {
      slides.forEach((s, k) => s && gsap.to(s, { autoAlpha: k === i ? 1 : 0, duration: 0.6, overwrite: true }))
      dots.forEach((d, k) => d.classList.toggle('on', k === i))
      at = i
    }
    const step = async () => {
      const i = (at + 1) % slides.length
      const ok = await load(i)
      if (!on) return
      if (ok) show(i)
      timer = setTimeout(step, 1300)
    }
    return {
      start() {
        if (on) return
        on = true
        if (!dots) {
          const row = document.createElement('span')
          row.className = 'dots'
          dots = slides.map(() => row.appendChild(document.createElement('i')))
          pic.append(row)
          dots[0].classList.add('on')
        }
        clearTimeout(timer)
        timer = setTimeout(step, 350)
      },
      stop() {
        if (!on) return
        on = false
        clearTimeout(timer)
        show(0)
      },
    }
  }

  function hovering() {
    all('.tile[data-more]').forEach((tile) => {
      const r = reel(tile)
      tile.addEventListener('pointerenter', r.start)
      tile.addEventListener('pointerleave', r.stop)
      tile.addEventListener('focus', r.start)
      tile.addEventListener('blur', r.stop)
    })
    all('.tile, .shots a').forEach((a) => {
      const pic = a.querySelector('.pic')
      if (!pic) return
      let rim
      const enter = () => { if (!rim) rim = drawRim(pic); rim.play() }
      const leave = () => rim?.reverse()
      a.addEventListener('pointerenter', enter)
      a.addEventListener('pointerleave', leave)
      a.addEventListener('focus', enter)
      a.addEventListener('blur', leave)
    })
  }

  /** A fingertip line drawn just inside the photo, with a dot at each corner. */
  function drawRim(pic) {
    const w = pic.clientWidth, h = pic.clientHeight, m = 16, k = 12, ns = 'http://www.w3.org/2000/svg'
    const j = () => (Math.random() - 0.5) * 4
    const side = (x1, y1, x2, y2) => `Q${(x1 + x2) / 2 + j()} ${(y1 + y2) / 2 + j()} ${x2} ${y2}`
    const svg = document.createElementNS(ns, 'svg')
    svg.setAttribute('class', 'rim')
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
    svg.setAttribute('preserveAspectRatio', 'none')
    const c = [[m, m], [w - m, m], [w - m, h - m], [m, h - m]]
    const line = document.createElementNS(ns, 'path')
    for (const [name, v] of Object.entries({ pathLength: 1, fill: 'none', stroke: '#fffdf9', 'stroke-width': 3, 'stroke-linecap': 'round', d: `M${m + k} ${m}${side(m + k, m, w - m - k, m)}Q${w - m} ${m} ${w - m} ${m + k}${side(w - m, m + k, w - m, h - m - k)}Q${w - m} ${h - m} ${w - m - k} ${h - m}${side(w - m - k, h - m, m + k, h - m)}Q${m} ${h - m} ${m} ${h - m - k}${side(m, h - m - k, m, m + k)}Q${m} ${m} ${m + k} ${m}` })) line.setAttribute(name, v)
    const dots = c.map(([x, y], i) => {
      const d = document.createElementNS(ns, 'circle')
      d.setAttribute('cx', x + (i === 0 || i === 3 ? 16 : -16)); d.setAttribute('cy', y + (i < 2 ? 16 : -16)); d.setAttribute('r', 4); d.setAttribute('fill', '#fffdf9')
      return d
    })
    svg.append(line, ...dots)
    pic.append(svg)
    return gsap.timeline({ paused: true })
      .fromTo(line, { strokeDasharray: 1, strokeDashoffset: 1, autoAlpha: 0 }, { strokeDashoffset: 0, autoAlpha: 1, duration: 0.7, ease: 'power2.inOut' })
      .from(dots, { scale: 0, transformOrigin: '50% 50%', duration: 0.25, stagger: 0.05, ease: 'back.out(3)' }, 0.4)
  }

  /** Phones have no hover, so the ceremony in the middle of the screen plays instead. */
  function inView() {
    if (navigator.connection?.saveData) return
    all('.tile[data-more]').forEach((tile) => {
      const r = reel(tile)
      ScrollTrigger.create({ trigger: tile, start: 'top 35%', end: 'bottom 45%', onToggle: (s) => (s.isActive ? r.start() : r.stop()) })
    })
  }
}
