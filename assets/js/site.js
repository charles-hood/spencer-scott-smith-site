/* Shared behaviour. No dependencies. */
(function () {
  'use strict';

  /* ---- nav: solid after the hero, mobile toggle ---- */
  const nav = document.getElementById('nav');
  const sentinel = document.getElementById('nav-sentinel');
  if (nav && sentinel && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => nav.classList.toggle('solid', !e.isIntersecting), { rootMargin: '-60px 0px 0px 0px' }).observe(sentinel);
  } else if (nav) {
    nav.classList.add('solid');
  }
  const menuBtn = document.querySelector('.menu-btn');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.textContent = open ? 'Close' : 'Menu';
    });
  }

  const root = document.documentElement;

  /* ---- splash: the single, once per session ---- */
  const splash = document.getElementById('splash');
  if (splash) {
    const close = () => {
      root.classList.remove('splash-on'); root.classList.add('no-splash');
      try { sessionStorage.setItem('sss-splash', '1'); } catch (e) {}
      const first = document.querySelector('.hero .ctas a'); if (first) first.focus({ preventScroll: true });
    };
    splash.querySelector('[data-enter]').addEventListener('click', close);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('splash-on')) close(); });
    if (root.classList.contains('splash-on')) { const b = splash.querySelector('[data-enter]'); if (b) b.focus({ preventScroll: true }); }
  }

  /* ---- hero video: only when motion is allowed ---- */
  const hv = document.querySelector('.hero video');
  if (hv) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { hv.remove(); }
    else { hv.play().catch(() => {}); }
  }

  /* ---- click-to-load video embeds ---- */
  document.querySelectorAll('.vid[data-yt]').forEach(box => {
    const btn = box.querySelector('.play');
    if (!btn) return;
    const title = btn.querySelector('.t') ? btn.querySelector('.t').textContent : 'Video';
    const load = muted => {
      const f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + box.dataset.yt + '?autoplay=1&rel=0&playsinline=1' + (muted ? '&mute=1' : '');
      f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
      f.allowFullscreen = true;
      f.title = title;
      box.innerHTML = '';
      box.appendChild(f);
    };
    btn.addEventListener('click', () => load(false));
    /* data-yt-sound="<box id>": a button that restarts the video with sound */
    if (box.id) document.querySelectorAll('[data-yt-sound="' + box.id + '"]').forEach(b => b.addEventListener('click', () => load(false)));
    /* data-autoplay: start on page load, muted (browsers block autoplay with sound), unless reduced motion is on */
    if ('autoplay' in box.dataset && !matchMedia('(prefers-reduced-motion: reduce)').matches) load(true);
  });

  /* ---- click-to-play self-hosted clips ---- */
  document.querySelectorAll('.vid[data-src]').forEach(box => {
    const btn = box.querySelector('.play');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const v = document.createElement('video');
      v.src = box.dataset.src; v.controls = true; v.autoplay = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('aria-label', btn.querySelector('.t') ? btn.querySelector('.t').textContent : 'Video');
      box.innerHTML = ''; box.appendChild(v); v.play().catch(() => {});
    });
  });

  /* ---- gallery lightbox ---- */
  const lb = document.getElementById('lightbox');
  if (lb && typeof lb.showModal === 'function') {
    const items = [...document.querySelectorAll('[data-gallery] a')];
    const img = lb.querySelector('img'), cap = lb.querySelector('.cap');
    let i = 0;
    const show = n => {
      i = (n + items.length) % items.length;
      const a = items[i];
      img.src = a.getAttribute('href'); img.alt = a.querySelector('img').alt; cap.textContent = a.dataset.cap || '';
    };
    items.forEach((a, n) => a.addEventListener('click', e => { e.preventDefault(); show(n); lb.showModal(); }));
    lb.querySelector('[data-close]').addEventListener('click', () => lb.close());
    lb.querySelector('[data-prev]').addEventListener('click', () => show(i - 1));
    lb.querySelector('[data-next]').addEventListener('click', () => show(i + 1));
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
  }

  /* ---- shows ----
     Dates come from the two Bandsintown artist pages (live, on every page view) merged with
     data/shows.json, which holds the older shows Bandsintown does not have. */
  const BIT_APP = 'js_spencerscottsmith.com';   // what the official widget sends from this domain; other names get an empty list
  const BIT_ARTISTS = [{ id: '15674357', who: 'band' }, { id: '15673501', who: 'solo' }];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function fromBandsintown(e, who) {
    const [date, clock = ''] = e.datetime.split('T');
    const [h, m] = clock.split(':').map(Number);
    const v = e.venue || {};
    const offer = (e.offers || []).some(o => o.type !== 'Free' && o.status === 'available');
    let note = (e.title || e.description || '').replace(/\s+/g, ' ').trim();
    if (note.length > 170) note = note.slice(0, 170).replace(/\s+\S*$/, '') + '...';
    return {
      date, who, note,
      time: clock && e.datetime_display_rule !== 'date' ? `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` : '',
      venue: v.name || 'Venue to be announced',
      city: [v.city, v.region || v.country].filter(Boolean).join(', '),
      url: /^https:\/\//.test(e.url || '') ? e.url : '',
      cta: e.sold_out ? 'Sold out' : offer ? 'Tickets' : e.free ? 'Free entry' : 'Details'
    };
  }

  async function bandsintown(a) {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 6000);
    try {
      const r = await fetch(`https://rest.bandsintown.com/artists/id_${a.id}/events?app_id=${BIT_APP}&date=all`, { signal: stop.signal });
      if (!r.ok) throw new Error(String(r.status));
      return (await r.json()).map(e => fromBandsintown(e, a.who));
    } finally { clearTimeout(timer); }
  }

  /* One line per show: a date on both artist pages counts once, as the band's, and Bandsintown
     replaces the hand-kept entry for the same day and act. */
  function mergeShows(local, live) {
    const solo = s => s.who !== 'band';
    const shows = live.filter(s => !(solo(s) && live.some(b => !solo(b) && b.date === s.date && b.venue === s.venue)));
    return shows.concat(local.filter(s => !shows.some(b => b.date === s.date && solo(b) === solo(s))))
      .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  }

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function parseDate(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  function fmtLong(d) { return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }); }

  function showRow(s, past) {
    const d = parseDate(s.date);
    const who = s.who === 'band' ? 'The Cherokee Roses' : (s.who === 'duo' ? 'Duo' : 'Solo');
    const cta = past
      ? '<span></span>'
      : (s.url ? `<a class="btn btn-ghost cta" href="${esc(s.url)}" target="_blank" rel="noopener">${s.cta || 'Tickets'}</a>`
               : '<span class="btn btn-ghost cta past">Free entry</span>');
    return `<article class="show${past ? ' past' : ''}">
      <div class="date num" aria-label="${fmtLong(d)}"><div class="d">${d.getDate()}</div><div class="m">${MONTHS[d.getMonth()]}</div><div class="y">${d.getFullYear()}</div></div>
      <div>
        <div class="venue">${esc(s.venue)}<span class="who ${s.who}">${who}</span></div>
        <div class="where">${esc(s.city)}${s.time ? ' · ' + esc(s.time) : ''}</div>
        ${s.note ? `<div class="note">${esc(s.note)}</div>` : ''}
      </div>
      ${cta}
    </article>`;
  }

  function eventLd(s) {
    const d = parseDate(s.date);
    return {
      '@type': 'MusicEvent',
      name: (s.who === 'band' ? 'Spencer Scott Smith & The Cherokee Roses' : 'Spencer Scott Smith') + ' at ' + s.venue,
      startDate: s.date,
      location: { '@type': 'Place', name: s.venue, address: s.city },
      performer: { '@type': 'MusicGroup', name: 'Spencer Scott Smith & The Cherokee Roses' },
      eventStatus: 'https://schema.org/EventScheduled',
      ...(s.url ? { offers: { '@type': 'Offer', url: s.url } } : {}),
      ...(d < new Date() ? {} : {})
    };
  }

  async function loadShows() {
    const targets = document.querySelectorAll('[data-shows]');
    if (!targets.length) return;
    targets.forEach(t => { if (t.dataset.shows === 'upcoming') t.innerHTML = '<p class="muted">Loading dates...</p>'; });
    const [file, ...feeds] = await Promise.allSettled([
      fetch('/data/shows.json', { cache: 'no-cache' }).then(r => r.json()).then(d => d.shows),
      ...BIT_ARTISTS.map(bandsintown)
    ]);
    const feedDown = feeds.some(f => f.status === 'rejected');
    const all = mergeShows(file.value || [], feeds.flatMap(f => f.value || []));
    const today = new Date(); today.setHours(0, 0, 0, 0);

    targets.forEach(t => {
      const mode = t.dataset.shows;            // upcoming | recent
      const limit = Number(t.dataset.limit || 0);
      let filter = t.dataset.filter || 'all';   // all | band | solo
      const render = () => {
        const pick = all.filter(s => filter === 'all' ? true : (filter === 'band' ? s.who === 'band' : s.who !== 'band'));
        let rows = mode === 'upcoming'
          ? pick.filter(s => parseDate(s.date) >= today)
          : pick.filter(s => parseDate(s.date) < today).reverse();
        if (limit) rows = rows.slice(0, limit);
        if (!rows.length) {
          t.innerHTML = mode === 'upcoming'
            ? (feedDown
              ? '<div class="empty"><strong>The dates did not load.</strong> Reload the page, or see them on Bandsintown with the link below.</div>'
              : '<div class="empty"><strong>Nothing on the calendar right now.</strong> Track us on Bandsintown below and you will hear first when a date is added.</div>')
            : '<div class="empty"><strong>No past shows listed.</strong></div>';
          return;
        }
        t.innerHTML = rows.map(s => showRow(s, mode !== 'upcoming')).join('');
      };
      render();
      const fl = t.closest('section') && t.closest('section').querySelector('.filters');
      if (fl) fl.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        fl.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', 'false'));
        b.setAttribute('aria-pressed', 'true');
        filter = b.dataset.filter; render();
      }));
    });

    /* MusicEvent JSON-LD for upcoming dates */
    const up = all.filter(s => parseDate(s.date) >= today);
    if (up.length) {
      const ld = document.createElement('script');
      ld.type = 'application/ld+json';
      ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': up.map(eventLd) });
      document.head.appendChild(ld);
    }
  }

  /* ---- catalog ---- */
  async function loadMusic() {
    const strip = document.querySelector('[data-catalog]');
    if (!strip) return;
    let data;
    try { data = await (await fetch('/data/music.json', { cache: 'no-cache' })).json(); }
    catch (e) { strip.innerHTML = '<div class="empty"><strong>Catalog did not load.</strong> Everything is on Spotify under Spencer Scott Smith.</div>'; return; }
    strip.innerHTML = data.releases.map(r => {
      const links = r.next
        ? `<a href="${r.listen || r.page}" target="_blank" rel="noopener">Listen</a><a href="${r.page}">About</a>`
        : [r.spotify && `<a href="${r.spotify}" target="_blank" rel="noopener">Spotify</a>`,
           r.apple && `<a href="${r.apple}" target="_blank" rel="noopener">Apple</a>`,
           r.youtube && `<a href="${r.youtube}" target="_blank" rel="noopener">YouTube</a>`].filter(Boolean).join('');
      return `<article class="rel${r.next ? ' next' : ''}">
        <div class="yr num">${r.year}</div>
        <div class="ti">${r.title}</div>
        <div class="by">${r.credit}</div>
        <div class="links">${links}</div>
      </article>`;
    }).join('');
  }

  /* ---- forms: Formspree with inline validation ---- */
  document.querySelectorAll('form[data-formspree]').forEach(form => {
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const err = form.querySelector('.err'); const ok = form.parentElement.querySelector('.form-ok');
      err.style.display = 'none';
      const email = form.querySelector('input[type=email]');
      if (!email.checkValidity()) { err.textContent = 'Enter a valid email address, like name@example.com.'; err.style.display = 'block'; email.focus(); return; }
      if (form.action.includes('YOUR_FORM_ID')) {
        /* No form service yet: hand the message to the visitor's mail app, addressed to booking@. */
        const f = new FormData(form);
        const kind = f.get('kind') || 'Message from the website';
        const body = ['Name: ' + (f.get('name') || ''), 'Email: ' + (f.get('email') || ''), 'Date and venue: ' + (f.get('when') || ''), '', f.get('message') || ''].join('\n');
        location.href = 'mailto:booking@spencerscottsmith.com?subject=' + encodeURIComponent(kind + ' (via spencerscottsmith.com)') + '&body=' + encodeURIComponent(body);
        form.style.display = 'none'; ok.style.display = 'block';
        return;
      }
      const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
      try {
        const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!r.ok) throw new Error(String(r.status));
        form.style.display = 'none'; ok.style.display = 'block';
      } catch (e) {
        err.textContent = 'Could not send (' + e.message + '). Try again, or email us directly.'; err.style.display = 'block';
      } finally { btn.disabled = false; }
    });
  });

  loadShows();
  loadMusic();
})();
