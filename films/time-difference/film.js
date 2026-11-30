(() => {
  'use strict';

  const projection = document.getElementById('projection');
  const world = projection.querySelector('.stage-world');
  const trailer = document.getElementById('trailer');
  const screenSurface = projection.querySelector('.screen-surface');
  const trailerError = document.querySelector('.film-error');
  const featureDialog = document.getElementById('feature-dialog');
  const feature = document.getElementById('feature-player');
  const featureError = document.getElementById('feature-error');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = true;
  let manualPlayback = false;
  let wantsTrailer = !reducedMotion.matches;
  let tapTimer = 0;
  let lastPoint;
  let stream = null;

  function alignStage() {
    world.style.setProperty('--scene-scale', String(world.getBoundingClientRect().width / 1894));
    world.classList.add('is-aligned');
  }
  alignStage();
  if ('ResizeObserver' in window) new ResizeObserver(alignStage).observe(world);
  else window.addEventListener('resize', alignStage);

  function syncTrailer() {
    if (!wantsTrailer || document.hidden || !inView || featureDialog.open) {
      trailer.pause();
      return;
    }
    if (trailer.error) trailer.load();
    trailer.play().catch(error => {
      if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') trailerError.hidden = false;
    });
  }
  function showPlaybackState() {
    const label = trailer.paused ? '播放混剪' : '暂停混剪';
    screenSurface.setAttribute('aria-label', label);
    screenSurface.title = label + ' · 双击观看正片';
  }
  function toggleTrailer() {
    if (featureDialog.open) return;
    manualPlayback = true;
    wantsTrailer = trailer.paused;
    if (wantsTrailer) {
      trailer.muted = false;
      trailer.loop = false;
      if (trailer.ended) trailer.currentTime = 0;
    }
    syncTrailer();
  }

  function releaseFeature() {
    feature.pause();
    if (stream) {
      stream.destroy();
      stream = null;
    }
    feature.removeAttribute('src');
    feature.load();
  }
  function startFeature() {
    releaseFeature();
    featureError.hidden = true;
    const playlist = feature.dataset.playlist;
    if (feature.canPlayType('application/vnd.apple.mpegurl')) {
      feature.src = playlist;
    } else if (window.Hls && Hls.isSupported()) {
      stream = new Hls();
      stream.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal && featureDialog.open) featureError.hidden = false;
      });
      stream.loadSource(playlist);
      stream.attachMedia(feature);
    } else {
      featureError.hidden = false;
      return;
    }
    feature.play().catch(error => {
      if (featureDialog.open && error.name !== 'NotAllowedError' && error.name !== 'AbortError') featureError.hidden = false;
    });
  }
  function clearTap() {
    window.clearTimeout(tapTimer);
    tapTimer = 0;
  }
  function openFeature() {
    clearTap();
    if (featureDialog.open) return;
    trailer.pause();
    featureDialog.showModal();
    startFeature();
  }

  trailer.controls = false;
  trailer.muted = true;
  screenSurface.hidden = false;
  screenSurface.addEventListener('click', event => {
    if (event.detail === 0) {
      clearTap();
      toggleTrailer();
      return;
    }
    // Touch browsers may deliver both taps with detail=1.
    const nearFirstTap = tapTimer && Math.hypot(event.clientX - lastPoint.x, event.clientY - lastPoint.y) < 32;
    if (event.detail === 2 || nearFirstTap) {
      openFeature();
      return;
    }
    clearTap();
    lastPoint = {x:event.clientX, y:event.clientY};
    tapTimer = window.setTimeout(() => { tapTimer = 0; toggleTrailer(); }, 340);
  });
  screenSurface.addEventListener('dblclick', event => {
    event.preventDefault();
    openFeature();
  });
  screenSurface.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.shiftKey) {
      event.preventDefault();
      openFeature();
    }
  });
  document.getElementById('close-feature').addEventListener('click', () => featureDialog.close());
  document.getElementById('retry-feature').addEventListener('click', startFeature);
  featureDialog.addEventListener('click', event => {
    if (event.target === featureDialog) featureDialog.close();
  });
  featureDialog.addEventListener('close', () => {
    if (featureDialog.open) return;
    releaseFeature();
    syncTrailer();
  });
  feature.addEventListener('playing', () => { featureError.hidden = true; });
  feature.addEventListener('error', () => { if (featureDialog.open && feature.currentSrc) featureError.hidden = false; });
  trailer.addEventListener('play', showPlaybackState);
  trailer.addEventListener('pause', showPlaybackState);
  trailer.addEventListener('ended', () => { wantsTrailer = false; showPlaybackState(); });
  trailer.addEventListener('playing', () => { trailerError.hidden = true; });
  trailer.addEventListener('error', () => { trailerError.hidden = false; });
  reducedMotion.addEventListener('change', () => {
    if (!manualPlayback) wantsTrailer = !reducedMotion.matches;
    syncTrailer();
  });
  document.addEventListener('visibilitychange', syncTrailer);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncTrailer();
    }).observe(projection);
  }
  showPlaybackState();
  syncTrailer();

  const comparison = document.querySelector('.compare-frame');
  const slider = document.getElementById('comparison-slider');
  const dividerContour = document.getElementById('divider-contour');

  function sizeDivider() {
    const height = comparison.clientHeight;
    if (!height) return;
    const center = height / 2;
    const shoulder = Math.min(62, center);
    const tip = Math.min(24, shoulder * .75);
    // A single closed contour gives the divider and handle one shared glass surface.
    dividerContour.setAttribute('d', [
      'M22.8 0', 'V' + (center - shoulder),
      'C22.8 ' + (center - shoulder * .57) + ' 22 ' + (center - tip * 1.3) + ' 11 ' + (center - tip * .82),
      'C4 ' + (center - tip * .5) + ' 0 ' + (center - tip * .32) + ' 0 ' + center,
      'C0 ' + (center + tip * .32) + ' 4 ' + (center + tip * .5) + ' 11 ' + (center + tip * .82),
      'C22 ' + (center + tip * 1.3) + ' 22.8 ' + (center + shoulder * .57) + ' 22.8 ' + (center + shoulder),
      'V' + height, 'H25.2', 'V' + (center + shoulder),
      'C25.2 ' + (center + shoulder * .57) + ' 26 ' + (center + tip * 1.3) + ' 37 ' + (center + tip * .82),
      'C44 ' + (center + tip * .5) + ' 48 ' + (center + tip * .32) + ' 48 ' + center,
      'C48 ' + (center - tip * .32) + ' 44 ' + (center - tip * .5) + ' 37 ' + (center - tip * .82),
      'C26 ' + (center - tip * 1.3) + ' 25.2 ' + (center - shoulder * .57) + ' 25.2 ' + (center - shoulder),
      'V0Z',
    ].join(' '));
  }
  sizeDivider();
  if ('ResizeObserver' in window) new ResizeObserver(sizeDivider).observe(comparison);
  else window.addEventListener('resize', sizeDivider);

  slider.addEventListener('input', () => {
    comparison.style.setProperty('--split',slider.value + '%');
    slider.setAttribute('aria-valuetext','原景占 ' + slider.value + '%');
  });

  const stillDialog = document.getElementById('still-dialog');
  const entries = [...document.querySelectorAll('.scene')];
  const stillImage = document.getElementById('still-image');
  let selected = 0;
  function displayStill(index) {
    selected = (index + entries.length) % entries.length;
    const entry = entries[selected];
    const source = entry.querySelector('img');
    stillImage.src = source.src;
    stillImage.alt = source.alt;
    document.getElementById('still-title').textContent = entry.querySelector('h3').textContent;
    document.getElementById('still-description').textContent = entry.querySelector('p').textContent;
  }
  entries.forEach((entry,index) => {
    entry.querySelector('button').addEventListener('click', () => {
      displayStill(index);
      stillDialog.showModal();
      document.getElementById('close-still').focus();
    });
  });
  stillDialog.addEventListener('click', event => {
    const button = event.target.closest('[data-still]');
    if (button) displayStill(selected + Number(button.dataset.still));
    else if (event.target === stillDialog || event.target.id === 'close-still') stillDialog.close();
  });
  stillDialog.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    displayStill(selected + (event.key === 'ArrowLeft' ? -1 : 1));
  });

})();
