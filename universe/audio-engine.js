/**
 * Universe Audio Engine — 100% Original Procedural Web Audio Soundscapes
 * + plug-and-play trackUrl support + independent Narration channel ducking
 * (ready for Writer World — The Grand Library).
 */

const STORAGE_KEY = 'uv_audio_prefs_v1';

const PRESETS = {
  cosmos: {
    freqs: [146.83, 220.0, 293.66, 369.99, 440.0],
    wave: 'triangle',
    filterHz: 1180,
    noiseLevel: 0.028,
    noiseFilterHz: 860,
    lfoHz: 0.08,
  },
  cinema: {
    freqs: [110.0, 164.81, 220.0, 261.63],
    wave: 'sawtooth',
    filterHz: 640,
    noiseLevel: 0.018,
    noiseFilterHz: 480,
    lfoHz: 0.06,
  },
  reflection: {
    freqs: [196.0, 246.94, 293.66, 392.0],
    wave: 'triangle',
    filterHz: 960,
    noiseLevel: 0.045,
    noiseFilterHz: 1100,
    lfoHz: 0.09,
  },
  library: {
    freqs: [146.83, 220.0, 293.66, 329.63],
    wave: 'triangle',
    filterHz: 880,
    noiseLevel: 0.042,
    noiseFilterHz: 780,
    lfoHz: 0.07,
  },
  momentum: {
    freqs: [164.81, 246.94, 329.63, 440.0],
    wave: 'triangle',
    filterHz: 1120,
    noiseLevel: 0.018,
    noiseFilterHz: 720,
    lfoHz: 0.22,
  },
  studio: {
    freqs: [220.0, 293.66, 369.99, 440.0],
    wave: 'triangle',
    filterHz: 1320,
    noiseLevel: 0.022,
    noiseFilterHz: 1200,
    lfoHz: 0.14,
  },
  horizon: {
    freqs: [196.0, 261.63, 329.63, 392.0],
    wave: 'triangle',
    filterHz: 1150,
    noiseLevel: 0.028,
    noiseFilterHz: 880,
    lfoHz: 0.07,
  },
  chamber: {
    freqs: [146.83, 220.0, 293.66],
    wave: 'triangle',
    filterHz: 720,
    noiseLevel: 0.012,
    noiseFilterHz: 520,
    lfoHz: 0.05,
  },
  neural: {
    freqs: [185.0, 277.18, 369.99, 493.88],
    wave: 'triangle',
    filterHz: 1480,
    noiseLevel: 0.024,
    noiseFilterHz: 1500,
    lfoHz: 0.18,
  },
  gallery: {
    freqs: [261.63, 329.63, 392.0, 523.25],
    wave: 'triangle',
    filterHz: 1260,
    noiseLevel: 0.018,
    noiseFilterHz: 960,
    lfoHz: 0.1,
  },
  'cafe-frames': {
    freqs: [164.81, 207.65, 246.94, 329.63],
    wave: 'triangle',
    filterHz: 940,
    noiseLevel: 0.036,
    noiseFilterHz: 820,
    lfoHz: 0.11,
  },
};

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors (private browsing / restricted mode)
  }
}

function clamp01(value, fallback = 0.7) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(1, num));
}

export class UniverseAudioEngine {
  constructor() {
    const saved = loadPrefs();
    this.ctx = null;
    this.masterGain = null;
    this.ambientBus = null;
    this.sceneGain = null;
    this.duckGain = null;
    this.narrationBus = null;
    this.activeDeck = null;
    this.currentProfile = { preset: 'cosmos', label: 'Universe Entry', defaultGain: 0.4 };
    this.ambientVolume = clamp01(saved.ambientVolume, 0.7);
    this.narrationVolume = clamp01(saved.narrationVolume, 0.9);
    this.sceneAttenuation = 1;
    this.muted = saved.muted === true;
    this.unlocked = false;
    this.narrationActive = false;
    this.saveData = Boolean(navigator.connection && navigator.connection.saveData);
    this.listeners = new Set();

    document.addEventListener('visibilitychange', () => this.#handleVisibility());
    window.addEventListener('pageshow', () => this.#handlePageShow());
  }

  onChange(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  #emit() {
    const state = this.getState();
    this.listeners.forEach((cb) => cb(state));
  }

  getState() {
    return {
      unlocked: this.unlocked,
      muted: this.muted,
      playing: this.unlocked && !this.muted && !document.hidden,
      ambientVolume: this.ambientVolume,
      narrationVolume: this.narrationVolume,
      sceneAttenuation: this.sceneAttenuation,
      narrationActive: this.narrationActive,
      label: this.currentProfile.label || 'Atmosphere',
      preset: this.currentProfile.preset || 'cosmos',
      supportsNarration: Boolean(this.currentProfile.supportsNarration),
    };
  }

  #ensureContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 12;
    this.compressor.ratio.value = 3;
    this.compressor.attack.value = 0.015;
    this.compressor.release.value = 0.25;
    this.ambientBus = this.ctx.createGain();
    this.sceneGain = this.ctx.createGain();
    this.duckGain = this.ctx.createGain();
    this.narrationBus = this.ctx.createGain();

    this.ambientBus.connect(this.sceneGain);
    this.sceneGain.connect(this.duckGain);
    this.duckGain.connect(this.compressor);
    this.narrationBus.connect(this.compressor);
    this.compressor.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.masterGain.gain.value = this.muted ? 0 : 1;
    this.ambientBus.gain.value = this.ambientVolume;
    this.sceneGain.gain.value = this.sceneAttenuation;
    this.duckGain.gain.value = this.narrationActive ? 0.35 : 1;
    this.narrationBus.gain.value = this.narrationVolume;
    return true;
  }

  async unlock({ startMuted = false } = {}) {
    this.muted = Boolean(startMuted);
    this.#persist();
    if (!this.#ensureContext()) {
      this.#emit();
      return false;
    }
    try {
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      this.unlocked = true;
      if (this.muted) {
        this.#fadeGain(this.masterGain, 0, 0.2);
      } else {
        this.#fadeGain(this.masterGain, 1, 0.35);
        this.crossfadeTo(this.currentProfile, 0.8);
      }
    } catch {
      this.unlocked = false;
    }
    this.#emit();
    return this.unlocked;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this.#persist();
    if (!this.muted && !this.unlocked) {
      return this.unlock({ startMuted: false });
    }
    if (this.masterGain) {
      this.#fadeGain(this.masterGain, this.muted ? 0 : 1, 0.35);
      if (!this.muted && !this.activeDeck) {
        this.crossfadeTo(this.currentProfile, 0.9);
      }
    }
    this.#emit();
    return Promise.resolve(this.unlocked);
  }

  toggleMute() {
    if (!this.unlocked) {
      return this.unlock({ startMuted: false });
    }
    return this.setMuted(!this.muted);
  }

  setAmbientVolume(value) {
    this.ambientVolume = clamp01(value, this.ambientVolume);
    this.#persist();
    if (this.ambientBus) this.#fadeGain(this.ambientBus, this.ambientVolume, 0.15);
    this.#emit();
  }

  setNarrationVolume(value) {
    this.narrationVolume = clamp01(value, this.narrationVolume);
    this.#persist();
    if (this.narrationBus) this.#fadeGain(this.narrationBus, this.narrationVolume, 0.15);
    this.#emit();
  }

  /** Smoothly attenuate ambient sound for reading moments without altering user sliders or localStorage. */
  setSceneAttenuation(factor = 1, fadeSeconds = 1.2) {
    this.sceneAttenuation = clamp01(factor, 1);
    if (this.sceneGain) {
      this.#fadeGain(this.sceneGain, this.sceneAttenuation, fadeSeconds);
    }
    this.#emit();
  }

  /** Smoothly duck ambient music while audiobook narration or intimate reading mode is active. */
  setNarrationActive(active) {
    this.narrationActive = Boolean(active);
    if (this.duckGain) {
      this.#fadeGain(this.duckGain, this.narrationActive ? 0.32 : 1, 0.7);
    }
    this.#emit();
  }

  /** Expose narration bus so Writer World's audiobook player can route audio independently. */
  getNarrationDestination() {
    this.#ensureContext();
    return this.narrationBus;
  }

  crossfadeTo(profile, fadeSeconds = 1.2) {
    if (!profile) return;
    this.currentProfile = {
      preset: profile.preset || 'cosmos',
      label: profile.label || 'Atmosphere',
      defaultGain: clamp01(profile.defaultGain, 0.4),
      trackUrl: profile.trackUrl || null,
      supportsNarration: Boolean(profile.supportsNarration),
    };

    if (!this.unlocked || !this.ctx || !this.ambientBus) {
      this.#emit();
      return;
    }

    const prevDeck = this.activeDeck;
    if (prevDeck) {
      this.#stopDeck(prevDeck, fadeSeconds);
    }

    // Use licensed/original external track when supplied and Data Saver is off
    if (this.currentProfile.trackUrl && !this.saveData) {
      this.activeDeck = this.#startTrackDeck(this.currentProfile, fadeSeconds);
    } else {
      this.activeDeck = this.#startSynthDeck(this.currentProfile, fadeSeconds);
    }
    this.#emit();
  }

  #startSynthDeck(profile, fadeSeconds) {
    const preset = PRESETS[profile.preset] || PRESETS.cosmos;
    const now = this.ctx.currentTime;
    const deckGain = this.ctx.createGain();
    deckGain.gain.setValueAtTime(0.0001, now);
    deckGain.gain.exponentialRampToValueAtTime(
      Math.min(0.85, Math.max(0.12, profile.defaultGain * 1.55)),
      now + Math.max(0.2, fadeSeconds)
    );

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = preset.filterHz;
    filter.Q.value = 0.7;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = preset.lfoHz;
    lfoGain.gain.value = preset.filterHz * 0.2;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start(now);

    const nodes = [lfo];
    preset.freqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const voiceGain = this.ctx.createGain();
      osc.type = preset.wave;
      osc.frequency.value = freq;
      osc.detune.value = (idx % 2 === 0 ? -1 : 1) * (3 + idx * 1.5);
      voiceGain.gain.value = 0.44 / preset.freqs.length;
      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start(now);
      nodes.push(osc);
    });

    // Subtle procedural room / rain / hearth noise texture
    if (preset.noiseLevel > 0) {
      const noise = this.#createNoiseSource(preset.noiseFilterHz, preset.noiseLevel);
      if (noise) {
        noise.source.connect(noise.filter);
        noise.filter.connect(noise.gain);
        noise.gain.connect(deckGain);
        noise.source.start(now);
        nodes.push(noise.source);
      }
    }

    filter.connect(deckGain);
    deckGain.connect(this.ambientBus);

    return { type: 'synth', gain: deckGain, nodes };
  }

  #startTrackDeck(profile, fadeSeconds) {
    const audioEl = new Audio(profile.trackUrl);
    audioEl.loop = true;
    audioEl.crossOrigin = 'anonymous';
    audioEl.preload = 'none';

    const source = this.ctx.createMediaElementSource(audioEl);
    const deckGain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    deckGain.gain.setValueAtTime(0.0001, now);
    source.connect(deckGain);
    deckGain.connect(this.ambientBus);

    audioEl
      .play()
      .then(() => {
        this.#fadeGain(deckGain, Math.min(0.92, profile.defaultGain * 1.45), fadeSeconds);
      })
      .catch(() => {
        // Fallback to procedural soundscape if external track fails
        this.activeDeck = this.#startSynthDeck(profile, fadeSeconds);
      });

    return { type: 'track', gain: deckGain, audioEl };
  }

  /** Smoothly fade out audio before a multi-page navigation so transitions never click or overlap. */
  fadeOutForNavigation(durationMs = 420) {
    if (!this.masterGain || !this.ctx || !this.unlocked || this.muted) {
      return Promise.resolve();
    }
    const seconds = Math.max(0.08, durationMs / 1000);
    this.#fadeGain(this.masterGain, 0, seconds);
    return new Promise((resolve) => window.setTimeout(resolve, durationMs));
  }

  /** Soft, refined one-shot soundstage doorway swell (strictly honors unlocked & muted state). */
  playDoorwaySwell() {
    if (!this.ctx || !this.unlocked || this.muted || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const dur = 1.45;
      const noise = this.#createNoiseSource(920, 0.16);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.55);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      if (noise) {
        noise.filter.frequency.setValueAtTime(320, now);
        noise.filter.frequency.exponentialRampToValueAtTime(1600, now + 0.65);
        noise.filter.frequency.exponentialRampToValueAtTime(280, now + dur);
        noise.source.connect(noise.filter);
        noise.filter.connect(noise.gain);
        noise.gain.connect(gain);
        noise.source.start(now);
        noise.source.stop(now + dur + 0.05);
      }

      const tone = this.ctx.createOscillator();
      const toneGain = this.ctx.createGain();
      tone.type = 'triangle';
      tone.frequency.setValueAtTime(146.83, now);
      tone.frequency.exponentialRampToValueAtTime(220.0, now + dur);
      toneGain.gain.setValueAtTime(0.0001, now);
      toneGain.gain.exponentialRampToValueAtTime(0.11, now + 0.45);
      toneGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      tone.connect(toneGain);
      toneGain.connect(gain);
      tone.start(now);
      tone.stop(now + dur + 0.05);

      gain.connect(this.ambientBus || this.masterGain);
    } catch {
      // Ignore Web Audio scheduling errors
    }
  }

  #createNoiseSource(filterHz, level) {
    try {
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.03 * white) / 1.03;
        last = data[i];
        data[i] *= 1.8;
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterHz;
      const gain = this.ctx.createGain();
      gain.gain.value = level;
      return { source, filter, gain };
    } catch {
      return null;
    }
  }

  #stopDeck(deck, fadeSeconds) {
    if (!deck || !this.ctx) return;
    const now = this.ctx.currentTime;
    const stopAt = now + Math.max(0.15, fadeSeconds) + 0.1;
    try {
      deck.gain.gain.cancelScheduledValues(now);
      deck.gain.gain.setValueAtTime(Math.max(0.0001, deck.gain.gain.value), now);
      deck.gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.15, fadeSeconds));
    } catch {
      // Ignore Web Audio scheduling errors
    }

    window.setTimeout(() => {
      if (deck.type === 'synth' && deck.nodes) {
        deck.nodes.forEach((n) => {
          try {
            n.stop();
            n.disconnect();
          } catch {
            // Already stopped
          }
        });
      }
      if (deck.type === 'track' && deck.audioEl) {
        deck.audioEl.pause();
        deck.audioEl.src = '';
      }
      try {
        deck.gain.disconnect();
      } catch {
        // Ignore
      }
    }, Math.ceil((stopAt - now) * 1000) + 50);
  }

  #fadeGain(gainNode, target, seconds) {
    if (!gainNode || !this.ctx) return;
    const now = this.ctx.currentTime;
    gainNode.gain.cancelScheduledValues(now);
    gainNode.gain.setValueAtTime(gainNode.gain.value, now);
    gainNode.gain.linearRampToValueAtTime(target, now + Math.max(0.05, seconds));
  }

  #handleVisibility() {
    if (!this.ctx || !this.unlocked) return;
    if (document.hidden) {
      this.ctx.suspend().catch(() => {});
    } else if (!this.muted) {
      this.ctx.resume().catch(() => {});
    }
    this.#emit();
  }

  #handlePageShow() {
    if (!this.ctx || !this.unlocked || this.muted) return;
    if (this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.activeDeck) {
      this.crossfadeTo(this.currentProfile, 0.8);
    }
    this.#emit();
  }

  #persist() {
    savePrefs({
      ambientVolume: this.ambientVolume,
      narrationVolume: this.narrationVolume,
      muted: this.muted,
    });
  }
}
