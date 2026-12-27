/**
 * Progressive-Enhancement Universe Router
 * Keeps persistent Audio Dock, Audio Engine & World Compass mounted across
 * real standalone SEO-friendly HTML world pages.
 * Falls back cleanly to native navigation on any fetch/parse error.
 */

function normalizePath(pathname) {
  let clean = (pathname || '').replace(/\/+$/, '');
  if (!clean || clean === '/index.html' || clean === '/index.htm') return '/';
  if (clean.endsWith('/index.html')) return clean.slice(0, -11) || '/';
  if (clean.endsWith('/index.htm')) return clean.slice(0, -10) || '/';
  return clean.startsWith('/') ? clean : `/${clean}`;
}

export class UniverseRouter {
  constructor({ registry, transitions, audioEngine, onRouteChange, onPreviewRequest }) {
    this.registry = registry;
    this.transitions = transitions;
    this.audioEngine = audioEngine;
    this.onRouteChange = onRouteChange;
    this.onPreviewRequest = onPreviewRequest;
    this.currentWorldModule = null;
    this.liveRegion = this.#createLiveRegion();
    this.isNavigating = false;
    this.currentPath = normalizePath(window.location.pathname);
  }

  #createLiveRegion() {
    const region = document.createElement('div');
    region.className = 'uv-sr-only';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'true');
    document.body.appendChild(region);
    return region;
  }

  resolveMetaByPath(pathname) {
    const normalized = normalizePath(pathname);
    if (normalized === '/') {
      return { id: 'home', status: 'live', ...this.registry.universe, title: this.registry.universe.name };
    }
    const clean = normalized.replace(/^\/+/, '');
    const found = (this.registry.worlds || []).find((w) => {
      const target = w.url.replace(/^\/+/, '');
      return clean === target || clean.endsWith('/' + target);
    });
    return found || null;
  }

  start() {
    document.addEventListener('click', (event) => this.#onLinkClick(event));
    window.addEventListener('popstate', () => {
      const nextPath = normalizePath(window.location.pathname);
      // Same-document hash changes (#origin, #worlds, #connect, etc.) must NEVER
      // fetch or replace #world-viewport — let the browser handle scroll/history natively.
      if (nextPath === this.currentPath) {
        this.isNavigating = false;
        this.transitions.reset();
        return;
      }
      this.navigate(window.location.href, { push: false });
    });
    window.addEventListener('pageshow', () => {
      // Clear frozen transition veil & lock when Android Chrome / Safari restores from bfcache.
      this.isNavigating = false;
      this.currentPath = normalizePath(window.location.pathname);
      this.transitions.reset();
    });
  }

  #onLinkClick(event) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const anchor = event.target.closest('a[href]');
    if (!anchor) return;
    if (anchor.hasAttribute('download') || anchor.getAttribute('target') === '_blank') return;
    if (anchor.dataset.noRouter === 'true') return;

    const rawHref = anchor.getAttribute('href');
    if (!rawHref || rawHref.startsWith('#') || /^(mailto:|tel:|javascript:)/i.test(rawHref)) {
      return;
    }

    let url;
    try {
      url = new URL(anchor.href, window.location.href);
    } catch {
      return;
    }
    if (url.origin !== window.location.origin) return;

    // Only intercept pages known to the universe registry
    const targetMeta = this.resolveMetaByPath(url.pathname);
    if (!targetMeta) return;

    // If link resolves to the document we're already on, keep DOM intact and scroll smoothly.
    if (normalizePath(url.pathname) === this.currentPath) {
      if (url.hash) {
        event.preventDefault();
        const el = document.querySelector(url.hash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
        if (url.hash !== window.location.hash) {
          window.history.pushState(null, '', url.hash);
        }
      } else {
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    event.preventDefault();

    // Never send visitors to empty, unbuilt, or broken-in-progress destinations
    if (targetMeta.status && targetMeta.status !== 'live') {
      if (typeof this.onPreviewRequest === 'function') {
        this.onPreviewRequest(targetMeta);
      }
      return;
    }

    this.navigate(url.href, { push: true });
  }

  async navigate(href, { push = true } = {}) {
    if (this.isNavigating) return;
    const url = new URL(href, window.location.href);
    const nextPath = normalizePath(url.pathname);

    // Never tear down the currently mounted document for same-document hash navigation.
    if (nextPath === this.currentPath && !push) {
      this.transitions.reset();
      return;
    }

    const meta = this.resolveMetaByPath(url.pathname);
    if (!meta) {
      window.location.href = url.href;
      return;
    }

    if (meta.status && meta.status !== 'live') {
      if (typeof this.onPreviewRequest === 'function') {
        this.onPreviewRequest(meta);
      }
      return;
    }

    // Legacy live pages get a smooth audio fade-out + session handoff + clean veil.
    // Leaving a legacy page also does a full navigation so headers/footers never duplicate.
    // On Android Chrome bfcache Back, the pageshow handler immediately resets the veil.
    const currentMeta = this.resolveMetaByPath(this.currentPath);
    if (meta.legacyPage || (currentMeta && currentMeta.legacyPage)) {
      this.isNavigating = true;
      try {
        sessionStorage.setItem('uv_audio_handoff', meta.id);
      } catch {
        // Ignore storage restrictions
      }
      const audioFade = this.audioEngine?.fadeOutForNavigation
        ? this.audioEngine.fadeOutForNavigation(420)
        : Promise.resolve();
      await Promise.all([this.transitions.enter(meta), audioFade]);
      window.location.href = url.href;
      return;
    }

    this.isNavigating = true;
    try {
      await this.transitions.enter(meta);
      const res = await fetch(url.href, { credentials: 'same-origin' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');

      // Cleanly unmount previous world module before DOM swap
      if (this.currentWorldModule && typeof this.currentWorldModule.unmount === 'function') {
        try {
          this.currentWorldModule.unmount();
        } catch {
          // Non-fatal cleanup error
        }
        this.currentWorldModule = null;
      }

      const nextMain = doc.querySelector('#world-viewport') || doc.querySelector('main');
      const currentMain = document.querySelector('#world-viewport') || document.querySelector('main');
      if (!nextMain || !currentMain) {
        window.location.href = url.href;
        return;
      }

      // Swap scoped stylesheets safely
      this.#swapStylesheets(doc, url.href);
      document.title = doc.title || meta.title;
      document.documentElement.dataset.world = meta.id;
      this.currentPath = nextPath;
      currentMain.replaceWith(nextMain.cloneNode(true));

      if (push) {
        window.history.pushState({ worldId: meta.id }, '', url.href);
      }

      if (url.hash) {
        const target = document.querySelector(url.hash);
        if (target) target.scrollIntoView();
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }

      // Crossfade persistent audio smoothly into destination world's soundscape
      if (this.audioEngine && meta.audio) {
        this.audioEngine.crossfadeTo(meta.audio, 1.2);
      }

      // Dynamically mount destination world JS module if registered
      if (meta.module) {
        try {
          const modUrl = new URL(meta.module, this.#baseRootUrl()).href;
          const mod = await import(modUrl);
          if (mod && typeof mod.mount === 'function') {
            this.currentWorldModule = mod;
            await mod.mount({ meta, audioEngine: this.audioEngine, registry: this.registry });
          }
        } catch {
          // Module optional during early stages
        }
      }

      // Accessibility: announce route change and move focus
      const focusTarget = document.querySelector('main h1') || document.querySelector('main');
      if (focusTarget) {
        focusTarget.setAttribute('tabindex', '-1');
        focusTarget.focus({ preventScroll: true });
      }
      this.liveRegion.textContent = `Entered ${meta.title || 'world'}.`;

      if (typeof this.onRouteChange === 'function') {
        this.onRouteChange(meta);
      }
    } catch {
      window.location.href = url.href;
    } finally {
      await this.transitions.exit();
      this.isNavigating = false;
    }
  }

  #swapStylesheets(nextDoc, nextUrl) {
    document
      .querySelectorAll('link[data-universe-style="true"]')
      .forEach((el) => el.remove());

    nextDoc.querySelectorAll('link[rel="stylesheet"]').forEach((link) => {
      const href = link.getAttribute('href') || '';
      if (href.includes('universe/shell.css')) return;
      const resolved = new URL(href, nextUrl).href;
      const cloned = document.createElement('link');
      cloned.rel = 'stylesheet';
      cloned.href = resolved;
      cloned.dataset.universeStyle = 'true';
      document.head.appendChild(cloned);
    });
  }

  #baseRootUrl() {
    const scriptUrl = new URL(import.meta.url);
    return new URL('../', scriptUrl).href;
  }
}
