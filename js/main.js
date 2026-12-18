(() => {
  const header = document.getElementById('siteHeader');
  const navToggle = document.getElementById('navToggle');
  const primaryNav = document.getElementById('primaryNav');
  const scrollCue = document.getElementById('scrollCue');
  const heroSvg = document.getElementById('heroSvg');
  const yearEl = document.getElementById('year');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* Hero photo: show it once loaded, otherwise keep the drawn SVG */
  const heroPhoto = document.getElementById('heroPhoto');
  let hasHeroPhoto = false;
  if (heroPhoto) {
    const showPhoto = () => {
      hasHeroPhoto = true;
      heroPhoto.closest('.hero').classList.add('has-photo');
    };
    const dropPhoto = () => heroPhoto.remove();
    if (heroPhoto.complete) {
      if (heroPhoto.naturalWidth > 0) showPhoto(); else dropPhoto();
    } else {
      heroPhoto.addEventListener('load', showPhoto);
      heroPhoto.addEventListener('error', dropPhoto);
    }
  }

  /* Subpage banner photos: show once loaded, otherwise keep the gradient */
  document.querySelectorAll('.page-hero-photo').forEach(img => {
    const hero = img.closest('.page-hero');
    const show = () => hero && hero.classList.add('has-photo');
    const drop = () => img.remove();
    if (img.complete) {
      if (img.naturalWidth > 0) show(); else drop();
    } else {
      img.addEventListener('load', show);
      img.addEventListener('error', drop);
    }
  });

  /* Sticky nav: transparent over hero -> solid on scroll */
  const onScroll = () => {
    if (window.scrollY > 60) header.classList.add('is-solid');
    else header.classList.remove('is-solid');
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Mobile menu toggle */
  if (navToggle) {
    navToggle.addEventListener('click', () => {
      const open = primaryNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });

    primaryNav.querySelectorAll('a:not(.has-sub > a)').forEach(link => {
      link.addEventListener('click', () => {
        primaryNav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });

    /* Mobile accordion for dropdown items */
    primaryNav.querySelectorAll('.has-sub > a').forEach(link => {
      link.addEventListener('click', (e) => {
        if (window.innerWidth > 1180) return;
        const parent = link.parentElement;
        const alreadyOpen = parent.classList.contains('is-expanded');
        e.preventDefault();
        if (!alreadyOpen) {
          primaryNav.querySelectorAll('.has-sub').forEach(li => li.classList.remove('is-expanded'));
          parent.classList.add('is-expanded');
        } else {
          parent.classList.remove('is-expanded');
        }
      });
    });
  }

  /* Scroll cue click */
  if (scrollCue) {
    scrollCue.addEventListener('click', () => {
      const target = document.getElementById('about');
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    });
  }

  /* Hero parallax + gentle zoom on scroll */
  if (heroSvg && !reduceMotion) {
    const layers = {
      layerSun: 0.18,
      layerHills: 0.10,
      layerField: 0.22,
      layerTractor: 0.32,
      layerGrass: 0.4
    };
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      const heroH = window.innerHeight;
      if (y < heroH * 1.2) {
        Object.entries(layers).forEach(([id, speed]) => {
          const el = document.getElementById(id);
          if (el) el.style.transform = `translateY(${y * speed}px)`;
        });
        const zoom = 1.06 + Math.min(y / heroH, 1) * 0.05;
        heroSvg.style.transform = `scale(${zoom})`;
        if (hasHeroPhoto) heroPhoto.style.transform = `translateY(${y * 0.2}px) scale(${zoom})`;
      }
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });
  }

  /* Mark past Termine as vergangen */
  const today = new Date(); today.setHours(0,0,0,0);
  document.querySelectorAll('.termine-row[data-date]').forEach(row => {
    const d = new Date(row.dataset.date);
    if (d < today) row.classList.add('is-past');
  });

  /* Scroll reveal */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-visible'));
  }

  /* Contact form: math captcha + client-side validation.
     No backend is wired up yet — hook the fetch() call below up to a real
     endpoint (e.g. Formspree or a serverless function) before going live. */
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    const captchaQuestion = document.getElementById('captchaQuestion');
    const captchaInput = document.getElementById('captcha');
    const statusEl = document.getElementById('formStatus');
    let captchaAnswer;

    const newCaptcha = () => {
      const a = 1 + Math.floor(Math.random() * 9);
      const b = 1 + Math.floor(Math.random() * 9);
      captchaAnswer = a + b;
      captchaQuestion.textContent = `${a} + ${b} =`;
      captchaInput.value = '';
    };
    newCaptcha();

    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      statusEl.className = 'form-status';

      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }
      if (parseInt(captchaInput.value, 10) !== captchaAnswer) {
        statusEl.textContent = 'Der Captcha-Code stimmt nicht. Bitte versuchen Sie es erneut.';
        statusEl.classList.add('is-error');
        newCaptcha();
        return;
      }

      statusEl.textContent = 'Ihre Nachricht wurde erfolgreich versendet. Wir melden uns so bald wie möglich.';
      statusEl.classList.add('is-success');
      contactForm.reset();
      newCaptcha();
    });
  }

  /* Lightbox for [data-lightbox] gallery links */
  const lightboxLinks = document.querySelectorAll('[data-lightbox]');
  if (lightboxLinks.length) {
    const overlay = document.createElement('div');
    overlay.className = 'lightbox';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Bildansicht');
    overlay.innerHTML = `
      <button class="lightbox-close" aria-label="Schließen">&times;</button>
      <img class="lightbox-img" src="" alt="">
    `;
    document.body.appendChild(overlay);
    const lightboxImg = overlay.querySelector('.lightbox-img');
    const closeBtn = overlay.querySelector('.lightbox-close');
    let lastFocused = null;

    const openLightbox = (link) => {
      const img = link.querySelector('img');
      lightboxImg.src = link.getAttribute('href');
      lightboxImg.alt = img ? img.alt : '';
      overlay.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      lastFocused = document.activeElement;
      closeBtn.focus();
    };
    const closeLightbox = () => {
      overlay.classList.remove('is-open');
      document.body.style.overflow = '';
      lightboxImg.src = '';
      if (lastFocused) lastFocused.focus();
    };

    lightboxLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        openLightbox(link);
      });
    });
    closeBtn.addEventListener('click', closeLightbox);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('is-open')) closeLightbox();
    });
  }
})();
