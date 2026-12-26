/**
 * Universe Shell Bootstrapper
 * Loads universe/worlds-registry.json dynamically (zero hardcoded world counts),
 * mounts the persistent Audio Dock, expandable World Compass, Router, and
 * review-before-send Inquiry Modal.
 */

import { UniverseAudioEngine } from './audio-engine.js';
import { PortalTransitions } from './transitions.js';
import { UniverseRouter } from './router.js';
import { InquiryModal } from './inquiry-modal.js';

function rootBase() {
  return new URL('../', import.meta.url).href;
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
  const ambSlider = dock.querySelector('#uv-ambient-vol');
  const ambPct = dock.querySelector('#uv-ambient-pct');
  const narRow = dock.querySelector('#uv-narration-row');
  const narSlider = dock.querySelector('#uv-narration-vol');
  const narPct = dock.querySelector('#uv-narration-pct');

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
  };

  sync(audioEngine.getState());
  audioEngine.onChange(sync);

  soundToggle.addEventListener('click', () => audioEngine.toggleMute());
  mixerToggle.addEventListener('click', () => {
    const open = panel.hidden;
    panel.hidden = !open;
    mixerToggle.setAttribute('aria-expanded', String(open));
  });
  ambSlider.addEventListener('input', (e) => audioEngine.setAmbientVolume(e.target.value / 100));
  narSlider.addEventListener('input', (e) => audioEngine.setNarrationVolume(e.target.value / 100));
  compassBtn.addEventListener('click', onOpenCompass);

  return dock;
}

function buildWorldCompass(registry) {
  const overlay = document.createElement('div');
  overlay.className = 'uv-compass';
  overlay.hidden = true;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'uv-compass-title');

  overlay.innerHTML = `
    <div class="uv-compass-head">
      <div>
        <small>${registry.universe.tagline}</small>
        <h2 id="uv-compass-title">Explore the Universe</h2>
      </div>
      <button type="button" class="uv-btn" id="uv-compass-close" aria-label="Close World Compass">✕ Close</button>
    </div>
    <div class="uv-compass-controls">
      <input type="search" class="uv-search" id="uv-compass-search" placeholder="Search worlds, crafts, or themes…" aria-label="Search worlds">
      <a class="uv-btn uv-btn-primary" href="${new URL(registry.universe.homeUrl, rootBase()).href}">About Ninin Anto</a>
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
        `${w.title} ${w.tagline} ${domainMap.get(w.domain) || ''}`.toLowerCase().includes(q);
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
      const a = document.createElement('a');
      a.className = 'uv-world-link';
      a.href = new URL(world.url, rootBase()).href;
      if (world.palette && world.palette.accent) {
        a.style.setProperty('--uv-world-accent', world.palette.accent);
      }
      const statusLabel =
        world.status === 'live'
          ? 'Open Now'
          : world.status === 'in-progress'
            ? 'Evolving'
            : 'In Development';
      a.innerHTML = `
        <small>${domainMap.get(world.domain) || world.domain}</small>
        <strong>${world.title}</strong>
        <span>${world.tagline}</span>
        <em class="uv-status">${statusLabel}</em>
      `;
      a.addEventListener('click', () => close());
      gridEl.appendChild(a);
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
    if (e.key === 'Escape' && !overlay.hidden) close();
  });

  return { open, close, overlay };
}

export async function initUniverseShell() {
  if (window.NininUniverse) return window.NininUniverse;
  const registry = await loadRegistry();
  const audioEngine = new UniverseAudioEngine();
  const transitions = new PortalTransitions();
  const inquiryModal = new InquiryModal(registry.contact);
  const compass = buildWorldCompass(registry);
  const dock = buildAudioDock(audioEngine, () => compass.open());

  const router = new UniverseRouter({
    registry,
    transitions,
    audioEngine,
    onRouteChange: (meta) => {
      document.dispatchEvent(new CustomEvent('universe:route', { detail: meta }));
    },
  });

  const initialMeta = router.resolveMetaByPath(window.location.pathname);
  if (initialMeta && initialMeta.audio) {
    audioEngine.crossfadeTo(initialMeta.audio, 0.8);
  }
  router.start();

  window.NininUniverse = {
    registry,
    audioEngine,
    transitions,
    router,
    inquiryModal,
    compass,
    dock,
    openInquiry: (opts) => inquiryModal.open(opts),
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
