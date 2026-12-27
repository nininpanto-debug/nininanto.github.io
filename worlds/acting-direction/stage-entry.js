/**
 * Acting & Direction — Studio Doorway Entrance & Looping Video Controller
 * - First visit per session (from main gateway): full ~2.6s studio doorway opening.
 * - Repeat visits / direct URLs / Back: fast reveal (no blocking), Replay Entrance button.
 * - Video background: loads only when a real MP4 URL is configured in worlds-registry.json,
 *   respects prefers-reduced-motion, saveData, slow connections, and pauses off-screen.
 */

const SESSION_KEY = 'uv_acting_entered_v1';
const HANDOFF_KEY = 'uv_audio_handoff';

const REDUCED_MOTION = () =>
  Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

function isSlowOrSaveData() {
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!conn) return false;
  if (conn.saveData) return true;
  return ['slow-2g', '2g', '3g'].includes(String(conn.effectiveType || '').toLowerCase());
}

function safeSessionGet(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSessionSet(key, val) {
  try {
    sessionStorage.setItem(key, val);
  } catch {
    // Ignore storage errors
  }
}

function safeSessionRemove(key) {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

function createDoorwayOverlay() {
  const el = document.createElement('div');
  el.className = 'ad-doorway is-hidden';
  el.id = 'ad-doorway';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Acting & Direction soundstage entrance');
  el.innerHTML = `
    <div class="ad-door-progress" aria-hidden="true"><span></span></div>
    <div class="ad-door-beam" aria-hidden="true"></div>
    <div class="ad-door ad-door-left" aria-hidden="true"></div>
    <div class="ad-door ad-door-right" aria-hidden="true"></div>
    <div class="ad-door-copy">
      <p class="ad-door-eyebrow">Entering the Soundstage</p>
      <h2 class="ad-door-title">Acting &amp; Direction</h2>
      <span class="ad-door-rule" aria-hidden="true"></span>
    </div>
    <button type="button" class="ad-door-skip" id="ad-door-skip">Skip Intro →</button>
  `;
  document.body.appendChild(el);
  return el;
}

function resolveAssetUrl(rawPath) {
  if (!rawPath) return '';
  if (/^https?:\/\//i.test(rawPath) || rawPath.startsWith('../') || rawPath.startsWith('./')) {
    return rawPath;
  }
  const repoRoot = new URL('../../', import.meta.url).href;
  return new URL(rawPath.replace(/^\/+/, ''), repoRoot).href;
}

function initStageBackground(videoCfg = {}) {
  const bg = document.getElementById('acting-stage-bg');
  const hero = document.getElementById('home');
  if (!bg || !hero) return;

  hero.classList.add('has-stage-bg');

  const isMobile = window.matchMedia && window.matchMedia('(max-width: 760px)').matches;
  const rawPoster = isMobile
    ? videoCfg.mobilePoster || 'assets/optimized/acting/acting-stage-mobile-poster.webp'
    : videoCfg.desktopPoster || 'assets/optimized/acting/acting-stage-desktop-poster.webp';
  const posterUrl = resolveAssetUrl(rawPoster);

  const poster = bg.querySelector('.ad-stage-poster');
  if (poster) {
    poster.src = posterUrl;
  }

  // Only load video when a real licensed MP4 path is configured and device conditions allow.
  const rawVideoUrl = isMobile ? videoCfg.mobileUrl : videoCfg.desktopUrl;
  if (!rawVideoUrl || REDUCED_MOTION() || isSlowOrSaveData()) {
    bg.dataset.mediaMode = 'poster';
    return;
  }

  const resolvedVideoUrl = resolveAssetUrl(rawVideoUrl);

  const video = document.createElement('video');
  video.className = 'ad-stage-video';
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.setAttribute('muted', '');
  video.setAttribute('aria-hidden', 'true');
  video.preload = 'none';
  video.poster = posterUrl;
  video.src = resolvedVideoUrl;

  const onReady = () => {
    video.classList.add('is-ready');
    bg.dataset.mediaMode = 'video';
  };
  const onError = () => {
    video.remove();
    bg.dataset.mediaMode = 'poster-fallback';
  };

  video.addEventListener('canplay', onReady, { once: true });
  video.addEventListener('error', onError, { once: true });
  bg.appendChild(video);

  let heroVisible = true;
  const syncPlayback = () => {
    if (document.hidden || !heroVisible || REDUCED_MOTION()) {
      video.pause();
    } else {
      video.play().catch(() => {
        // Low Power Mode or autoplay block — keep crisp poster visible.
      });
    }
  };

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        heroVisible = entries.some((entry) => entry.isIntersecting);
        syncPlayback();
      },
      { threshold: 0.05 }
    );
    io.observe(hero);
  }

  document.addEventListener('visibilitychange', syncPlayback);
  syncPlayback();
}

function initActingStage() {
  const overlay = createDoorwayOverlay();
  const skipBtn = overlay.querySelector('#ad-door-skip');
  let timers = [];
  let active = false;

  const clearTimers = () => {
    timers.forEach((id) => window.clearTimeout(id));
    timers = [];
  };

  const resetOverlay = () => {
    clearTimers();
    active = false;
    document.body.style.overflow = '';
    overlay.classList.remove('is-opening', 'is-open', 'is-leaving');
    overlay.classList.add('is-hidden');
    if (window.NininUniverse?.audioEngine) {
      window.NininUniverse.audioEngine.setSceneAttenuation(0.85, 0.5);
    }
  };

  const playDoorway = ({ playSwell = true } = {}) => {
    clearTimers();
    active = true;
    safeSessionSet(SESSION_KEY, '1');

    if (REDUCED_MOTION()) {
      overlay.classList.remove('is-hidden', 'is-open');
      overlay.classList.add('is-opening');
      timers.push(
        window.setTimeout(() => {
          overlay.classList.add('is-leaving');
          timers.push(window.setTimeout(resetOverlay, 240));
        }, 280)
      );
      return;
    }

    document.body.style.overflow = 'hidden';
    overlay.classList.remove('is-hidden', 'is-opening', 'is-open', 'is-leaving');
    // Force reflow so doors always start fully closed before parting.
    void overlay.offsetWidth;
    skipBtn?.focus({ preventScroll: true });

    if (playSwell && window.NininUniverse?.audioEngine) {
      window.NininUniverse.audioEngine.setSceneAttenuation(0.95, 0.25);
      window.NininUniverse.audioEngine.playDoorwaySwell();
    }

    timers.push(window.setTimeout(() => overlay.classList.add('is-opening'), 140));
    timers.push(window.setTimeout(() => overlay.classList.add('is-open'), 1950));
    timers.push(window.setTimeout(() => overlay.classList.add('is-leaving'), 2200));
    timers.push(window.setTimeout(resetOverlay, 2820));
  };

  skipBtn?.addEventListener('click', resetOverlay);
  document.addEventListener('keydown', (e) => {
    if (active && e.key === 'Escape') resetOverlay();
  });

  // Always clear doorway overlay when restored from Android Chrome / Safari bfcache.
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) resetOverlay();
  });

  // Wire Replay Entrance buttons + Audio Dock replay trigger.
  const triggerReplay = () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    playDoorway({ playSwell: true });
  };
  document.querySelectorAll('[data-replay-entrance]').forEach((btn) => {
    btn.addEventListener('click', triggerReplay);
  });
  document.addEventListener('universe:replay-intro', triggerReplay);

  window.ActingStageEntry = {
    replay: triggerReplay,
    skip: resetOverlay,
  };

  const applyUniverse = (uv) => {
    const actingMeta = (uv?.registry?.worlds || []).find((w) => w.id === 'acting-direction');
    initStageBackground(actingMeta?.video || {});

    const handoff = safeSessionGet(HANDOFF_KEY);
    if (handoff === 'acting-direction') {
      safeSessionRemove(HANDOFF_KEY);
      // If user entered Home with sound enabled, re-unlock smoothly on next gesture if needed.
      const seenBefore = safeSessionGet(SESSION_KEY) === '1';
      if (!seenBefore) {
        playDoorway({ playSwell: true });
      } else {
        // Repeat visit from gateway: brief calm reveal (no blocking doors)
        uv.audioEngine?.setSceneAttenuation(0.85, 0.5);
      }
    } else {
      // Direct URL visit / refresh: never block content on entry.
      uv.audioEngine?.setSceneAttenuation(0.85, 0.5);
    }

    // If user previously enabled sound in the session, resume gracefully on first gesture
    // (respecting browser autoplay restrictions — never forces sound before interaction).
    if (uv?.audioEngine && !uv.audioEngine.muted && !uv.audioEngine.unlocked) {
      const unlockOnce = () => {
        if (!uv.audioEngine.muted && !uv.audioEngine.unlocked) {
          uv.audioEngine.unlock({ startMuted: false });
        }
        window.removeEventListener('pointerdown', unlockOnce);
        window.removeEventListener('keydown', unlockOnce);
      };
      window.addEventListener('pointerdown', unlockOnce, { once: true, passive: true });
      window.addEventListener('keydown', unlockOnce, { once: true });
    }
  };

  if (window.NininUniverse) {
    applyUniverse(window.NininUniverse);
  } else {
    document.addEventListener('universe:ready', (e) => applyUniverse(e.detail), { once: true });
    // Safety fallback if shell fails to load: still display crisp studio poster.
    window.setTimeout(() => {
      if (!window.NininUniverse) initStageBackground({});
    }, 1500);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initActingStage);
} else {
  initActingStage();
}
