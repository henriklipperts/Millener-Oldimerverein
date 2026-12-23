/* ============================================================
   Millener Oldtimer Verein — Version 2: Scroll-Erlebnis
   Ohne Build, ohne Abhängigkeiten außer js/vendor/lenis.min.js
   (sanftes Scrollen, MIT-Lizenz). Alle Effekte sind aus, wenn
   "Bewegung reduzieren" im System eingestellt ist.
   ============================================================ */
(() => {
  const root = document.documentElement;
  const motion = root.classList.contains('v2-motion');
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let vw = window.innerWidth;
  let vh = window.innerHeight;

  /* ---------- Überschrift in Zeilen teilen (Hero) ---------- */
  document.querySelectorAll('.v2-split').forEach(el => {
    const parts = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = parts
      .map((p, i) => `<span class="v2-line"><span class="v2-line-inner" style="--i:${i}">${p.trim()}</span></span>`)
      .join('');
  });

  /* ---------- Wörter einzeln einblenden ---------- */
  const wordBlocks = [];
  document.querySelectorAll('[data-words]').forEach(el => {
    const words = [];
    const walk = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const span = document.createElement('span');
            span.className = 'v2-word';
            span.textContent = part;
            frag.appendChild(span);
            words.push(span);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          walk(child);
        }
      });
    };
    walk(el);
    wordBlocks.push({ el, words, last: -1 });
  });

  /* ---------- Volle Jahre seit einem Datum (JJJJ-MM-TT) ---------- */
  document.querySelectorAll('[data-years-since]').forEach(el => {
    const [y, m, d] = el.dataset.yearsSince.split('-').map(Number);
    const now = new Date();
    const beforeDay = now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d);
    el.dataset.count = el.textContent = now.getFullYear() - y - (beforeDay ? 1 : 0);
  });

  /* ---------- Zahlen hochzählen ---------- */
  const counters = document.querySelectorAll('[data-count]');
  if (motion && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        io.unobserve(el);
        const to = parseInt(el.dataset.count, 10);
        const from = parseInt(el.dataset.countFrom || '0', 10);
        const start = performance.now();
        const dur = 1600;
        const tick = now => {
          const t = clamp((now - start) / dur);
          el.textContent = Math.round(from + (to - from) * easeOut(t));
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.6 });
    counters.forEach(el => {
      el.textContent = el.dataset.countFrom || '0';
      io.observe(el);
    });
  }

  /* ---------- Unterseiten: Inhalte automatisch einfliegen lassen ---------- */
  if (motion && 'IntersectionObserver' in window && !document.body.classList.contains('v2-home')) {
    const sel = [
      'main .section .prose > *', '.vorstand-card', '.vehicle-card', '.termine-row', '.termine-month',
      '.press-item', 'main .gallery-tile', '.page-aside', '.year-section-head', '.empty-state',
      '.contact-form', '.section-head', '.about-media', '.selfkant-media', '.info-card', '.feature-card',
      'main .section figure', 'main .section .btn-row'
    ].join(',');
    const els = [...document.querySelectorAll(sel)].filter(el => !el.closest('[data-reveal]') && !el.hasAttribute('data-reveal') && !el.closest('.page-hero'));
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(el => {
      const sibs = el.parentElement ? [...el.parentElement.children] : [el];
      el.style.setProperty('--ad', `${(sibs.indexOf(el) % 4) * 0.08}s`);
      el.classList.add('v2-auto');
      if (el.matches('.gallery-tile, figure')) el.classList.add('v2-auto-img');
      io.observe(el);
    });
  }

  /* ---------- Startseite: die 4 nächsten Termine ---------- */
  const timeline = document.querySelector('[data-timeline]');
  let termine = [];
  if (timeline) {
    const list = timeline.querySelector('.v2-timeline-list');
    // Heutiges Datum in Deutschland als JJJJ-MM-TT, direkt mit data-start/-end vergleichbar
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
    termine = [...list.children]
      .sort((a, b) => a.dataset.start.localeCompare(b.dataset.start))
      .filter(li => {
        list.appendChild(li);
        li.hidden = true;
        return (li.dataset.end || li.dataset.start) >= today;
      })
      .slice(0, 4);
    termine.forEach(li => { li.hidden = false; });
    list.hidden = !termine.length;
    timeline.querySelector('.v2-termine-empty').hidden = termine.length > 0;
  }

  if (!motion) return;

  /* ---------- Sanftes Scrollen ---------- */
  let lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true, anchors: { offset: -72 } });
    const lenisRaf = time => { lenis.raf(time); requestAnimationFrame(lenisRaf); };
    requestAnimationFrame(lenisRaf);
    const nav = document.getElementById('primaryNav');
    if (nav) nav.setAttribute('data-lenis-prevent', '');
    // Menü / Bildansicht offen -> Seite nicht weiterscrollen
    new MutationObserver(() => {
      if (document.body.style.overflow === 'hidden') lenis.stop(); else lenis.start();
    }).observe(document.body, { attributes: true, attributeFilter: ['style'] });
  }

  /* ---------- Fortschrittsbalken ---------- */
  const bar = document.createElement('div');
  bar.className = 'v2-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  /* ---------- Elemente sammeln ---------- */
  const hero = document.querySelector('[data-scene="hero"]');
  const expand = document.querySelector('[data-scene="expand"]');
  const gallery = document.querySelector('[data-scene="hscroll"]');
  const track = gallery ? gallery.querySelector('[data-track]') : null;
  const tiles = track ? [...track.children] : [];
  const flyins = [...document.querySelectorAll('[data-flyin]')];
  const speeds = [...document.querySelectorAll('[data-speed]')];
  const pageHero = document.querySelector('.page-hero');

  let galleryDistance = 0;
  const isWide = () => root.classList.contains('v2-wide');

  const measure = () => {
    vw = window.innerWidth;
    vh = window.innerHeight;
    root.classList.toggle('v2-wide', vw >= 900);
    if (gallery && track) {
      if (isWide()) {
        track.style.transform = 'none';
        galleryDistance = Math.max(0, track.scrollWidth - vw);
        track.style.transform = '';
        gallery.style.height = `${galleryDistance + vh}px`;
      } else {
        gallery.style.height = '';
        track.style.transform = '';
        galleryDistance = 0;
      }
    }
  };

  /* ---------- Maus ---------- */
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, px: vw * 0.7, py: vh * 0.4, inHero: false };
  if (finePointer) {
    window.addEventListener('pointermove', e => {
      mouse.tx = (e.clientX / vw) * 2 - 1;
      mouse.ty = (e.clientY / vh) * 2 - 1;
      mouse.px = e.clientX;
      mouse.py = e.clientY;
      mouse.inHero = true;
      kick();
    }, { passive: true });
    document.addEventListener('pointerleave', () => { mouse.tx = 0; mouse.ty = 0; mouse.inHero = false; kick(); });

    // magnetische Buttons
    document.querySelectorAll('.v2-magnet').forEach(btn => {
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        btn.style.translate = `${dx * 0.22}px ${dy * 0.32}px`;
      });
      btn.addEventListener('pointerleave', () => { btn.style.translate = ''; });
    });

    // Karten neigen sich zur Maus
    document.querySelectorAll('.v2-tilt').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--tx', `${x * 9}deg`);
        card.style.setProperty('--ty', `${y * -9}deg`);
        card.classList.add('is-tilting');
      });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('is-tilting');
        card.style.removeProperty('--tx');
        card.style.removeProperty('--ty');
      });
    });
  }

  /* ---------- Staub im Gegenlicht (Hero) ---------- */
  const canvas = document.getElementById('v2Dust');
  let dust = null;
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const count = vw < 640 ? 26 : 70;
    const parts = [];
    const resize = () => {
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
    };
    const spawn = (p, anywhere) => {
      p.x = Math.random();
      p.y = anywhere ? Math.random() : 1.05;
      p.r = 0.6 + Math.random() * 2.2;
      p.vx = 0.00004 + Math.random() * 0.00012;
      p.vy = -(0.00005 + Math.random() * 0.00016);
      p.ph = Math.random() * Math.PI * 2;
      p.sp = 0.6 + Math.random() * 1.4;
      return p;
    };
    for (let i = 0; i < count; i++) parts.push(spawn({}, true));
    resize();
    window.addEventListener('resize', resize);
    let last = performance.now();
    dust = now => {
      const dt = Math.min(48, now - last);
      last = now;
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.ph += 0.0012 * dt * p.sp;
        if (p.y < -0.05 || p.x > 1.05) spawn(p, false);
        const depth = p.r / 2.8;
        const x = (p.x + Math.sin(p.ph) * 0.006) * w - mouse.x * 22 * depth * dpr;
        const y = p.y * h - mouse.y * 14 * depth * dpr;
        const a = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(p.ph * 1.7));
        ctx.beginPath();
        ctx.fillStyle = `rgba(255, 226, 168, ${a * depth})`;
        ctx.arc(x, y, p.r * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
    };
  }

  /* ---------- Hauptschleife ---------- */
  let lastY = window.scrollY;
  let skew = 0;
  let running = false;
  const kick = () => { if (!running) { running = true; requestAnimationFrame(frame); } };

  function frame(now) {
    const y = window.scrollY;
    const vel = y - lastY;
    lastY = y;
    let busy = false;

    // Maus weich nachziehen
    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;
    if (Math.abs(mouse.tx - mouse.x) > 0.001 || Math.abs(mouse.ty - mouse.y) > 0.001) busy = true;

    // Fortschritt
    const docH = document.documentElement.scrollHeight - vh;
    bar.style.setProperty('--sp', docH > 0 ? (y / docH).toFixed(4) : 0);

    // Hero
    if (hero) {
      const range = Math.max(1, hero.offsetHeight - vh);
      const hp = clamp(y / range);
      hero.style.setProperty('--hp', hp.toFixed(4));
      hero.style.setProperty('--mx', mouse.x.toFixed(4));
      hero.style.setProperty('--my', mouse.y.toFixed(4));
      hero.style.setProperty('--cx', `${mouse.px}px`);
      hero.style.setProperty('--cy', `${mouse.py}px`);
      hero.style.setProperty('--cl', mouse.inHero && hp < 0.6 ? 1 : 0);
      if (dust && hp < 0.98 && !document.hidden) { dust(now); busy = true; }
    }

    // Unterseiten-Banner
    if (pageHero) {
      const h = pageHero.offsetHeight || 1;
      pageHero.style.setProperty('--php', clamp(y / h).toFixed(4));
    }

    // Wörter
    for (const b of wordBlocks) {
      const r = b.el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      const q = clamp((vh * 0.92 - r.top) / (vh * 0.55));
      const n = b.words.length;
      const key = Math.round(q * 200);
      if (key === b.last) continue;
      b.last = key;
      b.words.forEach((w, i) => {
        w.style.setProperty('--wo', clamp((q * (n + 4) - i) / 4).toFixed(3));
      });
    }

    // Einflug
    for (const el of flyins) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const q = easeOut(clamp((vh - r.top) / (vh * 0.8)));
      el.style.setProperty('--q', q.toFixed(4));
    }

    // Parallax
    for (const el of speeds) {
      const host = el.parentElement || el;
      const r = host.getBoundingClientRect();
      if (r.bottom < -300 || r.top > vh + 300) continue;
      const off = (r.top + r.height / 2 - vh / 2) * -parseFloat(el.dataset.speed);
      el.style.translate = `0 ${off.toFixed(1)}px`;
    }

    // Termine: gemessen wird am <li>, das selbst nicht bewegt wird
    if (termine.length) {
      const tip = vh * 0.62; // bis hierher reicht die gefüllte Linie
      const r = termine[0].parentElement.getBoundingClientRect();
      termine[0].parentElement.style.setProperty('--fill', clamp((tip - r.top) / r.height).toFixed(4));
      for (const li of termine) {
        const top = li.getBoundingClientRect().top;
        const dot = li.firstElementChild;
        li.style.setProperty('--q', clamp((vh * 0.98 - top) / (vh * 0.36)).toFixed(4));
        dot.classList.toggle('is-waiting', top + dot.offsetTop + dot.offsetHeight / 2 > tip);
      }
    }

    // Bild öffnet sich (Selfkant-Tag)
    if (expand) {
      const r = expand.getBoundingClientRect();
      if (r.bottom > -50 && r.top < vh + 50) {
        const p = clamp(-r.top / Math.max(1, r.height - vh));
        const pre = clamp((vh - r.top) / vh); // Anlauf, bevor die Szene einrastet
        const e = 1 - easeInOut(clamp(p / 0.45));
        expand.style.setProperty('--e', (e * (1 - (1 - pre) * 0)).toFixed(4));
        expand.style.setProperty('--c', easeOut(clamp((p - 0.32) / 0.22)).toFixed(4));
        expand.style.setProperty('--f', easeOut(clamp((p - 0.42) / 0.3)).toFixed(4));
      }
    }

    // Galerie seitlich
    if (gallery && track && isWide() && galleryDistance > 0) {
      const r = gallery.getBoundingClientRect();
      if (r.bottom > -50 && r.top < vh + 50) {
        const p = clamp(-r.top / Math.max(1, r.height - vh));
        skew += (clamp(-vel * 0.05, -3.5, 3.5) - skew) * 0.12;
        if (Math.abs(skew) > 0.01) busy = true;
        track.style.setProperty('--tx', `${(-galleryDistance * p).toFixed(1)}px`);
        track.style.setProperty('--skew', `${skew.toFixed(3)}deg`);
        for (const t of tiles) {
          const tr = t.getBoundingClientRect();
          const ix = ((tr.left + tr.width / 2) - vw / 2) / vw * -60;
          t.style.setProperty('--ix', `${ix.toFixed(1)}px`);
        }
      }
    }

    if (busy || Math.abs(vel) > 0.1) requestAnimationFrame(frame);
    else running = false;
  }

  measure();
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', () => { measure(); kick(); });
  window.addEventListener('load', () => { measure(); kick(); });
  kick();
})();
