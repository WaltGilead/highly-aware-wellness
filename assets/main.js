/* Highly Aware Wellness Centre — interactions */
(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ---------- Footer year ---------- */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Header state, progress bar, floating actions ---------- */
  const header = $('#site-header');
  const progress = $('#scroll-progress');
  const fabWhatsApp = $('#fab-whatsapp');
  const toTop = $('#to-top');
  let scrollQueued = false;

  const updateScroll = () => {
    scrollQueued = false;
    const y = window.scrollY || window.pageYOffset || 0;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (progress) progress.style.transform = `scaleX(${Math.min(1, Math.max(0, y / max))})`;
    if (header) header.classList.toggle('is-stuck', y > 12);
    if (fabWhatsApp) fabWhatsApp.classList.toggle('is-visible', y > 380);
    if (toTop) toTop.classList.toggle('is-visible', y > 760);
    updateSpy();
  };
  const queueScroll = () => {
    if (!scrollQueued) {
      scrollQueued = true;
      requestAnimationFrame(updateScroll);
    }
  };
  window.addEventListener('scroll', queueScroll, { passive: true });
  window.addEventListener('resize', queueScroll);
  window.addEventListener('load', queueScroll);

  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Mobile drawer ---------- */
  const drawer = $('#drawer');
  const menuOpen = $('#menu-open');
  const menuClose = $('#menu-close');
  let lastFocus = null;

  const setDrawer = (open, restoreFocus = true) => {
    if (!drawer || !menuOpen) return;
    drawer.classList.toggle('is-open', open);
    menuOpen.setAttribute('aria-expanded', String(open));
    if (open) {
      lastFocus = menuOpen;
      drawer.removeAttribute('inert');
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => { if (menuClose) menuClose.focus(); });
    } else {
      drawer.setAttribute('inert', '');
      document.body.style.overflow = '';
      if (restoreFocus && lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    }
  };

  if (menuOpen && drawer) {
    menuOpen.addEventListener('click', () => setDrawer(true));
    if (menuClose) menuClose.addEventListener('click', () => setDrawer(false));
    drawer.addEventListener('click', (e) => {
      if (e.target instanceof Element && e.target.closest('a')) setDrawer(false, false);
    });
    document.addEventListener('keydown', (e) => {
      if (!drawer.classList.contains('is-open')) return;
      if (e.key === 'Escape') {
        setDrawer(false);
        return;
      }
      if (e.key === 'Tab') {
        const items = $$('a[href], button:not([disabled])', drawer).filter((el) => el.offsetParent !== null);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
    const desktop = window.matchMedia('(min-width: 981px)');
    const onDesktop = (e) => {
      if (e.matches && drawer.classList.contains('is-open')) setDrawer(false, false);
    };
    if (typeof desktop.addEventListener === 'function') desktop.addEventListener('change', onDesktop);
    else if (typeof desktop.addListener === 'function') desktop.addListener(onDesktop);
  }

  /* ---------- Scroll reveals ---------- */
  const revealEls = $$('[data-reveal]');
  if (revealEls.length) {
    if ('IntersectionObserver' in window && !reduceMotion.matches) {
      const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      revealEls.forEach((el) => revealObserver.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    }
  }

  /* ---------- Scrollspy for desktop nav ---------- */
  const navLinks = $$('.nav__link');
  const spyLinks = navLinks
    .map((link) => {
      const id = link.getAttribute('href');
      const section = id ? document.querySelector(id) : null;
      return section ? { link, section } : null;
    })
    .filter(Boolean);
  let activeSpyLink = null;

  const updateSpy = () => {
    if (!spyLinks.length) return;
    const probe = window.innerHeight * 0.42;
    const current = spyLinks.find(({ section }) => {
      const rect = section.getBoundingClientRect();
      return rect.top <= probe && rect.bottom > probe;
    });
    const nextLink = current ? current.link : null;
    if (nextLink === activeSpyLink) return;
    activeSpyLink = nextLink;
    navLinks.forEach((link) => {
      const on = link === nextLink;
      link.classList.toggle('is-active', on);
      if (on) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };
  updateScroll();

  /* ---------- Service card spotlight ---------- */
  $$('.service').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  /* ---------- Hero gentle tilt ---------- */
  const hero = $('.hero');
  const scene = $('#hero-scene');
  if (hero && scene && finePointer.matches) {
    let ready = false;
    let tiltRaf = 0;
    let targetX = 0;
    let targetY = 0;
    window.setTimeout(() => { ready = true; }, 1400);

    const applyTilt = () => {
      tiltRaf = 0;
      scene.style.animation = 'none';
      scene.style.transform = `rotateX(${targetY.toFixed(2)}deg) rotateY(${targetX.toFixed(2)}deg)`;
    };
    hero.addEventListener('pointermove', (e) => {
      if (!ready || reduceMotion.matches) return;
      const rect = hero.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      targetX = px * 7;
      targetY = -py * 5;
      if (!tiltRaf) tiltRaf = requestAnimationFrame(applyTilt);
    });
    hero.addEventListener('pointerleave', () => {
      if (!ready) return;
      targetX = 0;
      targetY = 0;
      if (!tiltRaf) tiltRaf = requestAnimationFrame(applyTilt);
    });
  }

  /* ---------- Guided breathing ---------- */
  const breath = $('#breath');
  const breathToggle = $('#breath-toggle');
  const breathToggleLabel = $('#breath-toggle-label');
  const breathPhase = $('#breath-phase');
  const breathCount = $('#breath-count');
  const breathRing = $('#breath-ring');
  const breathStatus = $('#breath-status');

  if (breath && breathToggle && breathToggleLabel && breathPhase) {
    const PHASES = [
      { key: 'in', label: 'Breathe in', secs: 4 },
      { key: 'hold', label: 'Hold gently', secs: 4 },
      { key: 'out', label: 'Breathe out', secs: 6 }
    ];
    const RING = 2 * Math.PI * 92;
    let running = false;
    let phaseIndex = 0;
    let phaseTimer = 0;
    let countTimer = 0;

    const clearTimers = () => {
      window.clearTimeout(phaseTimer);
      window.clearInterval(countTimer);
    };

    const showCount = (value) => {
      if (breathCount) breathCount.textContent = value ? String(value) : '';
    };

    const resetRing = () => {
      if (!breathRing) return;
      breathRing.style.transition = 'none';
      breathRing.style.strokeDasharray = String(RING);
      breathRing.style.strokeDashoffset = String(RING);
    };

    const animateRing = (secs) => {
      if (!breathRing) return;
      resetRing();
      void breathRing.getBoundingClientRect();
      breathRing.style.transition = `stroke-dashoffset ${secs}s linear`;
      breathRing.style.strokeDashoffset = '0';
    };

    const runPhase = () => {
      const phase = PHASES[phaseIndex];
      breath.dataset.phase = phase.key;
      breathPhase.textContent = phase.label;
      let remaining = phase.secs;
      showCount(remaining);
      animateRing(phase.secs);
      countTimer = window.setInterval(() => {
        remaining -= 1;
        showCount(remaining > 0 ? remaining : '');
      }, 1000);
      phaseTimer = window.setTimeout(() => {
        window.clearInterval(countTimer);
        phaseIndex = (phaseIndex + 1) % PHASES.length;
        runPhase();
      }, phase.secs * 1000);
    };

    const stop = (paused) => {
      clearTimers();
      running = false;
      breath.dataset.phase = paused ? 'paused' : 'idle';
      breathPhase.textContent = paused ? 'Paused — take your time' : 'Ready when you are';
      showCount('');
      resetRing();
      breathToggleLabel.textContent = paused ? 'Resume breathing' : 'Begin breathing';
      if (breathStatus) {
        breathStatus.textContent = paused
          ? 'Paused. Resume whenever you’re ready.'
          : 'Take your time — pause whenever you like.';
      }
    };

    const start = (resume) => {
      clearTimers();
      running = true;
      if (!resume) phaseIndex = 0;
      breathToggleLabel.textContent = 'Pause';
      if (breathStatus) breathStatus.textContent = 'Follow the circle at your own pace.';
      runPhase();
    };

    breathToggle.addEventListener('click', () => {
      if (running) stop(true);
      else start(breath.dataset.phase === 'paused');
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && running) stop(true);
    });
  }

  /* ---------- FAQ smooth accordion ---------- */
  const faqItems = $$('.faq__item');
  if (faqItems.length && typeof Element.prototype.animate === 'function') {
    const EASE = 'cubic-bezier(.22,.75,.25,1)';
    const closeOthers = (current) => {
      faqItems.forEach((other) => {
        if (other !== current && other.open) {
          other.style.overflow = '';
          other.style.height = '';
          other.open = false;
        }
      });
    };

    faqItems.forEach((item) => {
      const summary = $('summary', item);
      if (!summary) return;
      let animation = null;

      summary.addEventListener('click', (e) => {
        e.preventDefault();
        if (animation) {
          animation.cancel();
          animation = null;
        }
        item.style.overflow = '';
        item.style.height = '';
        const duration = reduceMotion.matches ? 1 : 320;
        const wasOpen = item.open;
        closeOthers(item);

        if (wasOpen) {
          const startHeight = item.offsetHeight;
          item.style.overflow = 'hidden';
          animation = item.animate(
            [{ height: `${startHeight}px` }, { height: '0px' }],
            { duration: reduceMotion.matches ? 1 : 280, easing: EASE }
          );
          animation.onfinish = () => {
            item.open = false;
            item.style.overflow = '';
            item.style.height = '';
            animation = null;
          };
        } else {
          item.open = true;
          item.style.overflow = 'hidden';
          item.style.height = '0px';
          const endHeight = item.scrollHeight;
          item.style.height = `${endHeight}px`;
          animation = item.animate(
            [{ height: '0px' }, { height: `${endHeight}px` }],
            { duration, easing: EASE }
          );
          animation.onfinish = () => {
            item.style.overflow = '';
            item.style.height = '';
            animation = null;
          };
        }
      });
    });
  }

  /* ---------- Contact form → WhatsApp ---------- */
  const form = $('#contact-form');
  if (form) {
    const nameInput = $('#name');
    const phoneInput = $('#phone');
    const topicInput = $('#topic');
    const timeInput = $('#contact-time');
    const submitLabel = $('#submit-label');

    const setError = (input, show) => {
      if (!input) return;
      const errorEl = document.getElementById(`${input.id}-error`);
      input.setAttribute('aria-invalid', show ? 'true' : 'false');
      if (errorEl) errorEl.classList.toggle('is-visible', show);
    };

    [nameInput, phoneInput].forEach((input) => {
      if (!input) return;
      input.addEventListener('input', () => {
        if (input.value.trim()) setError(input, false);
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!nameInput || !phoneInput) return;

      const name = nameInput.value.trim().replace(/\s+/g, ' ');
      const phone = phoneInput.value.trim();
      const digits = phone.replace(/[^\d]/g, '');
      let valid = true;

      if (!name) {
        setError(nameInput, true);
        valid = false;
      }
      if (digits.length < 7) {
        setError(phoneInput, true);
        valid = false;
      }
      if (!valid) {
        const firstInvalid = form.querySelector('[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const topic = topicInput ? topicInput.value : '';
      const time = timeInput ? timeInput.value.trim() : '';
      let text = `Hello Highly Aware Wellness Centre.\n\nMy name is ${name}.\nMy phone number is ${phone}.`;
      if (topic) text += `\nI’m reaching out about: ${topic}.`;
      if (time) text += `\nA good time to contact me is ${time}.`;
      text += '\n\nI’d like to ask about your services and appointment availability.';

      const url = `https://wa.me/254703149876?text=${encodeURIComponent(text)}`;
      window.open(url, '_blank', 'noopener,noreferrer');

      if (submitLabel) {
        submitLabel.textContent = 'Opening WhatsApp…';
        window.setTimeout(() => { submitLabel.textContent = 'Continue on WhatsApp'; }, 2600);
      }
    });
  }
})();
