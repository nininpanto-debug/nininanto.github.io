/**
 * Universe Audio Engine — 100% Original Procedural Web Audio Soundscapes
 * + plug-and-play trackUrl support + independent Narration channel ducking
 * (ready for Writer World — The Grand Library).
 */

const STORAGE_KEY = 'uv_audio_prefs_v1';

const PRESETS = {
  cosmos: {
    freqs: [110, 164.81, 220, 329.63],
    wave: 'sine',
    filterHz: 520,
    noiseLevel: 0.018,
    noiseFilterHz: 320,
    lfoHz: 0.08,
  },
  cinema: {
    freqs: [73.42, 110, 146.83, 220],
    wave: 'sawtooth',
    filterHz: 290,
    noiseLevel: 0.012,
    noiseFilterHz: 180,
    lfoHz: 0.06,
  },
  reflection: {
    freqs: [130.81, 196.0, 246.94, 329.63],
    wave: 'triangle',
    filterHz: 460,
    noiseLevel: 0.048,
    noiseFilterHz: 950,
    lfoHz: 0.09,
  },
  library: {
    freqs: [98.0, 146.83, 196.0, 246.94],
    wave: 'triangle',
    filterHz: 400,
    noiseLevel: 0.036,
    noiseFilterHz: 540,
    lfoHz: 0.07,
  },
  momentum: {
    freqs: [110, 164.81, 246.94],
    wave: 'triangle',
    filterHz: 600,
    noiseLevel: 0.014,
    noiseFilterHz: 420,
    lfoHz: 0.22,
  },
  studio: {
    freqs: [146.83, 220, 293.66, 369.99],
    wave: 'sine',
    filterHz: 780,
    noiseLevel: 0.02,
    noiseFilterHz: 1100,
    lfoHz: 0.14,
  },
  horizon: {
    freqs: [130.81, 196.0, 261.63, 392.0],
    wave: 'sine',
    filterHz: 620,
    noiseLevel: 0.026,
    noiseFilterHz: 680,
    lfoHz: 0.07,
  },
  chamber: {
    freqs: [98.0, 146.83, 220],
    wave: 'sine',
    filterHz: 340,
    noiseLevel: 0.008,
    noiseFilterHz: 260,
    lfoHz: 0.05,
  },
  neural: {
    freqs: [123.47, 185.0, 277.18, 369.99],
    wave: 'sine',
    filterHz: 880,
    noiseLevel: 0.022,
    noiseFilterHz: 1400,
    lfoHz: 0.18,
  },
  gallery: {
    freqs: [174.61, 261.63, 329.63, 440],
    wave: 'sine',
    filterHz: 740,
    noiseLevel: 0.015,
    noiseFilterHz: 820,
    lfoHz: 0.1,
  },
  'cafe-frames': {
    freqs: [110, 138.59, 164.81, 220],
    wave: 'triangle',
    filterHz: 480,
    noiseLevel: 0.032,
    noiseFilterHz: 620,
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
    this.ambientBus = this.ctx.createGain();
    this.sceneGain = this.ctx.createGain();
    this.duckGain = this.ctx.createGain();
    this.narrationBus = this.ctx.createGain();

    this.ambientBus.connect(this.sceneGain);
    this.sceneGain.connect(this.duckGain);
    this.duckGain.connect(this.masterGain);
    this.narrationBus.connect(this.masterGain);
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
      if (!this.muted) {
        this.#fadeGain(this.masterGain, 1, 0.45);
        this.crossfadeTo(this.currentProfile, 1.0);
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
      Math.max(0.001, profile.defaultGain * 0.45),
      now + Math.max(0.2, fadeSeconds)
    );

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = preset.filterHz;
    filter.Q.value = 0.7;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = preset.lfoHz;
    lfoGain.gain.value = preset.filterHz * 0.24;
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
      voiceGain.gain.value = 0.22 / preset.freqs.length;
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
    audioEl.preload = 'auto';

    const source = this.ctx.createMediaElementSource(audioEl);
    const deckGain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    deckGain.gain.setValueAtTime(0.0001, now);
    source.connect(deckGain);
    deckGain.connect(this.ambientBus);

    audioEl
      .play()
      .then(() => {
        this.#fadeGain(deckGain, profile.defaultGain, fadeSeconds);
      })
      .catch(() => {
        // Fallback to procedural soundscape if external track fails
        this.activeDeck = this.#startSynthDeck(profile, fadeSeconds);
      });

    return { type: 'track', gain: deckGain, audioEl };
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

  #persist() {
    savePrefs({
      ambientVolume: this.ambientVolume,
      narrationVolume: this.narrationVolume,
      muted: this.muted,
    });
  }
}
