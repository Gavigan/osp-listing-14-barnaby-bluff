// Enhance the original cards in place. Without JavaScript the full list stays readable.
document.querySelectorAll('#reviews.client-voices .review-grid').forEach(track => {
  const cards = [...track.children];
  if (cards.length < 2 || track.classList.contains('review-track')) return;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const wide = window.matchMedia('(min-width: 761px)');
  const controls = document.createElement('div');
  controls.className = 'voice-actions';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Review controls');
  controls.innerHTML = `
    <button type="button" data-rotate>Pause reviews</button>
    <button type="button" data-review-prev aria-label="Previous review">Previous</button>
    <span aria-atomic="true"></span>
    <button type="button" data-review-next aria-label="Next review">Next</button>`;
  track.after(controls);
  const toggle = controls.querySelector('[data-rotate]');
  const count = controls.querySelector('span');
  let playing = !motion.matches;
  let visible = false;
  let hovering = false;
  let touch;
  let timer;
  let animations = [];

  function schedule() {
    clearTimeout(timer);
    toggle.textContent = playing ? 'Pause reviews' : 'Play reviews';
    count.setAttribute('aria-live', playing ? 'off' : 'polite');
    if (playing && visible && !document.hidden && !hovering && !touch) {
      timer = setTimeout(() => step(1), 8000);
    }
  }

  function pause() {
    playing = false;
    schedule();
  }

  function render(direction = 0) {
    animations.forEach(animation => animation.cancel());
    animations = [];
    const shown = wide.matches && cards.length > 2 ? 2 : 1;
    track.classList.toggle('review-pair', shown === 2);
    // Keep the tallest card in the layout and the reading order aligned with the screen.
    const ordered = [...track.children];
    ordered.forEach((card, slot) => {
      card.toggleAttribute('inert', slot >= shown);
      card.setAttribute('aria-hidden', String(slot >= shown));
    });
    count.textContent = (cards.indexOf(ordered[0]) + 1) + ' / ' + cards.length;
    if (!direction || motion.matches || !track.animate) return;

    // The outgoing card is now last (forward) or just past the visible pair (back).
    const stride = ordered[1].getBoundingClientRect().left - ordered[0].getBoundingClientRect().left;
    const leaving = direction > 0 ? ordered.length - 1 : shown;
    ordered.forEach((card, slot) => {
      if (slot >= shown && slot !== leaving) return;
      const end = slot === leaving && direction > 0 ? -ordered.length * stride : 0;
      animations.push(card.animate([
        { transform: 'translateX(' + (end + direction * stride) + 'px)', visibility: 'visible' },
        { transform: 'translateX(' + end + 'px)', visibility: 'visible' }
      ], { duration: 520, easing: 'cubic-bezier(.25,.7,.25,1)' }));
    });
  }

  function step(direction) {
    if (direction > 0) track.append(track.firstElementChild);
    else track.prepend(track.lastElementChild);
    render(direction);
    schedule();
  }

  function manual(direction) {
    pause();
    if (track.contains(document.activeElement)) toggle.focus({ preventScroll: true });
    step(direction);
  }

  track.classList.add('review-track');
  toggle.onclick = () => { playing = !playing; schedule(); };
  controls.querySelector('[data-review-prev]').onclick = () => manual(-1);
  controls.querySelector('[data-review-next]').onclick = () => manual(1);
  track.addEventListener('focusin', pause);
  controls.addEventListener('focusin', event => { if (event.target !== toggle) pause(); });
  track.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') { hovering = true; schedule(); }
  });
  track.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  track.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
    schedule();
  }, { passive: true });
  track.addEventListener('touchend', event => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.5)) manual(dx < 0 ? 1 : -1);
    else schedule();
  }, { passive: true });
  track.addEventListener('touchcancel', () => { touch = null; schedule(); });
  motion.addEventListener('change', () => { pause(); render(); });
  wide.addEventListener('change', () => {
    const focused = cards.find(card => card.contains(document.activeElement));
    if (focused && !wide.matches && focused !== track.firstElementChild) track.append(track.firstElementChild);
    render();
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  render();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.25;
      schedule();
    }, { threshold: 0.25 }).observe(track);
  } else visible = true;
  schedule();
});
