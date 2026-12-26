/**
 * Registry-driven portal transition orchestrator.
 * Respects prefers-reduced-motion automatically.
 */

const REDUCED_MOTION = () =>
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export class PortalTransitions {
  constructor() {
    this.veil = document.createElement('div');
    this.veil.className = 'uv-veil';
    this.veil.setAttribute('aria-hidden', 'true');
    this.label = document.createElement('div');
    this.label.className = 'uv-veil-label';
    this.veil.appendChild(this.label);
    document.body.appendChild(this.veil);
  }

  async enter(worldMeta = {}) {
    const style = REDUCED_MOTION() ? 'fade' : worldMeta.transition || 'fade';
    const bg = (worldMeta.palette && worldMeta.palette.bg) || '#090909';
    const accent = (worldMeta.palette && worldMeta.palette.accent) || '#f1d79b';
    this.veil.dataset.transition = style;
    this.veil.style.setProperty('--uv-veil-bg', bg);
    this.veil.style.setProperty('--uv-veil-accent', accent);
    this.label.textContent = worldMeta.title || 'The World of Ninin Anto';

    // Force style recalc before toggling active state
    void this.veil.offsetWidth;
    this.veil.classList.add('is-active');
    await wait(REDUCED_MOTION() ? 80 : 460);
  }

  async exit() {
    this.veil.classList.remove('is-active');
    await wait(REDUCED_MOTION() ? 80 : 420);
  }

  reset() {
    const prevTransition = this.veil.style.transition;
    const prevLabelTransition = this.label.style.transition;
    this.veil.style.transition = 'none';
    this.label.style.transition = 'none';
    this.veil.classList.remove('is-active');
    this.label.textContent = '';
    void this.veil.offsetWidth;
    this.veil.style.transition = prevTransition;
    this.label.style.transition = prevLabelTransition;
  }
}
