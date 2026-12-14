import * as THREE from 'three';

export class LabelsOverlay {
  constructor(containerEl, svgEl, onSelect) {
    this.container = containerEl;
    this.svg = svgEl;
    this.onSelect = onSelect;
    this.elements = new Map();
    this.enabled = true;
    this.activeId = null;
    this._tempVec = new THREE.Vector3();
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    this.container.style.display = enabled ? 'block' : 'none';
    if (this.svg) this.svg.style.display = enabled ? 'block' : 'none';
  }

  setActiveId(id) {
    this.activeId = id;
    for (const el of this.elements.values()) {
      el.classList.toggle('active', el.dataset.id === id);
    }
  }

  _getSafeBounds(width, height) {
    const leftPanel = document.getElementById('controls-panel');
    const rightPanel = document.getElementById('info-panel');
    const tourBanner = document.getElementById('tour-banner');

    let minX = 24;
    let maxX = width - 24;
    if (width > 900) {
      if (leftPanel) minX = leftPanel.getBoundingClientRect().right + 16;
      if (rightPanel) maxX = rightPanel.getBoundingClientRect().left - 16;
    }

    const minY = 92;
    let maxY = height - 86;
    if (tourBanner && !tourBanner.hidden) {
      maxY = Math.min(maxY, tourBanner.getBoundingClientRect().top - 16);
    }
    return { minX, maxX, minY, maxY };
  }

  update(anchors, camera, width, height) {
    if (!this.enabled) return;

    const seenKeys = new Set();
    const visibleItems = [];
    const bounds = this._getSafeBounds(width, height);

    anchors.forEach((anchor, idx) => {
      const key = `${anchor.id}-${idx}`;
      seenKeys.add(key);

      let btn = this.elements.get(key);
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pin-label';
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.onSelect(anchor.id, anchor.type);
        });
        this.container.appendChild(btn);
        this.elements.set(key, btn);
      }

      btn.dataset.id = anchor.id;
      const html = `<span class="pin-swatch" style="background:${anchor.color}"></span><span>${anchor.text}</span>${
        anchor.sub ? `<span class="pin-sub">${anchor.sub}</span>` : ''
      }`;
      if (btn._lastHtml !== html) {
        btn.innerHTML = html;
        btn._lastHtml = html;
        btn._cachedW = 0;
      }
      btn.classList.toggle('active', anchor.id === this.activeId);

      // Project 3D anchor to 2D screen space
      this._tempVec.copy(anchor.position).project(camera);
      if (this._tempVec.z > 1) {
        btn.style.display = 'none';
        return;
      }

      const ax = (this._tempVec.x * 0.5 + 0.5) * width;
      const ay = (-this._tempVec.y * 0.5 + 0.5) * height;
      const offScreen = ax < 20 || ax > width - 20 || ay < 68 || ay > height - 56;
      if (offScreen) {
        btn.style.display = 'none';
        return;
      }

      btn.style.display = 'inline-flex';
      btn.classList.remove('dimmed');

      if (!btn._cachedW) {
        btn._cachedW = Math.max(115, btn.offsetWidth || 165);
        btn._cachedH = Math.max(26, btn.offsetHeight || 28);
      }

      const halfW = btn._cachedW / 2;
      const halfH = btn._cachedH / 2;

      // Initial placement clamped safely inside center viewport
      const clampedX = Math.max(bounds.minX + halfW, Math.min(bounds.maxX - halfW, ax));
      const clampedY = Math.max(bounds.minY + halfH, Math.min(bounds.maxY - halfH, ay));

      visibleItems.push({
        btn,
        color: anchor.color,
        ax,
        ay,
        x: clampedX,
        y: clampedY,
        halfW,
        halfH,
      });
    });

    // Iterative 2D bounding-box repulsion so NO two labels ever overlap!
    const padX = 8;
    const padY = 6;
    for (let iter = 0; iter < 8; iter++) {
      for (let i = 0; i < visibleItems.length; i++) {
        for (let j = i + 1; j < visibleItems.length; j++) {
          const a = visibleItems[i];
          const b = visibleItems[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const overlapX = a.halfW + b.halfW + padX - Math.abs(dx);
          const overlapY = a.halfH + b.halfH + padY - Math.abs(dy);

          if (overlapX > 0 && overlapY > 0) {
            // Prefer separating vertically (cleanest for scientific callouts)
            const pushY = (overlapY / 2 + 0.5) * (dy >= 0 ? 1 : -1);
            a.y -= pushY;
            b.y += pushY;

            // Keep inside vertical safe bounds
            a.y = Math.max(bounds.minY + a.halfH, Math.min(bounds.maxY - a.halfH, a.y));
            b.y = Math.max(bounds.minY + b.halfH, Math.min(bounds.maxY - b.halfH, b.y));
          }
        }
      }
    }

    // Apply transforms & draw crisp SVG leader lines where label moved from anchor
    let svgMarkup = '';
    for (const item of visibleItems) {
      item.btn.style.transform = `translate3d(${item.x.toFixed(1)}px, ${item.y.toFixed(1)}px, 0) translate(-50%, -50%)`;

      const dist = Math.hypot(item.x - item.ax, item.y - item.ay);
      if (dist > 14 && item.ax > bounds.minX - 40 && item.ax < bounds.maxX + 40) {
        svgMarkup += `<line class="leader-line" x1="${item.ax.toFixed(1)}" y1="${item.ay.toFixed(1)}" x2="${item.x.toFixed(1)}" y2="${item.y.toFixed(1)}" />`;
        svgMarkup += `<circle class="leader-dot" cx="${item.ax.toFixed(1)}" cy="${item.ay.toFixed(1)}" r="3.4" fill="${item.color}" />`;
      }
    }
    if (this.svg) {
      this.svg.innerHTML = svgMarkup;
    }

    // Clean up removed labels
    for (const [key, el] of this.elements.entries()) {
      if (!seenKeys.has(key)) {
        el.remove();
        this.elements.delete(key);
      }
    }
  }
}
