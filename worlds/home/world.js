/**
 * Stage 2 Universe Hub — Home World Module ({ mount, unmount })
 * Minimalist Brass Aperture Entry -> Continuous About Ninin Anto ->
 * Dynamic Expandable Portals Showcase & Optional Constellation Map.
 */

import { renderConstellation } from './constellation.js';

const INTRO_SESSION_KEY = 'uv_intro_seen_v1';

const REDUCED_MOTION = () =>
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[ch];
  });
}

function startDustCanvas(canvas) {
  if (!canvas || REDUCED_MOTION()) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let rafId = null;
  let running = true;
  let particles = [];

  const particleCount = () => {
    const w = window.innerWidth;
    if (w < 640) return 20;
    if (w < 1024) return 36;
    return 60;
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = particleCount();
    particles = Array.from({ length: count }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 40 + Math.random() * Math.max(w, h) * 0.48,
      speed: (0.0004 + Math.random() * 0.0009) * (Math.random() < 0.5 ? 1 : -1),
      size: 0.7 + Math.random() * 1.9,
      alpha: 0.14 + Math.random() * 0.42,
    }));
  };

  const draw = () => {
    if (!running) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;
    particles.forEach((p) => {
      p.angle += p.speed;
      const x = cx + Math.cos(p.angle) * p.radius;
      const y = cy + Math.sin(p.angle) * p.radius * 0.86;
      ctx.beginPath();
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(232, 200, 128, ${p.alpha})`;
      ctx.fill();
    });
    rafId = window.requestAnimationFrame(draw);
  };

  const onVis = () => {
    if (document.hidden) {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
    } else {
      running = true;
      draw();
    }
  };

  resize();
  draw();
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', onVis);

  return () => {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVis);
  };
}

let cleanupFns = [];

export function unmount() {
  cleanupFns.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore cleanup errors
    }
  });
  cleanupFns = [];
}

export function mount(uv) {
  unmount();
  const { registry, audioEngine, openPortalPreview, openInquiry, router } = uv;
  const worlds = registry.worlds || [];
  const domainMap = new Map((registry.domains || []).map((d) => [d.id, d.label]));

  // ---------- 1. Minimalist Brass Aperture Entry ----------
  const aperture = document.getElementById('aperture-entry');
  const gateUi = document.getElementById('aperture-gate');
  const seqCopy = document.getElementById('aperture-seq');
  const dustCanvas = document.getElementById('aperture-dust');
  const btnSound = document.getElementById('enter-with-sound');
  const btnSilent = document.getElementById('enter-silently');
  const btnSkip = document.getElementById('skip-intro');

  let stopDust = () => {};
  let seqTimers = [];

  const clearTimers = () => {
    seqTimers.forEach((t) => window.clearTimeout(t));
    seqTimers = [];
  };

  const markSeen = () => {
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore private browsing restrictions
    }
  };

  const finishIntro = ({ settleAudio = true, instant = false } = {}) => {
    clearTimers();
    markSeen();
    document.body.style.overflow = '';
    if (settleAudio && audioEngine) {
      audioEngine.setSceneAttenuation(0.65, instant ? 0.35 : 1.4);
    }
    if (instant || REDUCED_MOTION()) {
      stopDust();
      aperture?.classList.add('is-instant', 'is-hidden');
      aperture?.classList.remove('is-leaving');
      return;
    }
    aperture?.classList.remove('is-instant');
    aperture?.classList.add('is-leaving');
    const t = window.setTimeout(() => {
      aperture?.classList.add('is-hidden');
      aperture?.classList.remove('is-leaving');
      stopDust();
    }, 880);
    seqTimers.push(t);
  };

  const startSequence = async ({ withSound = false } = {}) => {
    if (audioEngine) {
      audioEngine.setSceneAttenuation(1, 0.35);
      await audioEngine.unlock({ startMuted: !withSound });
    }
    gateUi.hidden = true;
    seqCopy.hidden = false;
    seqCopy.classList.remove('step-whisper', 'step-name', 'step-tagline');

    if (REDUCED_MOTION()) {
      seqCopy.classList.add('step-whisper', 'step-name', 'step-tagline');
      seqTimers.push(window.setTimeout(() => finishIntro({ settleAudio: true, instant: true }), 700));
      return;
    }

    seqTimers.push(window.setTimeout(() => seqCopy.classList.add('step-whisper'), 120));
    seqTimers.push(window.setTimeout(() => seqCopy.classList.add('step-name'), 1450));
    seqTimers.push(window.setTimeout(() => seqCopy.classList.add('step-tagline'), 3000));
    seqTimers.push(window.setTimeout(() => finishIntro({ settleAudio: true }), 6200));
  };

  const openAperture = () => {
    clearTimers();
    if (!aperture) return;
    document.body.style.overflow = 'hidden';
    aperture.classList.remove('is-instant', 'is-hidden', 'is-leaving');
    gateUi.hidden = false;
    seqCopy.hidden = true;
    seqCopy.classList.remove('step-whisper', 'step-name', 'step-tagline');
    stopDust();
    stopDust = startDustCanvas(dustCanvas);
    btnSound?.focus({ preventScroll: true });
  };

  let alreadySeen = false;
  try {
    alreadySeen = sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
  } catch {
    alreadySeen = false;
  }

  if (alreadySeen || window.location.hash) {
    aperture?.classList.add('is-instant', 'is-hidden');
    audioEngine?.setSceneAttenuation(0.65, 0.4);
  } else {
    openAperture();
  }

  btnSound?.addEventListener('click', () => startSequence({ withSound: true }));
  btnSilent?.addEventListener('click', () => startSequence({ withSound: false }));
  btnSkip?.addEventListener('click', () => finishIntro({ settleAudio: true, instant: true }));

  const onReplay = () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    openAperture();
  };
  document.addEventListener('universe:replay-intro', onReplay);
  document.getElementById('footer-replay')?.addEventListener('click', onReplay);
  cleanupFns.push(() => {
    clearTimers();
    stopDust();
    document.removeEventListener('universe:replay-intro', onReplay);
    document.body.style.overflow = '';
  });

  // ---------- 2. Adaptive Header & Scroll Chapter Rail ----------
  const header = document.getElementById('na-header');
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    if (header) {
      header.classList.toggle('is-tucked', y > 160 && y > lastY + 4);
    }
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  cleanupFns.push(() => window.removeEventListener('scroll', onScroll));

  const railLinks = Array.from(document.querySelectorAll('.na-chapter-rail a'));
  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            railLinks.forEach((a) =>
              a.classList.toggle('is-active', a.getAttribute('href') === `#${entry.target.id}`)
            );
          }
        });
      },
      { rootMargin: '-38% 0px -48% 0px' }
    );
    railLinks.forEach((a) => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) sectionObserver.observe(target);
    });
    cleanupFns.push(() => sectionObserver.disconnect());

    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    const revealVisibleNow = () => {
      const vh = window.innerHeight || 800;
      document.querySelectorAll('.na-reveal:not(.is-in)').forEach((el) => {
        if (el.getBoundingClientRect().top <= vh * 1.05) {
          el.classList.add('is-in');
          revealObserver.unobserve(el);
        }
      });
    };
    document.querySelectorAll('.na-reveal').forEach((el) => revealObserver.observe(el));
    revealVisibleNow();
    window.addEventListener('pageshow', revealVisibleNow);
    cleanupFns.push(() => {
      revealObserver.disconnect();
      window.removeEventListener('pageshow', revealVisibleNow);
    });
  } else {
    document.querySelectorAll('.na-reveal').forEach((el) => el.classList.add('is-in'));
  }

  // ---------- 3. Verified Languages & Currently Building Strip ----------
  const langMount = document.getElementById('na-lang-list');
  if (langMount && Array.isArray(registry.universe?.confirmedLanguages)) {
    langMount.innerHTML = registry.universe.confirmedLanguages
      .map(
        (l) =>
          `<span class="na-lang-item">${escapeHtml(l.native)}<small>${escapeHtml(l.label)}</small></span>`
      )
      .join('');
  }

  const buildingMount = document.getElementById('na-building-items');
  if (buildingMount && Array.isArray(registry.universe?.currentlyBuilding)) {
    buildingMount.innerHTML = registry.universe.currentlyBuilding
      .map((item) => `<span>${escapeHtml(item.label)} (${escapeHtml(item.stage)})</span>`)
      .join('');
  }

  // ---------- 4. Expandable Origin Note & Chapters ----------
  const originToggle = document.getElementById('origin-toggle');
  const originDrawer = document.getElementById('origin-drawer');
  originToggle?.addEventListener('click', () => {
    const open = originDrawer.hidden;
    originDrawer.hidden = !open;
    originToggle.setAttribute('aria-expanded', String(open));
    originToggle.textContent = open ? 'Close Note −' : 'More About This Space +';
  });

  document.querySelectorAll('.na-chapter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.getAttribute('aria-controls'));
      if (!target) return;
      const open = target.hidden;
      target.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  // ---------- 5. Dynamic Worlds Gateway (Zero Hardcoded Count) ----------
  const gatewayEl = document.getElementById('worlds');
  const gridEl = document.getElementById('na-portals-grid');
  const constellationEl = document.getElementById('na-constellation-wrap');
  const domainBar = document.getElementById('na-domain-filters');
  const moodTrigger = document.getElementById('na-mood-trigger');
  const moodPanel = document.getElementById('na-mood-panel');
  const btnViewPortals = document.getElementById('view-portals');
  const btnViewConstellation = document.getElementById('view-constellation');

  let activeDomain = 'all';
  let activeMood = null;

  const activeDomainIds = new Set(worlds.map((w) => w.domain));
  const domainItems = [
    { id: 'all', label: 'All' },
    ...(registry.domains || []).filter((d) => activeDomainIds.has(d.id)),
  ];

  const renderDomainChips = () => {
    if (!domainBar) return;
    domainBar.innerHTML = '';
    domainItems.forEach((d) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `na-chip${activeDomain === d.id ? ' is-active' : ''}`;
      btn.textContent = d.label;
      btn.addEventListener('click', () => {
        activeDomain = d.id;
        renderDomainChips();
        renderPortals();
      });
      domainBar.appendChild(btn);
    });
  };

  const renderMoodChips = () => {
    if (!moodPanel) return;
    const moods = registry.moods || [];
    moodPanel.innerHTML = '<small>Highlight by mood:</small>';
    moods.forEach((m) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `na-chip${activeMood === m.id ? ' is-active' : ''}`;
      btn.textContent = m.label;
      btn.addEventListener('click', () => {
        activeMood = activeMood === m.id ? null : m.id;
        renderMoodChips();
        renderPortals();
      });
      moodPanel.appendChild(btn);
    });
  };

  const enterOrPreviewWorld = (world) => {
    if (world.status === 'live') {
      router.navigate(new URL(world.url, window.location.href).href, { push: true });
    } else {
      openPortalPreview(world);
    }
  };

  const setAura = (accent) => {
    if (!gatewayEl) return;
    if (!accent) {
      gatewayEl.style.setProperty('--aura', 'rgba(154, 114, 52, 0.14)');
      return;
    }
    gatewayEl.style.setProperty('--aura', `color-mix(in srgb, ${accent} 16%, transparent)`);
  };

  const renderPortals = () => {
    if (!gridEl) return;
    gridEl.innerHTML = '';
    const filtered = worlds.filter((w) => activeDomain === 'all' || w.domain === activeDomain);

    filtered.forEach((world) => {
      const isLive = world.status === 'live';
      const el = document.createElement(isLive ? 'a' : 'button');
      el.className = 'na-portal-card';
      if (isLive) {
        el.href = world.url;
      } else {
        el.type = 'button';
      }
      const accent = world.palette?.accent || '#d6b46a';
      el.style.setProperty('--world-accent', accent);

      if (activeMood) {
        const match = Array.isArray(world.moodTags) && world.moodTags.includes(activeMood);
        el.classList.toggle('is-highlighted', match);
        el.classList.toggle('is-dimmed', !match);
      }

      const statusText = isLive
        ? 'Open Now'
        : world.status === 'in-progress'
          ? 'Being Refined'
          : 'In Development';
      const statusClass = isLive
        ? 'is-live'
        : world.status === 'in-progress'
          ? 'is-in-progress'
          : 'is-upcoming';

      const topics = Array.isArray(world.topics) ? world.topics : [];
      const topicsHtml = topics.length
        ? `<div class="na-card-topics" aria-label="Topics">${topics
            .map((t) => `<span class="na-card-topic">${escapeHtml(t)}</span>`)
            .join('')}</div>`
        : '';
      const description = world.cardDescription || world.tagline || '';

      el.innerHTML = `
        <div class="na-card-glow" aria-hidden="true"></div>
        <div class="na-card-top">
          <span class="na-card-domain">${escapeHtml(domainMap.get(world.domain) || world.domain)}</span>
          <span class="na-card-status ${statusClass}">${escapeHtml(statusText)}</span>
        </div>
        <h3>${escapeHtml(world.title)}</h3>
        <div class="na-card-hairline" aria-hidden="true"></div>
        <p class="na-card-desc">${escapeHtml(description)}</p>
        ${topicsHtml}
        <div class="na-card-foot">
          <span class="na-card-cta">
            <span>Explore This World</span>
            <span class="na-card-arrow" aria-hidden="true">${isLive ? '↗' : '→'}</span>
          </span>
        </div>
      `;

      el.addEventListener('mouseenter', () => setAura(accent));
      el.addEventListener('focus', () => setAura(accent));
      el.addEventListener('mouseleave', () => setAura(null));
      el.addEventListener('click', (event) => {
        if (!isLive) {
          event.preventDefault();
          openPortalPreview(world);
        }
      });

      gridEl.appendChild(el);
    });
  };

  renderDomainChips();
  renderMoodChips();
  renderPortals();

  moodTrigger?.addEventListener('click', () => {
    const open = moodPanel.hidden;
    moodPanel.hidden = !open;
    moodTrigger.setAttribute('aria-expanded', String(open));
  });

  let constellationMounted = false;
  const VIEW_KEY = 'uv_gateway_view_v1';
  const setView = (mode, { persist = true } = {}) => {
    const isMap = mode === 'constellation';
    if (persist) {
      try {
        sessionStorage.setItem(VIEW_KEY, isMap ? 'constellation' : 'portals');
      } catch {
        // Ignore storage errors
      }
    }
    btnViewPortals?.classList.toggle('is-active', !isMap);
    btnViewConstellation?.classList.toggle('is-active', isMap);
    btnViewPortals?.setAttribute('aria-pressed', String(!isMap));
    btnViewConstellation?.setAttribute('aria-pressed', String(isMap));
    if (gridEl) gridEl.hidden = isMap;
    if (constellationEl) constellationEl.hidden = !isMap;

    if (isMap && !constellationMounted && constellationEl) {
      renderConstellation(constellationEl, {
        registry,
        onSelectWorld: (w) => setAura(w.palette?.accent),
        onEnterWorld: (w) => enterOrPreviewWorld(w),
        onPreviewMood: async (w) => {
          if (!audioEngine.unlocked) await audioEngine.unlock({ startMuted: false });
          else if (audioEngine.muted) await audioEngine.setMuted(false);
          audioEngine.crossfadeTo(w.audio, 0.9);
        },
      });
      constellationMounted = true;
    }
  };

  try {
    if (sessionStorage.getItem(VIEW_KEY) === 'constellation') {
      setView('constellation', { persist: false });
    }
  } catch {
    // Ignore storage errors
  }

  btnViewPortals?.addEventListener('click', () => setView('portals'));
  btnViewConstellation?.addEventListener('click', () => setView('constellation'));
  document.getElementById('nav-atlas-btn')?.addEventListener('click', () => {
    setView('constellation');
    gatewayEl?.scrollIntoView({ behavior: 'smooth' });
  });

  // ---------- 6. Header / Footer Triggers ----------
  document.getElementById('open-whatsapp-connect')?.addEventListener('click', () => {
    openInquiry({
      title: 'Connect With Ninin Anto',
      subject: 'Hello from The World of Ninin Anto',
      message: 'Hello Ninin, I visited nininanto.site and would love to connect.',
    });
  });

  document.getElementById('footer-compass')?.addEventListener('click', () => {
    uv.compass?.open();
  });

  const yearEl = document.getElementById('na-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
}

const boot = () => {
  if (window.NininUniverse) {
    mount(window.NininUniverse);
  } else {
    document.addEventListener('universe:ready', (e) => mount(e.detail), { once: true });
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
