/* Shared wedding interactions. EDIT: Content belongs in the HTML files. */
/* Calendar-day countdown in the wedding's Pennsylvania time zone.
   Date-only arithmetic avoids daylight-saving and visitor-time-zone errors. */
function weddingDaysRemaining(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric'
  }).formatToParts(now);
  const part = (name) => Number(parts.find((p) => p.type === name).value);
  const today = Date.UTC(part('year'), part('month') - 1, part('day'));
  return Math.round((Date.UTC(2027, 6, 24) - today) / 86400000);
}
function updateCountdown() {
  const number = document.getElementById('days-left');
  const label = document.getElementById('countdown-label');
  if (!number || !label) return;
  const days = weddingDaysRemaining();
  number.textContent = days > 0 ? String(days) : days === 0 ? 'Today' : 'Married';
  label.textContent = days > 0 ? (days === 1 ? 'day until we say I do' : 'days until we say I do') : days === 0 ? 'Our wedding day is here!' : 'July 24, 2027 • Forever begins';
}
updateCountdown();
setInterval(updateCountdown, 60000);
document.addEventListener('visibilitychange', updateCountdown);
// Keep the location links usable even when the map service is unavailable.
function initStoryMap() {
  const view = document.getElementById('story-map');
  if (!view || !window.L) return;
  const reset = document.querySelector('.map-reset');
  const stops = [...document.querySelectorAll('.story-stops a')];
  const points = stops.map(a => a.dataset.point.split(',').map(Number));
  const bounds = L.latLngBounds([[41.524, -90.578], ...points]); // Include Davenport, Iowa.
  view.hidden = reset.hidden = false;
  const map = L.map(view, { scrollWheelZoom: false, zoomSnap: 0.1, maxZoom: 18 });
  const overview = () => {
    map.closePopup();
    map.fitBounds(bounds, { padding: [40, 60], animate: false });
  };
  overview();
  reset.addEventListener('click', overview);
  map.on('resize', overview);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
  }).addTo(map);

  stops.forEach((stop, i) => {
    const caption = stop.querySelector('strong').textContent;
    const card = document.createElement('div');
    card.className = 'story-popup';
    if (stop.dataset.photo) {
      const photo = new Image();
      photo.src = stop.dataset.photo;
      photo.alt = stop.dataset.alt;
      photo.onerror = () => photo.remove();
      card.append(photo);
    }
    card.append(...Array.from(stop.children, el => el.cloneNode(true)));
    const link = document.createElement('a');
    link.href = stop.href;
    link.textContent = 'Open in Google Maps ↗';
    link.target = '_blank';
    link.rel = 'noopener';
    card.append(link);
    // Set the two neighboring Pennsylvania pins on opposite sides of their anchors.
    const below = i === 1;
    const marker = L.marker(points[i], {
      title: caption,
      icon: L.divIcon({
        className: 'story-pin' + (below ? ' below' : ''),
        html: '<span>' + (i + 1) + '</span>',
        iconSize: [44, 44], iconAnchor: [22, below ? 0 : 44],
        popupAnchor: [0, below ? 0 : -44]
      })
    }).addTo(map).bindPopup(card, { maxWidth: 210, autoPanPadding: [12, 18] });
    marker.getElement().setAttribute('aria-label', caption);
    stop.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      map.setView(points[i], 13, { animate: false });
      marker.openPopup();
      view.scrollIntoView({ block: 'center', behavior: 'instant' });
      link.focus({ preventScroll: true });
    });
  });
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initStoryMap, { once: true });
} else {
  initStoryMap();
}


const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
/* Full-size album: native touch scrolling, buttons, keyboard, Escape, focus return.
   EDIT: Photos/captions live in gallery.html. No duplicate photo list to maintain. */
function initializeGalleryViewer() {
  const dialog = document.querySelector('.photo-dialog');
  const links = [...document.querySelectorAll('[data-gallery]')];
  if (!dialog || !links.length || typeof dialog.showModal !== 'function') return;
  if (dialog.dataset.initialized) return;
  dialog.dataset.initialized = 'true';
  const track = dialog.querySelector('.viewer-track');
  const previous = dialog.querySelector('.viewer-prev');
  const next = dialog.querySelector('.viewer-next');
  const counter = dialog.querySelector('.viewer-count');
  let index = 0;
  let opener;
  let scrollFrame;
  links.forEach((link, position) => {
    const source = link.querySelector('img');
// Captions are optional. Photos work with or without a figcaption.
const caption =
  link.closest('figure')
    ?.querySelector('figcaption')
    ?.textContent.trim() || '';    const slide = document.createElement('figure');
    slide.className = 'viewer-slide';
    slide.setAttribute('aria-label', `Photo ${position + 1} of ${links.length}`);
    const photo = document.createElement('img');
    photo.src = link.href;
    photo.alt = source.alt;
    photo.loading = 'lazy';
    photo.decoding = 'async';
    const label = document.createElement('figcaption');
    label.textContent = caption;
    slide.append(photo, label);
    track.append(slide);
    // Without JavaScript these links still open their full-size image normally.
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      dialog.showModal();
      document.body.classList.add('gallery-open');
      goTo(position, false);
      dialog.querySelector('.viewer-close').focus();
    });
  });
  function updateControls() {
    counter.textContent = `${index + 1} / ${links.length}`;
    previous.disabled = index === 0;
    next.disabled = index === links.length - 1;
  }
  function goTo(position, animate = true) {
    index = Math.max(0, Math.min(links.length - 1, position));
    track.scrollTo({ left: index * track.clientWidth,
      behavior: animate && !motionPreference.matches ? 'smooth' : 'auto' });
    updateControls();
  }
  previous.addEventListener('click', () => goTo(index - 1));
  next.addEventListener('click', () => goTo(index + 1));
  dialog.querySelector('.viewer-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(() => {
      if (!track.clientWidth) return;
      index = Math.max(0, Math.min(links.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
      updateControls();
    });
  }, { passive: true });
  window.addEventListener('resize', () => { if (dialog.open) goTo(index, false); });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('gallery-open');
    opener?.focus({ preventScroll: true });
  });
}
initializeGalleryViewer();
document.addEventListener("gallery-ready", initializeGalleryViewer);


/* One gentle reveal per element. Flowers keep their shared CSS opacity.
   Content stays visible if JavaScript is disabled or reduced motion is enabled. */
(() => {
  const selectors = '.page-title-frame, [data-day-reveal], .section-heading, .story-side, .story-center-photo, .our-story-signature, .countdown-display, .calendar-button, .party-heading, .party-card, .travel-intro, .hotel-card, .travel-info-card, .memory-grid .photo-frame, .look-card, .registry > h2, .registry > p, .registry-card, .rsvp-inner, .gallery-tile';
  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0, rootMargin: '0px 0px -15px 0px' });
  function observeNewElements() {
    if (motionPreference.matches) return;
    document.querySelectorAll(selectors).forEach((element) => {
      if (element.classList.contains('fade-in-ready')) return;
      element.classList.add('fade-in-ready');
      observer.observe(element);
    });
  }
  observeNewElements();
  document.addEventListener('gallery-ready', observeNewElements);
  motionPreference.addEventListener('change', () => {
    if (!motionPreference.matches) return;
    observer.disconnect();
    document.querySelectorAll('.fade-in-ready').forEach((el) => el.classList.add('is-visible'));
  });
})();

/* Smooth FAQ opening AND closing, with native keyboard support.
   EDIT: Questions and answers are in faq.html; no JS changes needed. */
(() => {
  const items = [...document.querySelectorAll('.faq details')];
  if (!Element.prototype.animate) return; // Native details is the fallback.
  const states = new Map(items.map((item) => [item, { desired: item.open, animation: null }]));
  function setOpen(item, open) {
    const state = states.get(item);
    const from = item.getBoundingClientRect().height;
    if (state.animation) { state.animation.onfinish = null; state.animation.cancel(); }
    state.desired = open;
    if (motionPreference.matches) {
      item.style.height = '';
      item.open = open;
      state.animation = null;
      return;
    }
    item.style.height = '';
    item.open = true; // Keep the answer rendered until a closing animation ends.
    const summary = item.querySelector('summary');
    const to = open ? item.getBoundingClientRect().height : summary.getBoundingClientRect().height + 2;
    item.style.height = from + 'px';
    state.animation = item.animate({ height: [from + 'px', to + 'px'] }, {
      duration: 300, easing: 'cubic-bezier(.2,.7,.2,1)'
    });
    state.animation.onfinish = () => {
      item.open = state.desired;
      item.style.height = '';
      state.animation = null;
    };
  }
  items.forEach((item) => {
    item.querySelector('summary').addEventListener('click', (event) => {
      event.preventDefault();
      const open = !states.get(item).desired;
      if (open) items.forEach((other) => { if (other !== item && states.get(other).desired) setOpen(other, false); });
      setOpen(item, open);
    });
  });
  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches) items.forEach((item) => setOpen(item, states.get(item).desired));
  });
})();

/* Keep navigation available when scrolling up or using the keyboard. */
(() => {
  const header = document.querySelector('.site-header');
  if (!header) return;
  const menu = header.querySelector('.menu-toggle');
  const compact = matchMedia('(max-width: 1000px)');
  let expanded = false;
  function setMenu(open) {
    expanded = open;
    menu.setAttribute('aria-expanded', String(open));
    menu.textContent = open ? 'Close' : 'Menu';
    header.classList.remove('is-away');
  }
  function syncMenu() {
    menu.hidden = !compact.matches;
    setMenu(false);
  }
  syncMenu();
  compact.addEventListener('change', syncMenu);
  menu.addEventListener('click', () => setMenu(!expanded));
  header.addEventListener('focusin', () => header.classList.remove('is-away'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded) {
      setMenu(false);
      menu.focus();
    }
  });
  for (const type of ['click', 'focusin']) {
    document.addEventListener(type, event => {
      if (expanded && (!header.contains(event.target) ||
          (type === 'click' && event.target.closest('a')))) setMenu(false);
    });
  }
  let anchor = Math.max(0, scrollY);
  let pending = false;
  window.addEventListener('scroll', () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
      if (y < header.offsetHeight || expanded || header.querySelector(':focus-visible')) {
        header.classList.remove('is-away');
      } else if (Math.abs(y - anchor) < 10) {
        return;
      } else {
        header.classList.toggle('is-away', y > anchor);
      }
      anchor = y;
    });
  }, { passive: true });
})();
