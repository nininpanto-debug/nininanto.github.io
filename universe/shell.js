/**
 * Universe Shell Bootstrapper
 * Loads universe/worlds-registry.json dynamically (zero hardcoded world counts),
 * mounts the persistent Audio Dock, expandable World Compass, Portal in Development
 * preview sheet, Router, and review-before-send Inquiry Modal.
 */

import { UniverseAudioEngine } from './audio-engine.js';
import { PortalTransitions } from './transitions.js';
import { UniverseRouter } from './router.js';
import { InquiryModal } from './inquiry-modal.js';

function rootBase() {
  return new URL('../', import.meta.url).href;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[ch];
  });
}

function trapDialogFocus(container, event) {
  if (event.key !== 'Tab' || !container) return;
  const focusable = Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => !el.hidden && el.offsetParent !== null);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
    event.preventDefault();
    first.focus();
  }
}

async function loadRegistry() {
  const url = new URL('universe/worlds-registry.json', rootBase()).href;
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error('Unable to load worlds registry');
  return res.json();
}

function buildAudioDock(audioEngine, onOpenCompass) {
  const dock = document.createElement('aside');
  dock.className = 'uv-dock';
  dock.setAttribute('aria-label', 'Universe audio and navigation controls');

  dock.innerHTML = `
    <div class="uv-dock-panel" id="uv-audio-panel" hidden>
      <div class="uv-mood">
        <small>Atmosphere</small>
        <strong id="uv-mood-label">Universe Entry</strong>
      </div>
      <div class="uv-slider-row">
        <label for="uv-ambient-vol"><span>Ambient Sound</span><span id="uv-ambient-pct">70%</span></label>
        <input id="uv-ambient-vol" type="range" min="0" max="100" value="70">
      </div>
      <div class="uv-slider-row" id="uv-narration-row" hidden>
        <label for="uv-narration-vol"><span>Narration</span><span id="uv-narration-pct">90%</span></label>
        <input id="uv-narration-vol" type="range" min="0" max="100" value="90">
      </div>
      <button type="button" class="uv-btn" id="uv-panel-replay" hidden>↺ Replay Intro</button>
    </div>
    <div class="uv-dock-pill">
      <button type="button" class="uv-btn" id="uv-sound-toggle" aria-pressed="false" aria-label="Enable or mute sound">
        <span class="uv-eq" aria-hidden="true"><span></span><span></span><span></span></span>
        <span id="uv-sound-text" class="uv-label-hide-sm">Sound</span>
      </button>
      <span class="uv-divider" aria-hidden="true"></span>
      <button type="button" class="uv-btn" id="uv-mixer-toggle" aria-expanded="false" aria-controls="uv-audio-panel" aria-label="Audio controls">
        Controls
      </button>
      <span class="uv-divider" aria-hidden="true"></span>
      <button type="button" class="uv-btn" id="uv-compass-open" aria-haspopup="dialog" aria-label="Open World Compass">
        ✦ <span class="uv-label-hide-sm">Worlds</span>
      </button>
    </div>
  `;

  document.body.appendChild(dock);

  const panel = dock.querySelector('#uv-audio-panel');
  const moodLabel = dock.querySelector('#uv-mood-label');
  const soundToggle = dock.querySelector('#uv-sound-toggle');
  const soundText = dock.querySelector('#uv-sound-text');
  const mixerToggle = dock.querySelector('#uv-mixer-toggle');
  const compassBtn = dock.querySelector('#uv-compass-open');
  const replayBtn = dock.querySelector('#uv-panel-replay');
  const ambSlider = dock.querySelector('#uv-ambient-vol');
  const ambPct = dock.querySelector('#uv-ambient-pct');
  const narRow = dock.querySelector('#uv-narration-row');
  const narSlider = dock.querySelector('#uv-narration-vol');
  const narPct = dock.querySelector('#uv-narration-pct');

  const syncReplayVisibility = () => {
    const isHome = document.documentElement.dataset.world === 'home';
    replayBtn.hidden = !isHome;
  };

  const sync = (state) => {
    dock.classList.toggle('is-playing', state.playing);
    moodLabel.textContent = state.label;
    soundToggle.setAttribute('aria-pressed', String(!state.muted && state.unlocked));
    soundText.textContent = !state.unlocked ? 'Enable' : state.muted ? 'Muted' : 'Sound On';
    ambSlider.value = String(Math.round(state.ambientVolume * 100));
    ambPct.textContent = `${Math.round(state.ambientVolume * 100)}%`;
    narRow.hidden = !state.supportsNarration;
    narSlider.value = String(Math.round(state.narrationVolume * 100));
    narPct.textContent = `${Math.round(state.narrationVolume * 100)}%`;
    syncReplayVisibility();
  };

  sync(audioEngine.getState());
  audioEngine.onChange(sync);

  const closePanel = ({ restoreFocus = false } = {}) => {
    if (panel.hidden) return;
    panel.hidden = true;
    mixerToggle.setAttribute('aria-expanded', 'false');
    if (restoreFocus) mixerToggle.focus();
  };

  soundToggle.addEventListener('click', () => audioEngine.toggleMute());
  mixerToggle.addEventListener('click', (event) => {
    event.stopPropagation();
    const open = panel.hidden;
    panel.hidden = !open;
    mixerToggle.setAttribute('aria-expanded', String(open));
    syncReplayVisibility();
  });
  ambSlider.addEventListener('input', (e) => audioEngine.setAmbientVolume(e.target.value / 100));
  narSlider.addEventListener('input', (e) => audioEngine.setNarrationVolume(e.target.value / 100));
  replayBtn.addEventListener('click', () => {
    closePanel();
    document.dispatchEvent(new CustomEvent('universe:replay-intro'));
  });
  compassBtn.addEventListener('click', () => {
    closePanel();
    onOpenCompass();
  });

  document.addEventListener('click', (event) => {
    if (!panel.hidden && !dock.contains(event.target)) {
      closePanel();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      closePanel({ restoreFocus: true });
    }
  });
  let lastPanelScrollY = window.scrollY;
  window.addEventListener(
    'scroll',
    () => {
      if (panel.hidden) {
        lastPanelScrollY = window.scrollY;
        return;
      }
      if (Math.abs(window.scrollY - lastPanelScrollY) > 70) {
        closePanel();
      }
    },
    { passive: true }
  );
  window.addEventListener('pageshow', () => closePanel());
  document.addEventListener('universe:route', () => {
    closePanel();
    syncReplayVisibility();
  });

  return dock;
}

function buildPortalPreviewSheet(registry, audioEngine, inquiryModal) {
  const backdrop = document.createElement('div');
  backdrop.className = 'uv-modal-backdrop';
  backdrop.hidden = true;
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'uv-portal-title');

  const domainMap = new Map((registry.domains || []).map((d) => [d.id, d.label]));
  let lastFocused = null;
  let previousAudio = null;
  let previewingId = null;

  const close = () => {
    backdrop.hidden = true;
    if (previewingId && previousAudio && audioEngine.unlocked) {
      audioEngine.crossfadeTo(previousAudio, 0.9);
    }
    previewingId = null;
    previousAudio = null;
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  };

  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) close();
    const action = event.target.closest('[data-portal-action]')?.dataset.portalAction;
    if (action === 'close') close();
  });

  document.addEventListener('keydown', (event) => {
    if (backdrop.hidden) return;
    if (event.key === 'Escape') {
      close();
      return;
    }
    trapDialogFocus(backdrop, event);
  });

  document.body.appendChild(backdrop);

  const open = (world) => {
    if (!world) return;
    lastFocused = document.activeElement;
    previousAudio = { ...audioEngine.currentProfile };
    previewingId = null;

    const accent = '#d6b46a';
    const bg = '#0e0c0a';
    const statusText =
      world.status === 'in-progress'
        ? 'Being Refined'
        : 'In Development';

    const sectionsList =
      Array.isArray(world.librarySections) && world.librarySections.length
        ? world.librarySections
        : Array.isArray(world.topics)
          ? world.topics
          : [];
    const wingsHtml = sectionsList.length
      ? `<div class="uv-portal-wings" aria-label="${Array.isArray(world.librarySections) && world.librarySections.length ? 'Planned library sections' : 'Topics'}">${sectionsList
          .map((s) => `<span>${escapeHtml(s)}</span>`)
          .join('')}</div>`
      : '';

    backdrop.innerHTML = `
      <div class="uv-portal-sheet" style="--uv-sheet-accent:${escapeHtml(accent)};--uv-sheet-bg:${escapeHtml(bg)};border-color:rgba(214,180,106,0.48);border-radius:12px;background:linear-gradient(165deg,#15120e 0%,#0b0908 100%);position:relative;">
        <div aria-hidden="true" style="position:absolute;top:0;left:24px;right:24px;height:1px;background:linear-gradient(90deg,transparent,rgba(241,215,155,0.6),transparent);"></div>
        <div class="uv-portal-body" style="padding:26px 26px 26px;gap:15px;">
          <div class="uv-portal-top">
            <div>
              <div class="uv-portal-meta">
                <span class="uv-portal-pill">${escapeHtml(domainMap.get(world.domain) || world.domain)}</span>
                <span class="uv-portal-pill">${escapeHtml(statusText)}</span>
              </div>
              <h3 id="uv-portal-title" style="color:#f4dfab;">${escapeHtml(world.title)}</h3>
            </div>
            <button type="button" class="uv-btn" data-portal-action="close" aria-label="Close portal preview">✕</button>
          </div>
          <div aria-hidden="true" style="width:44px;height:1px;background:rgba(214,180,106,0.55);"></div>
          ${world.tagline ? `<p class="uv-portal-tagline">${escapeHtml(world.tagline)}</p>` : ''}
          <p class="uv-portal-summary" style="color:#d6cfc2;">${escapeHtml(world.cardDescription || world.previewSummary || 'This world is currently being crafted as an independent experience.')}</p>
          ${wingsHtml}
          <div class="uv-portal-actions" style="padding-top:12px;border-top:1px solid rgba(214,180,106,0.16);">
            <button type="button" class="uv-btn uv-btn-primary" id="uv-portal-sound-btn">♪ Preview Atmosphere</button>
            <button type="button" class="uv-btn" id="uv-portal-notify-btn">Ask / Stay Updated</button>
            <button type="button" class="uv-btn" data-portal-action="close">Back to Atlas</button>
          </div>
        </div>
      </div>
    `;

    backdrop.hidden = false;

    const soundBtn = backdrop.querySelector('#uv-portal-sound-btn');
    soundBtn.addEventListener('click', async () => {
      if (!audioEngine.unlocked) await audioEngine.unlock({ startMuted: false });
      else if (audioEngine.muted) await audioEngine.setMuted(false);

      if (previewingId === world.id) {
        if (previousAudio) audioEngine.crossfadeTo(previousAudio, 0.9);
        previewingId = null;
        soundBtn.textContent = '♪ Preview Atmosphere';
      } else {
        previewingId = world.id;
        audioEngine.crossfadeTo(world.audio, 0.9);
        soundBtn.textContent = `■ Stop Preview (${world.audio?.label || 'Mood'})`;
      }
    });

    backdrop.querySelector('#uv-portal-notify-btn').addEventListener('click', () => {
      close();
      inquiryModal.open({
        title: `Connect About ${world.title}`,
        subject: `${world.title} — Universe Update Inquiry`,
        message: `Hello Ninin, I explored the preview for "${world.title}" on nininanto.site and would love to hear when it opens (or connect about collaborating).`,
      });
    });

    backdrop.querySelector('[data-portal-action="close"]').focus();
  };

  return { open, close, backdrop };
}

function buildWorldCompass(registry, openPortalPreview) {
  const overlay = document.createElement('div');
  overlay.className = 'uv-compass';
  overlay.hidden = true;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'uv-compass-title');

  overlay.innerHTML = `
    <div class="uv-compass-head">
      <div>
        <small>${escapeHtml(registry.universe.tagline)}</small>
        <h2 id="uv-compass-title">Explore the Universe</h2>
      </div>
      <button type="button" class="uv-btn" id="uv-compass-close" aria-label="Close World Compass">✕ Close</button>
    </div>
    <div class="uv-compass-controls">
      <input type="search" class="uv-search" id="uv-compass-search" placeholder="Search worlds, crafts, or themes…" aria-label="Search worlds">
      <a class="uv-btn uv-btn-primary" href="${escapeHtml(new URL(registry.universe.homeUrl, rootBase()).href)}">About Ninin Anto</a>
    </div>
    <div class="uv-chip-row" id="uv-compass-chips" role="tablist" aria-label="Filter by domain"></div>
    <div class="uv-compass-grid" id="uv-compass-grid"></div>
  `;

  document.body.appendChild(overlay);

  const closeBtn = overlay.querySelector('#uv-compass-close');
  const searchEl = overlay.querySelector('#uv-compass-search');
  const chipsEl = overlay.querySelector('#uv-compass-chips');
  const gridEl = overlay.querySelector('#uv-compass-grid');

  let activeDomain = 'all';
  let lastFocused = null;

  const domainMap = new Map((registry.domains || []).map((d) => [d.id, d.label]));

  const renderChips = () => {
    const items = [{ id: 'all', label: 'All' }, ...(registry.domains || [])];
    chipsEl.innerHTML = '';
    items.forEach((d) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `uv-chip${activeDomain === d.id ? ' is-active' : ''}`;
      btn.textContent = d.label;
      btn.addEventListener('click', () => {
        activeDomain = d.id;
        renderChips();
        renderGrid();
      });
      chipsEl.appendChild(btn);
    });
  };

  const renderGrid = () => {
    const q = searchEl.value.trim().toLowerCase();
    gridEl.innerHTML = '';
    const matches = (registry.worlds || []).filter((w) => {
      const inDomain = activeDomain === 'all' || w.domain === activeDomain;
      const inQuery =
        !q ||
        `${w.title} ${w.tagline || ''} ${w.cardDescription || ''} ${(w.topics || []).join(' ')} ${domainMap.get(w.domain) || ''}`
          .toLowerCase()
          .includes(q);
      return inDomain && inQuery;
    });

    if (!matches.length) {
      const empty = document.createElement('p');
      empty.textContent = 'No matching worlds found yet.';
      empty.style.color = '#b6afa2';
      gridEl.appendChild(empty);
      return;
    }

    matches.forEach((world) => {
      const isLive = world.status === 'live';
      const el = document.createElement(isLive ? 'a' : 'button');
      el.className = 'uv-world-link';
      if (isLive) {
        el.href = new URL(world.url, rootBase()).href;
      } else {
        el.type = 'button';
        el.style.textAlign = 'left';
        el.style.cursor = 'pointer';
        el.style.fontFamily = 'inherit';
      }
      if (world.palette && world.palette.accent) {
        el.style.setProperty('--uv-world-accent', world.palette.accent);
      }
      const statusLabel = isLive
        ? 'Open Now'
        : world.status === 'in-progress'
          ? 'Being Refined · Preview'
          : 'In Development · Preview';
      el.innerHTML = `
        <small>${escapeHtml(domainMap.get(world.domain) || world.domain)}</small>
        <strong>${escapeHtml(world.title)}</strong>
        <span>${escapeHtml(world.cardDescription || world.tagline || '')}</span>
        <em class="uv-status">${escapeHtml(statusLabel)}</em>
      `;
      el.addEventListener('click', (event) => {
        if (!isLive) {
          event.preventDefault();
          close();
          openPortalPreview(world);
        } else {
          close();
        }
      });
      gridEl.appendChild(el);
    });
  };

  const open = () => {
    lastFocused = document.activeElement;
    renderChips();
    renderGrid();
    overlay.hidden = false;
    searchEl.focus();
  };

  const close = () => {
    overlay.hidden = true;
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  };

  closeBtn.addEventListener('click', close);
  searchEl.addEventListener('input', renderGrid);
  document.addEventListener('keydown', (e) => {
    if (overlay.hidden) return;
    if (e.key === 'Escape') {
      close();
      return;
    }
    trapDialogFocus(overlay, e);
  });

  return { open, close, overlay };
}

export async function initUniverseShell() {
  if (window.NininUniverse) return window.NininUniverse;
  const registry = await loadRegistry();
  const audioEngine = new UniverseAudioEngine();
  const transitions = new PortalTransitions();
  const inquiryModal = new InquiryModal(registry.contact);
  const portalPreview = buildPortalPreviewSheet(registry, audioEngine, inquiryModal);
  const compass = buildWorldCompass(registry, (w) => portalPreview.open(w));
  const dock = buildAudioDock(audioEngine, () => compass.open());

  const router = new UniverseRouter({
    registry,
    transitions,
    audioEngine,
    onPreviewRequest: (meta) => portalPreview.open(meta),
    onRouteChange: (meta) => {
      document.dispatchEvent(new CustomEvent('universe:route', { detail: meta }));
    },
  });

  const initialMeta = router.resolveMetaByPath(window.location.pathname);
  if (initialMeta) {
    document.documentElement.dataset.world = initialMeta.id;
    if (initialMeta.audio) audioEngine.crossfadeTo(initialMeta.audio, 0.8);
  }
  router.start();

  window.NininUniverse = {
    registry,
    audioEngine,
    transitions,
    router,
    inquiryModal,
    portalPreview,
    compass,
    dock,
    openInquiry: (opts) => inquiryModal.open(opts),
    openPortalPreview: (world) => portalPreview.open(world),
  };

  document.dispatchEvent(new CustomEvent('universe:ready', { detail: window.NininUniverse }));
  return window.NininUniverse;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initUniverseShell().catch((err) => console.error('Universe shell init failed:', err));
  });
} else {
  initUniverseShell().catch((err) => console.error('Universe shell init failed:', err));
}
