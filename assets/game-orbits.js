(() => {
 const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
 const angleStep = Math.PI / 6;
 const wrap = (value, count) => ((value % count) + count) % count;
 const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

 function bendArtwork(media, image) {
  const width = media.clientWidth;
  const height = media.clientHeight;
  if (!width || !height || !image.complete || !image.naturalWidth) return;

  const canvas = media.querySelector('.orbit-artwork') || document.createElement('canvas');
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  const w = Math.round(width * dpr);
  const h = Math.round(height * dpr);
  const context = canvas.getContext('2d');
  if (!context) return;

  canvas.width = w;
  canvas.height = h;
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const sourceW = w / scale;
  const sourceH = h / scale;
  const left = (image.naturalWidth - sourceW) / 2;
  const top = (image.naturalHeight - sourceH) / 2;
  const halfArc = angleStep / 2;
  const edgeDepth = 1 - Math.cos(halfArc);
  const edgeX = Math.sin(halfArc);
  const slices = Math.ceil(w / 5);
  const project = angle => Math.round((Math.sin(angle) / edgeX + 1) * w / 2);

  // Each narrow strip follows the local depth of the cylindrical surface.
  let x = 0;
  for (let column = 0; column < slices; column++) {
   const end = project((2 * (column + 1) / slices - 1) * halfArc);
   const angle = (2 * (column + 0.5) / slices - 1) * halfArc;
   const stripHeight = h / (1 + 0.085 * (1 - Math.cos(angle)) / edgeDepth);
   if (end > x) {
    context.drawImage(image, left + column * sourceW / slices, top, sourceW / slices, sourceH,
     x, (h - stripHeight) / 2, end - x, stripHeight);
   }
   x = end;
  }

  if (!canvas.isConnected) {
   canvas.className = 'orbit-artwork';
   canvas.setAttribute('aria-hidden', 'true');
   image.after(canvas);
   media.classList.add('orbit-art');
  }
  return true;
 }

 function connectCarousel(track) {
  const cards = [...track.children];
  if (!cards.length) return;
  const buttons = [...document.querySelectorAll(`button[data-dir][aria-controls="${track.id}"]`)];
  const canOrbit = track.hasAttribute('data-orbit') && cards.length >= 3 && CSS.supports('perspective', '1px');
  const links = canOrbit ? cards.map(card => {
   const interactive = card.matches('a, button') ? [card] : [...card.querySelectorAll('a, button')];
   return interactive.map(link => [link, link.getAttribute('tabindex')]);
  }) : [];
  const artwork = canOrbit ? cards.map(card => {
   const media = card.querySelector('.catalog-art, .thumb');
   const images = media?.querySelectorAll('img');
   return images?.length === 1 ? [media, images[0]] : null;
  }) : [];
  const painted = new Set();
  const status = canOrbit ? document.createElement('span') : null;
  if (status) {
   status.className = 'orbit-status';
   status.setAttribute('role', 'status');
   track.after(status);
  }

  let position = 0;
  let target = 0;
  let current = -1;
  let frame = 0;
  let last = 0;
  let cardWidth = 0;
  let visible = !('IntersectionObserver' in window);
  let drag;
  let wheelTimer;
  let suppressClick = false;
  const orbiting = () => track.classList.contains('game-orbit');

  function updateButtons() {
   const max = track.scrollWidth - track.clientWidth;
   for (const button of buttons) {
    button.disabled = !orbiting() && (Number(button.dataset.dir) < 0
     ? track.scrollLeft <= 2 : track.scrollLeft >= max - 2);
   }
  }
  function setTabOrder(index, active) {
   for (const [link, tabindex] of links[index]) {
    if (!active) link.tabIndex = -1;
    else if (tabindex === null) link.removeAttribute('tabindex');
    else link.setAttribute('tabindex', tabindex);
   }
  }
  function announce() {
   const index = wrap(Math.round(target), cards.length);
   const name = cards[index].querySelector('h3')?.textContent.trim().replace(/[.→\s]+$/, '');
   if (name) status.textContent = `${name}, ${index + 1} of ${cards.length}`;
  }
  function draw() {
   const radius = cardWidth * 0.89 / Math.sin(angleStep);
   const center = wrap(Math.round(position), cards.length);
   if (center !== current) {
    if (cards[current]?.contains(document.activeElement)) track.focus({preventScroll: true});
    cards.forEach((card, index) => setTabOrder(index, index === center));
    current = center;
   }
   cards.forEach((card, index) => {
    const offset = wrap(index - position + cards.length / 2, cards.length) - cards.length / 2;
    const distance = Math.abs(offset);
    const angle = offset * angleStep;
    const depth = radius * (Math.cos(angle) - 1);
    card.style.visibility = distance >= 2.15 ? 'hidden' : '';
    card.style.opacity = String((1 - 0.17 * Math.min(distance, 1)) * clamp((2.15 - distance) / 0.55, 0, 1));
    card.style.zIndex = String(100 - Math.round(distance * 30));
    card.style.transform = `translate3d(${radius * Math.sin(angle)}px, 0, ${depth}px) rotateY(${angle}rad)`;
    if (visible && distance <= 1.65 && artwork[index] && !painted.has(index) && bendArtwork(...artwork[index])) {
     painted.add(index);
    }
   });
  }
  function animate(now) {
   frame = 0;
   const elapsed = last ? Math.min(40, now - last) : 16;
   last = now;
   const difference = target - position;
   if (Math.abs(difference) < 0.003) {
    position = target = wrap(target, cards.length);
    last = 0;
    draw();
    announce();
    return;
   }
   position += difference * (1 - Math.exp(-elapsed / 85));
   draw();
   frame = requestAnimationFrame(animate);
  }
  function stopAnimation() {
   cancelAnimationFrame(frame);
   frame = 0;
   last = 0;
  }
  function goTo(index) {
   target = index;
   if (!frame) frame = requestAnimationFrame(animate);
  }
  function move(dir) {
   if (orbiting()) {
    clearTimeout(wheelTimer);
    goTo(Math.round(target) + dir);
    return;
   }
   const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
   track.scrollBy({
    left: dir * (cards[0].getBoundingClientRect().width + gap),
    behavior: reducedMotion.matches ? 'auto' : 'smooth',
   });
  }
  function resize() {
   if (orbiting()) {
    const width = cards[0].offsetWidth;
    if (width !== cardWidth) painted.clear();
    cardWidth = width;
    draw();
   }
   updateButtons();
  }
  function configure() {
   const enabled = canOrbit && !reducedMotion.matches;
   if (enabled === orbiting()) return;
   track.classList.toggle('game-orbit', enabled);
   if (enabled) {
    track.scrollLeft = 0;
    current = -1;
    resize();
    return;
   }
   stopAnimation();
   clearTimeout(wheelTimer);
   if (drag && track.hasPointerCapture(drag.id)) track.releasePointerCapture(drag.id);
   drag = null;
   delete track.dataset.dragging;
   suppressClick = false;
   cards.forEach((card, index) => {
    card.style.removeProperty('visibility');
    card.style.removeProperty('opacity');
    card.style.removeProperty('z-index');
    card.style.removeProperty('transform');
    setTabOrder(index, true);
   });
   if (current >= 0) track.scrollLeft += cards[current].getBoundingClientRect().left - track.getBoundingClientRect().left;
   status.textContent = '';
   updateButtons();
  }

  for (const button of buttons) button.addEventListener('click', () => move(Number(button.dataset.dir)));
  const controls = track.previousElementSibling;
  if (controls?.classList.contains('catalog-controls')) controls.hidden = false;
  track.addEventListener('keydown', event => {
   if (event.target !== track || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
   if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
   event.preventDefault();
   move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  track.addEventListener('scroll', updateButtons, {passive: true});
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(track);
  else addEventListener('resize', resize, {passive: true});
  if (!canOrbit) {
   updateButtons();
   return;
  }

  track.addEventListener('pointerdown', event => {
   suppressClick = false;
   if (!orbiting() || !event.isPrimary || event.button !== 0) return;
   drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
  });
  track.addEventListener('pointermove', event => {
   if (!drag || drag.id !== event.pointerId) return;
   const dx = event.clientX - drag.x;
   if (!drag.active) {
    if (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(event.clientY - drag.y)) return;
    stopAnimation();
    clearTimeout(wheelTimer);
    drag.active = true;
    drag.start = position;
    drag.lastX = drag.x;
    drag.lastTime = event.timeStamp;
    track.setPointerCapture(event.pointerId);
    track.dataset.dragging = '';
    suppressClick = true;
   }
   const elapsed = event.timeStamp - drag.lastTime;
   if (elapsed > 0) drag.velocity = (event.clientX - drag.lastX) / elapsed;
   drag.lastX = event.clientX;
   drag.lastTime = event.timeStamp;
   position = target = drag.start - dx / Math.max(1, cardWidth * 0.85);
   draw();
  });
  function finishDrag(event) {
   // Touch starts with implicit capture on the card, which loses capture when the track takes it.
   if (event.type === 'lostpointercapture' && event.target !== track) return;
   if (drag?.id !== event.pointerId) return;
   const completed = drag;
   drag = null;
   if (!completed.active) return;
   delete track.dataset.dragging;
   const velocity = event.type === 'pointerup' && event.timeStamp - completed.lastTime < 80
    ? completed.velocity || 0 : 0;
   goTo(Math.round(position - clamp(velocity * 180 / Math.max(1, cardWidth), -0.8, 0.8)));
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) track.addEventListener(type, finishDrag);
  track.addEventListener('pointerleave', event => {
   if (drag?.id === event.pointerId && !drag.active) drag = null;
  });
  track.addEventListener('click', event => {
   if (!suppressClick || !event.detail) return;
   suppressClick = false;
   event.preventDefault();
   event.stopPropagation();
  }, true);
  track.addEventListener('dragstart', event => {
   if (orbiting()) event.preventDefault();
  });
  track.addEventListener('wheel', event => {
   if (!orbiting() || drag?.active || event.ctrlKey) return;
   const x = event.shiftKey && Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
   if (!x || (!event.shiftKey && Math.abs(x) <= Math.abs(event.deltaY))) return;
   event.preventDefault();
   stopAnimation();
   const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? track.clientWidth : 1;
   position = target = position + x * unit / Math.max(1, cardWidth * 0.85);
   draw();
   clearTimeout(wheelTimer);
   wheelTimer = setTimeout(() => goTo(Math.round(position)), 100);
  }, {passive: false});
  track.addEventListener('load', event => {
   const index = artwork.findIndex(item => item?.[1] === event.target);
   if (index < 0) return;
   painted.delete(index);
   if (orbiting() && visible) draw();
  }, true);
  if ('IntersectionObserver' in window) {
   new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && orbiting()) draw();
   }, {rootMargin: '220px 0px'}).observe(track);
  }
  reducedMotion.addEventListener?.('change', configure);
  configure();
  updateButtons();
 }

 for (const id of ['game-catalog', 'games-gallery', 'steps-track']) {
  const track = document.getElementById(id);
  if (track) connectCarousel(track);
 }
})();
