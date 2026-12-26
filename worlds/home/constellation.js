/**
 * Optional Dynamic Constellation / Orbital Map Module
 * Adapts mathematically to any number of registered worlds (zero hardcoded counts).
 * Desktop/Tablet (>=680px): concentric elliptical SVG orbits around real portrait.
 * Mobile (<680px): graceful vertical curved orbital spine.
 */

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[ch];
  });
}

function computePositions(worlds) {
  const n = worlds.length;
  if (n === 0) return [];
  // Inner ring holds up to 6 nodes nicely; remaining expand outward automatically
  const ringCapacities = [];
  let remaining = n;
  let ringIdx = 0;
  while (remaining > 0) {
    const cap = ringIdx === 0 ? Math.min(remaining, 6) : Math.min(remaining, 8 + ringIdx * 2);
    ringCapacities.push(cap);
    remaining -= cap;
    ringIdx += 1;
  }

  const totalRings = ringCapacities.length;
  const positioned = [];
  let cursor = 0;
  ringCapacities.forEach((count, r) => {
    const t = totalRings === 1 ? 0.85 : 0.56 + (r / (totalRings - 1)) * 0.36;
    const rx = 43 * t;
    const ry = 42 * t;
    const angleOffset = r % 2 === 0 ? -Math.PI / 2 : -Math.PI / 2 + Math.PI / count;
    for (let i = 0; i < count; i += 1) {
      const angle = angleOffset + (i / count) * Math.PI * 2;
      const x = 50 + rx * Math.cos(angle);
      const y = 50 + ry * Math.sin(angle);
      positioned.push({ world: worlds[cursor], x, y, rx, ry, ring: r });
      cursor += 1;
    }
  });
  return positioned;
}

export function renderConstellation(container, { registry, onSelectWorld, onEnterWorld, onPreviewMood }) {
  const worlds = registry.worlds || [];
  const domainMap = new Map((registry.domains || []).map((d) => [d.id, d.label]));
  const positioned = computePositions(worlds);
  const portraitWebp = registry.universe?.portraits?.primary || 'assets/optimized/portraits/about.webp';
  const portraitFallback = registry.universe?.portraits?.primaryFallback || 'assets/images/about.jpg';

  const uniqueRings = [];
  const seen = new Set();
  positioned.forEach((p) => {
    if (!seen.has(p.ring)) {
      seen.add(p.ring);
      uniqueRings.push({ rx: p.rx, ry: p.ry });
    }
  });

  container.innerHTML = `
    <div class="na-constellation-canvas" role="group" aria-label="Interactive orbital map of worlds">
      <svg class="na-constellation-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        ${uniqueRings
          .map(
            (ring) =>
              `<ellipse class="na-constellation-orbit" cx="50" cy="50" rx="${ring.rx}" ry="${ring.ry}" />`
          )
          .join('')}
        ${positioned
          .map(
            (p) =>
              `<line class="na-constellation-thread" data-thread-id="${escapeHtml(p.world.id)}" data-domain="${escapeHtml(p.world.domain)}" x1="50" y1="50" x2="${p.x.toFixed(2)}" y2="${p.y.toFixed(2)}" />`
          )
          .join('')}
      </svg>
      <div class="na-nucleus" title="Ninin Anto">
        <picture>
          <source srcset="${escapeHtml(portraitWebp)}" type="image/webp">
          <img src="${escapeHtml(portraitFallback)}" alt="Ninin Anto at the center of the constellation">
        </picture>
      </div>
      ${positioned
        .map((p) => {
          const color = p.world.palette?.accent || '#d6b46a';
          return `<button type="button" class="na-node" data-node-id="${escapeHtml(p.world.id)}" style="left:${p.x.toFixed(2)}%;top:${p.y.toFixed(2)}%;--node-color:${escapeHtml(color)};" aria-label="${escapeHtml(p.world.title)} — ${escapeHtml(domainMap.get(p.world.domain) || p.world.domain)}">${escapeHtml(p.world.title)}</button>`;
        })
        .join('')}
    </div>
    <div class="na-orbital-spine" aria-label="Worlds orbital list">
      ${worlds
        .map((w) => {
          const color = w.palette?.accent || '#d6b46a';
          return `<button type="button" class="na-spine-item" data-node-id="${escapeHtml(w.id)}" style="--node-color:${escapeHtml(color)};">
            <small>${escapeHtml(domainMap.get(w.domain) || w.domain)}</small>
            <strong>${escapeHtml(w.title)}</strong>
            <span>${escapeHtml(w.cardDescription || w.tagline || '')}</span>
          </button>`;
        })
        .join('')}
    </div>
    <div class="na-node-preview" id="na-node-preview" hidden aria-live="polite">
      <div class="na-node-preview-info">
        <small id="na-np-domain"></small>
        <strong id="na-np-title"></strong>
        <p id="na-np-tagline"></p>
      </div>
      <div class="na-node-preview-actions">
        <button type="button" class="na-btn" id="na-np-mood">♪ Preview Sound</button>
        <button type="button" class="na-btn na-btn-primary" id="na-np-open">Explore →</button>
      </div>
    </div>
  `;

  const preview = container.querySelector('#na-node-preview');
  const npDomain = container.querySelector('#na-np-domain');
  const npTitle = container.querySelector('#na-np-title');
  const npTagline = container.querySelector('#na-np-tagline');
  const npMood = container.querySelector('#na-np-mood');
  const npOpen = container.querySelector('#na-np-open');
  const threads = container.querySelectorAll('.na-constellation-thread');
  const buttons = container.querySelectorAll('[data-node-id]');

  let selectedWorld = null;

  const lightDomain = (world) => {
    const color = world?.palette?.accent || '#d6b46a';
    threads.forEach((line) => {
      const same = world && (line.dataset.threadId === world.id || line.dataset.domain === world.domain);
      line.classList.toggle('is-lit', Boolean(same));
      if (same) line.style.setProperty('--lit-color', color);
    });
  };

  const select = (world) => {
    selectedWorld = world;
    buttons.forEach((btn) => btn.classList.toggle('is-selected', btn.dataset.nodeId === world.id));
    lightDomain(world);
    const statusLabel =
      world.status === 'live'
        ? 'Open Now'
        : world.status === 'in-progress'
          ? 'Being Refined'
          : 'In Development';
    npDomain.textContent = `${domainMap.get(world.domain) || world.domain} · ${statusLabel}`;
    npTitle.textContent = world.title;
    npTagline.textContent = world.cardDescription || world.tagline || '';
    npOpen.textContent = world.status === 'live' ? 'Enter World →' : 'View Preview →';
    preview.hidden = false;
    if (typeof onSelectWorld === 'function') onSelectWorld(world);
  };

  buttons.forEach((btn) => {
    const world = worlds.find((w) => w.id === btn.dataset.nodeId);
    if (!world) return;
    btn.addEventListener('mouseenter', () => lightDomain(world));
    btn.addEventListener('mouseleave', () => lightDomain(selectedWorld));
    btn.addEventListener('click', () => select(world));
  });

  npMood.addEventListener('click', () => {
    if (selectedWorld && typeof onPreviewMood === 'function') onPreviewMood(selectedWorld);
  });

  npOpen.addEventListener('click', () => {
    if (selectedWorld && typeof onEnterWorld === 'function') onEnterWorld(selectedWorld);
  });

  return {
    clearSelection: () => {
      selectedWorld = null;
      preview.hidden = true;
      lightDomain(null);
      buttons.forEach((b) => b.classList.remove('is-selected'));
    },
  };
}
