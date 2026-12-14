import {
  EARTH_LAYERS,
  IMPACT_FEATURES,
  MLA_SOURCES,
  TECTONIC_FEATURES,
  TOUR_STEPS,
} from '../data/earthData.js';

function syncSliderCSS(slider) {
  slider.style.setProperty('--attr-min', slider.min || '0');
  slider.style.setProperty('--attr-max', slider.max || '100');
  slider.style.setProperty('--control-value', slider.value);
}

export class HudController {
  constructor(callbacks) {
    this.cb = callbacks;
    this.currentScene = 'earth';
    this.tourIndex = -1;

    this._bindTabs();
    this._bindEarthControls();
    this._bindImpactControls();
    this._bindRightPanel();
    this._bindTour();
    this._bindCameraToolbar();
    this._renderLegend();
    this._renderSources();
    this.showInspector('mantle', 'layer');
  }

  _bindTabs() {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const scene = btn.dataset.scene;
        this.setSceneUI(scene);
        this.cb.onSceneChange(scene);
      });
    });

    const leftPanel = document.getElementById('controls-panel');
    document.getElementById('btn-collapse-left').addEventListener('click', () => {
      leftPanel.classList.toggle('collapsed');
    });

    const rightPanel = document.getElementById('info-panel');
    document.getElementById('btn-collapse-right').addEventListener('click', () => {
      rightPanel.classList.toggle('collapsed');
    });
  }

  setSceneUI(scene) {
    this.currentScene = scene;
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const isAct = btn.dataset.scene === scene;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });

    document.getElementById('earth-controls').hidden = scene !== 'earth';
    document.getElementById('impact-controls').hidden = scene !== 'impact';
    document.getElementById('controls-title').textContent =
      scene === 'earth' ? 'Earth Model Controls' : 'Human Impact Controls';

    if (scene === 'earth') {
      this.showInspector('mantle', 'layer');
    } else {
      this.showInspector('subsidence', 'impact');
    }
  }

  _bindEarthControls() {
    // Explode / Disassemble slider
    this.explodeSlider = document.getElementById('explode-slider');
    this.explodeOutput = document.getElementById('explode-value');
    const explodeButtons = document.querySelectorAll('[data-explode]');

    const applyExplode = (val) => {
      this.explodeSlider.value = String(val);
      this.explodeOutput.textContent = `${val}%`;
      this.explodeSlider.setAttribute(
        'aria-valuetext',
        val === 0 ? '0% fully assembled' : `${val}% disassembled`
      );
      syncSliderCSS(this.explodeSlider);
      explodeButtons.forEach((b) =>
        b.classList.toggle('active', Number(b.dataset.explode) === Number(val))
      );
      this.cb.onExplode(val / 100);
    };

    syncSliderCSS(this.explodeSlider);
    this.explodeSlider.addEventListener('input', () => {
      applyExplode(Number(this.explodeSlider.value));
    });
    explodeButtons.forEach((btn) => {
      btn.addEventListener('click', () => applyExplode(Number(btn.dataset.explode)));
    });
    this._applyExplode = applyExplode;

    // Cutaway selector
    const cutBtns = document.querySelectorAll('[data-cutaway]');
    cutBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.cutaway;
        this.setCutawayUI(mode);
        this.cb.onCutaway(mode);
      });
    });

    // Classification (Chemical vs Mechanical)
    const classBtns = document.querySelectorAll('[data-classification]');
    classBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.classification;
        this.setClassificationUI(mode);
        this.cb.onClassification(mode);
      });
    });

    // Process toggles
    this.toggleConvection = document.getElementById('toggle-convection');
    this.toggleTectonics = document.getElementById('toggle-tectonics');
    this.toggleMagnetic = document.getElementById('toggle-magnetic');
    this.toggleLabels = document.getElementById('toggle-labels');

    const emitProcesses = () => {
      this.cb.onProcesses({
        convection: this.toggleConvection.checked,
        tectonics: this.toggleTectonics.checked,
        magnetic: this.toggleMagnetic.checked,
        labels: this.toggleLabels.checked,
      });
    };
    this.toggleConvection.addEventListener('change', emitProcesses);
    this.toggleTectonics.addEventListener('change', emitProcesses);
    this.toggleMagnetic.addEventListener('change', emitProcesses);
    this.toggleLabels.addEventListener('change', emitProcesses);

    // Quick Focus Layer Chips
    const listEl = document.getElementById('layer-focus-list');
    const order = ['crust', 'lithosphere', 'asthenosphere', 'mantle', 'outerCore', 'innerCore'];
    for (const id of order) {
      const layer = EARTH_LAYERS[id];
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'layer-chip';
      chip.dataset.layerChip = id;
      chip.innerHTML = `<span class="layer-swatch" style="background:${layer.color}"></span><span>${layer.shortName}</span>`;
      chip.addEventListener('click', () => {
        this.cb.onInspect(id, 'layer', true);
      });
      listEl.appendChild(chip);
    }
  }

  setCutawayUI(mode) {
    document.querySelectorAll('[data-cutaway]').forEach((b) => {
      b.classList.toggle('active', b.dataset.cutaway === mode);
    });
  }

  setClassificationUI(mode) {
    document.querySelectorAll('[data-classification]').forEach((b) => {
      b.classList.toggle('active', b.dataset.classification === mode);
    });
    const note = document.getElementById('classification-note');
    note.textContent =
      mode === 'chemical'
        ? 'Shows composition: Crust (1%), Mantle (84%), Outer & Inner Core (15%).'
        : 'Shows physical behavior: Rigid Lithosphere (tectonic plates) over soft Asthenosphere.';
  }

  _bindImpactControls() {
    this.pumpingSlider = document.getElementById('pumping-slider');
    this.pumpingOutput = document.getElementById('pumping-value');
    this.miningSlider = document.getElementById('mining-slider');
    this.miningOutput = document.getElementById('mining-value');
    this.toggleRecharge = document.getElementById('toggle-recharge');
    this.toggleReclamation = document.getElementById('toggle-reclamation');
    this.toggleRecycling = document.getElementById('toggle-recycling');
    this.toggleImpactLabels = document.getElementById('toggle-impact-labels');

    syncSliderCSS(this.pumpingSlider);
    syncSliderCSS(this.miningSlider);

    const emitImpact = () => {
      const pumping = Number(this.pumpingSlider.value);
      const mining = Number(this.miningSlider.value);
      this.pumpingOutput.textContent = `${pumping}%`;
      this.miningOutput.textContent = `${mining}%`;
      this.pumpingSlider.setAttribute('aria-valuetext', `${pumping}% groundwater pumping`);
      this.miningSlider.setAttribute('aria-valuetext', `${mining}% mining intensity`);
      syncSliderCSS(this.pumpingSlider);
      syncSliderCSS(this.miningSlider);

      this.cb.onImpactChange({
        pumping,
        mining,
        recharge: this.toggleRecharge.checked,
        reclamation: this.toggleReclamation.checked,
        recycling: this.toggleRecycling.checked,
        labels: this.toggleImpactLabels.checked,
      });
    };

    this.pumpingSlider.addEventListener('input', () => {
      this._clearPresetActive();
      emitImpact();
    });
    this.miningSlider.addEventListener('input', () => {
      this._clearPresetActive();
      emitImpact();
    });
    this.toggleRecharge.addEventListener('change', () => {
      this._clearPresetActive();
      emitImpact();
      if (this.toggleRecharge.checked) this.showInspector('aquiferRecharge', 'impact');
    });
    this.toggleReclamation.addEventListener('change', () => {
      this._clearPresetActive();
      emitImpact();
      if (this.toggleReclamation.checked) this.showInspector('reclamation', 'impact');
    });
    this.toggleRecycling.addEventListener('change', () => {
      this._clearPresetActive();
      emitImpact();
    });
    this.toggleImpactLabels.addEventListener('change', emitImpact);

    const applyPreset = (id, state) => {
      this._clearPresetActive();
      document.getElementById(id).classList.add('active');
      this.setImpactUI(state);
      emitImpact();
    };

    document.getElementById('preset-natural').addEventListener('click', () =>
      applyPreset('preset-natural', {
        pumping: 10,
        mining: 0,
        recharge: false,
        reclamation: false,
        recycling: false,
      })
    );
    document.getElementById('preset-disrupted').addEventListener('click', () =>
      applyPreset('preset-disrupted', {
        pumping: 80,
        mining: 80,
        recharge: false,
        reclamation: false,
        recycling: false,
      })
    );
    document.getElementById('preset-restored').addEventListener('click', () =>
      applyPreset('preset-restored', {
        pumping: 35,
        mining: 30,
        recharge: true,
        reclamation: true,
        recycling: true,
      })
    );
  }

  _clearPresetActive() {
    ['preset-natural', 'preset-disrupted', 'preset-restored'].forEach((id) => {
      document.getElementById(id).classList.remove('active');
    });
  }

  setImpactUI(state) {
    this.pumpingSlider.value = String(state.pumping);
    this.miningSlider.value = String(state.mining);
    this.pumpingOutput.textContent = `${state.pumping}%`;
    this.miningOutput.textContent = `${state.mining}%`;
    syncSliderCSS(this.pumpingSlider);
    syncSliderCSS(this.miningSlider);
    this.toggleRecharge.checked = Boolean(state.recharge);
    this.toggleReclamation.checked = Boolean(state.reclamation);
    this.toggleRecycling.checked = Boolean(state.recycling);
  }

  updateImpactMetrics(m) {
    const subEl = document.getElementById('metric-subsidence');
    subEl.textContent = m.subsidenceFt > 0.2 ? `-${m.subsidenceFt} ft` : '0.0 ft';
    subEl.className = `metric-val ${m.subsidenceFt > 5 ? 'danger' : m.subsidenceFt > 2 ? 'warn' : 'good'}`;

    const phEl = document.getElementById('metric-ph');
    phEl.textContent = `${m.streamPH} pH`;
    phEl.className = `metric-val ${m.streamPH < 5.0 ? 'danger' : m.streamPH < 6.2 ? 'warn' : 'good'}`;

    const presEl = document.getElementById('metric-pressure');
    presEl.textContent = `${m.aquiferPressure}%`;
    presEl.className = `metric-val ${m.aquiferPressure < 45 ? 'danger' : m.aquiferPressure < 70 ? 'warn' : 'good'}`;

    const bioEl = document.getElementById('metric-biodiversity');
    bioEl.textContent = `${m.biodiversity}%`;
    bioEl.className = `metric-val ${m.biodiversity < 55 ? 'danger' : m.biodiversity < 78 ? 'warn' : 'good'}`;
  }

  _bindRightPanel() {
    const tabs = document.querySelectorAll('.panel-tab');
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        this.setInfoTab(tab.dataset.infoTab);
      });
    });
  }

  setInfoTab(tabName) {
    document.querySelectorAll('.panel-tab').forEach((t) => {
      const act = t.dataset.infoTab === tabName;
      t.classList.toggle('active', act);
      t.setAttribute('aria-selected', String(act));
    });
    document.getElementById('tab-pane-inspector').hidden = tabName !== 'inspector';
    document.getElementById('tab-pane-legend').hidden = tabName !== 'legend';
    document.getElementById('tab-pane-sources').hidden = tabName !== 'sources';
  }

  showInspector(id, type) {
    const pane = document.getElementById('tab-pane-inspector');
    this.setInfoTab('inspector');

    document.querySelectorAll('.layer-chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.layerChip === id);
    });

    if (type === 'layer' && EARTH_LAYERS[id]) {
      const d = EARTH_LAYERS[id];
      pane.innerHTML = `
        <div class="info-kicker">${d.classification === 'chemical' ? 'Chemical Layer' : 'Mechanical Layer'}</div>
        <div class="info-header">
          <span class="info-color-pill" style="background:${d.color}"></span>
          <h3 class="info-title">${d.name}</h3>
        </div>
        <div class="stat-pills">
          <div class="stat-pill"><span>Thickness</span><strong>${d.thickness}</strong></div>
          <div class="stat-pill"><span>Volume / Zone</span><strong>${d.volume}</strong></div>
          <div class="stat-pill"><span>Physical State</span><strong>${d.state}</strong></div>
          <div class="stat-pill"><span>Composition</span><strong>${d.composition}</strong></div>
        </div>
        <p class="info-text">${d.summary}</p>
        <div class="info-box">
          <h4>Key Process</h4>
          <p>${d.process}</p>
        </div>
        <div class="info-box solution">
          <h4>Earth Systems Connection</h4>
          <p>${d.systemLink}</p>
        </div>
      `;
    } else if (type === 'tectonic' && TECTONIC_FEATURES[id]) {
      const d = TECTONIC_FEATURES[id];
      pane.innerHTML = `
        <div class="info-kicker">${d.kicker}</div>
        <div class="info-header">
          <span class="info-color-pill" style="background:${d.color}"></span>
          <h3 class="info-title">${d.name}</h3>
        </div>
        <div class="stat-pills">
          ${d.stats.map((s) => `<div class="stat-pill"><span>${s.label}</span><strong>${s.value}</strong></div>`).join('')}
        </div>
        <p class="info-text">${d.summary}</p>
        <div class="info-box">
          <h4>How It Works</h4>
          <p>${d.process}</p>
        </div>
        <div class="info-box solution">
          <h4>System Link</h4>
          <p>${d.systemLink}</p>
        </div>
      `;
    } else if (type === 'impact' && IMPACT_FEATURES[id]) {
      const d = IMPACT_FEATURES[id];
      const isSol = id === 'aquiferRecharge' || id === 'reclamation';
      pane.innerHTML = `
        <div class="info-kicker">${d.kicker}</div>
        <div class="info-header">
          <span class="info-color-pill" style="background:${d.color}"></span>
          <h3 class="info-title">${d.name}</h3>
        </div>
        <div class="stat-pills">
          ${d.stats.map((s) => `<div class="stat-pill"><span>${s.label}</span><strong>${s.value}</strong></div>`).join('')}
        </div>
        <p class="info-text">${d.summary}</p>
        <div class="info-box ${isSol ? 'solution' : 'warning'}">
          <h4>${isSol ? 'How This Strategy Helps' : 'Cause-and-Effect Chain'}</h4>
          <div class="chain-steps">
            ${d.chain
              .map(
                (step) =>
                  `<div class="chain-step"><span class="chain-arrow" aria-hidden="true">→</span><span>${step}</span></div>`
              )
              .join('')}
          </div>
        </div>
        <div class="info-box solution">
          <h4>Documented Outcome</h4>
          <p>${d.solution}</p>
        </div>
      `;
    }
  }

  _renderLegend() {
    const pane = document.getElementById('tab-pane-legend');
    const layersOrder = ['crust', 'lithosphere', 'asthenosphere', 'mantle', 'outerCore', 'innerCore'];

    pane.innerHTML = `
      <div class="legend-section">
        <h3>Earth Layers Key (Click to Inspect)</h3>
        ${layersOrder
          .map((id) => {
            const l = EARTH_LAYERS[id];
            return `
              <div class="legend-row clickable" data-legend-id="${id}" data-legend-type="layer" role="button" tabindex="0">
                <span class="legend-swatch" style="background:${l.color}"></span>
                <div class="legend-content">
                  <strong>${l.name}</strong>
                  <span>${l.thickness} · ${l.state} · ${l.volume}</span>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>

      <div class="legend-section">
        <h3>Plate Boundaries &amp; Processes Key</h3>
        <div class="legend-row clickable" data-legend-id="divergent" data-legend-type="tectonic" role="button" tabindex="0">
          <span class="legend-symbol" style="color:#7dd3fc">← →</span>
          <div class="legend-content">
            <strong>Divergent Boundary</strong>
            <span>Plates move apart · Mid-ocean ridges &amp; seafloor spreading</span>
          </div>
        </div>
        <div class="legend-row clickable" data-legend-id="convergent" data-legend-type="tectonic" role="button" tabindex="0">
          <span class="legend-symbol" style="color:#f87171">→ ←</span>
          <div class="legend-content">
            <strong>Convergent Boundary</strong>
            <span>Subduction trenches, volcanic arcs (Japan), Andes &amp; Himalayas</span>
          </div>
        </div>
        <div class="legend-row clickable" data-legend-id="transform" data-legend-type="tectonic" role="button" tabindex="0">
          <span class="legend-symbol" style="color:#fde047">⇄</span>
          <div class="legend-content">
            <strong>Transform Fault Boundary</strong>
            <span>Plates slide sideways · Friction builds and releases earthquakes</span>
          </div>
        </div>
        <div class="legend-row clickable" data-legend-id="convection" data-legend-type="tectonic" role="button" tabindex="0">
          <span class="legend-symbol" style="color:#fb923c">↻</span>
          <div class="legend-content">
            <strong>Mantle Convection Currents</strong>
            <span>Hot rock expands and rises; cooler, denser rock sinks</span>
          </div>
        </div>
        <div class="legend-row clickable" data-legend-id="magneticField" data-legend-type="tectonic" role="button" tabindex="0">
          <span class="legend-symbol" style="color:#38bdf8">◎</span>
          <div class="legend-content">
            <strong>Magnetic Field (Geodynamo)</strong>
            <span>Rotating liquid outer core shields atmosphere from solar wind</span>
          </div>
        </div>
      </div>

      <div class="legend-section">
        <h3>Upper Crust Impact &amp; Solutions Key</h3>
        <div class="legend-row">
          <span class="legend-swatch" style="background:#0284c7"></span>
          <div class="legend-content">
            <strong>Confined Aquifer / Subsidence</strong>
            <span>Over-pumping lowers water pressure and permanently compacts sediment</span>
          </div>
        </div>
        <div class="legend-row">
          <span class="legend-swatch" style="background:#c2410c"></span>
          <div class="legend-content">
            <strong>Acid Mine Drainage (Low pH)</strong>
            <span>Sulfur rock + water → sulfuric acid &amp; heavy metals in streams</span>
          </div>
        </div>
        <div class="legend-row">
          <span class="legend-swatch" style="background:#4ade80"></span>
          <div class="legend-content">
            <strong>Reclamation, Limestone &amp; Recharge</strong>
            <span>Restores topsoil, raises stream pH (27–40%), stabilizes groundwater</span>
          </div>
        </div>
      </div>
    `;

    pane.querySelectorAll('.legend-row.clickable').forEach((row) => {
      const trigger = () => {
        if (this.currentScene !== 'earth') {
          this.setSceneUI('earth');
          this.cb.onSceneChange('earth');
        }
        this.cb.onInspect(row.dataset.legendId, row.dataset.legendType, true);
      };
      row.addEventListener('click', trigger);
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          trigger();
        }
      });
    });
  }

  _renderSources() {
    const pane = document.getElementById('tab-pane-sources');
    pane.innerHTML = `
      <div class="legend-section">
        <h3>Works Cited (MLA Format)</h3>
        ${MLA_SOURCES.map((entry) => {
          const linked = entry.replace(
            /(https?:\/\/[^\s]+?)\.?$/,
            '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>.'
          );
          return `<p class="source-item">${linked}</p>`;
        }).join('')}
      </div>
    `;
  }

  _bindTour() {
    this.tourBanner = document.getElementById('tour-banner');
    this.tourBadge = document.getElementById('tour-step-badge');
    this.tourTitle = document.getElementById('tour-title');
    this.tourDesc = document.getElementById('tour-description');
    this.tourDots = document.getElementById('tour-dots');
    this.tourPrev = document.getElementById('btn-tour-prev');
    this.tourNext = document.getElementById('btn-tour-next');

    document.getElementById('btn-tour').addEventListener('click', () => {
      this.startTour(0);
    });
    document.getElementById('btn-tour-close').addEventListener('click', () => {
      this.closeTour();
    });
    this.tourPrev.addEventListener('click', () => {
      if (this.tourIndex > 0) this.startTour(this.tourIndex - 1);
    });
    this.tourNext.addEventListener('click', () => {
      if (this.tourIndex < TOUR_STEPS.length - 1) this.startTour(this.tourIndex + 1);
      else this.closeTour();
    });
  }

  startTour(index) {
    this.tourIndex = index;
    const step = TOUR_STEPS[index];
    this.tourBanner.hidden = false;
    this.tourBadge.textContent = `Step ${index + 1} of ${TOUR_STEPS.length}`;
    this.tourTitle.textContent = step.title;
    this.tourDesc.textContent = step.description;
    this.tourPrev.disabled = index === 0;
    this.tourNext.textContent = index === TOUR_STEPS.length - 1 ? 'Finish Tour' : 'Next →';

    this.tourDots.innerHTML = TOUR_STEPS.map(
      (_, i) => `<span class="tour-dot ${i === index ? 'active' : ''}"></span>`
    ).join('');

    this.setSceneUI(step.scene);
    this.cb.onTourStep(step);
  }

  closeTour() {
    this.tourIndex = -1;
    this.tourBanner.hidden = true;
  }

  applyEarthStepUI(state) {
    this._applyExplode(state.explode);
    this.setCutawayUI(state.cutaway);
    this.setClassificationUI(state.classification);
    this.toggleConvection.checked = state.convection;
    this.toggleTectonics.checked = state.tectonics;
    this.toggleMagnetic.checked = state.magnetic;
  }

  _bindCameraToolbar() {
    document.getElementById('btn-zoom-in').addEventListener('click', () => this.cb.onZoom(0.8));
    document.getElementById('btn-zoom-out').addEventListener('click', () => this.cb.onZoom(1.25));
    document.getElementById('btn-reset-cam').addEventListener('click', () => this.cb.onResetCam());

    const autoBtn = document.getElementById('btn-autorotate');
    autoBtn.addEventListener('click', () => {
      const next = autoBtn.getAttribute('aria-pressed') !== 'true';
      autoBtn.setAttribute('aria-pressed', String(next));
      this.cb.onAutoRotate(next);
    });
  }
}
