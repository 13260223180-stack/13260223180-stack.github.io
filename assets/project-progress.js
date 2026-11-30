(() => {
  const film = '/films/time-difference/index.html'
  const perfume = '/projects/fairy-tale-by-me/'
  let active
  let timer

  function reset() {
    clearTimeout(timer)
    active?.remove()
    active = null
  }

  function start() {
    reset()
    const bar = document.createElement('div')
    bar.className = 'project-load-progress'
    bar.setAttribute('role', 'progressbar')
    bar.setAttribute('aria-label', '正在加载项目')
    document.body.append(bar)
    active = bar
    bar.getBoundingClientRect()
    bar.dataset.phase = 'loading'
    timer = setTimeout(reset, 20000)
    return bar
  }

  function trackCover(selector) {
    const bar = start()
    const images = Array.from(document.querySelectorAll(selector))
    const paint = new Promise(resolve => setTimeout(resolve, 160))
    Promise.allSettled([paint, ...images.map(image => image.decode())]).then(() => {
      if (active !== bar) return
      bar.dataset.phase = 'done'
      clearTimeout(timer)
      timer = setTimeout(reset, 320)
    })
  }

  window.addEventListener('project-cover-mounted', () => {
    trackCover('.perfume-hero-image, .drama-keyart-mural, .twins-assembly img, .mogu-poster-image.is-active')
  })
  window.addEventListener('project-film-leaving', start)
  window.addEventListener('project-progress-reset', reset)
  window.addEventListener('pagehide', reset)
  if ((location.pathname === film || location.pathname === perfume) && document.referrer) {
    const from = new URL(document.referrer)
    if (from.origin === location.origin && ['/', '/observation/index.html'].includes(from.pathname)) {
      trackCover(location.pathname === perfume ? '#perfume-entry-cover' : '.stage-base, .stage-overlay, .stage-foreground')
    }
  }
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]')
    if (location.pathname === '/' && link?.origin === location.origin && (link.pathname === film || link.pathname === perfume) &&
        !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey &&
        event.button === 0 && !link.target) start()
  })
})()
