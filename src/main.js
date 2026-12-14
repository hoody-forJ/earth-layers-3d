import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EARTH_LAYERS } from './data/earthData.js';
import { EarthInteriorScene } from './scenes/earthScene.js';
import { CrustImpactScene } from './scenes/crustImpactScene.js';
import { LabelsOverlay } from './ui/labelsOverlay.js';
import { HudController } from './ui/hudController.js';

const DEFAULT_VIEWS = {
  earth: { pos: new THREE.Vector3(7.1, 3.8, 7.3), target: new THREE.Vector3(0, 0, 0) },
  impact: { pos: new THREE.Vector3(10.2, 7.2, 12.2), target: new THREE.Vector3(0, 0.2, 0) },
};

class EarthModelApp {
  constructor() {
    this.canvas = document.getElementById('scene-canvas');
    this.activeSceneKey = 'earth';
    this.showTectonics = true;
    this.showMagnetic = false;

    // Smooth camera fly-to target
    this.camAnim = null;

    this._initRenderer();
    this._initSceneAndLights();
    this._initControls();
    this._initModels();
    this._initUI();
    this._initPointerInteraction();

    this.clock = new THREE.Clock();
    this._animate();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
  }

  _initSceneAndLights() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050914);

    this.camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / window.innerHeight,
      0.1,
      180
    );
    this.camera.position.copy(DEFAULT_VIEWS.earth.pos);

    // Balanced scientific lighting: bright key, cool fill, rim highlight
    const ambient = new THREE.AmbientLight(0xcbe0ff, 0.72);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff6e5, 2.0);
    keyLight.position.set(10, 14, 12);
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x60a5fa, 0.85);
    fillLight.position.set(-12, 4, -8);
    this.scene.add(fillLight);

    const bottomRim = new THREE.DirectionalLight(0xf97316, 0.45);
    bottomRim.position.set(4, -10, 6);
    this.scene.add(bottomRim);
  }

  _initControls() {
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.rotateSpeed = 0.72;
    this.controls.panSpeed = 0.75;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 24;
    // Disable default abrupt wheel zoom so we can calibrate smooth macOS trackpad scroll + pinch!
    this.controls.enableZoom = false;

    // Cancel camera fly-to if user grabs the scene
    this.controls.addEventListener('start', () => {
      this.camAnim = null;
    });

    // Smooth macOS Trackpad & Mouse Wheel Zoom (supports two-finger scroll AND pinch-to-zoom)
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.camAnim = null;
        // Pinch gestures on macOS trackpad fire wheel with ctrlKey = true and small deltaY
        const sensitivity = e.ctrlKey ? 0.012 : 0.0022;
        const clamped = Math.max(-90, Math.min(90, e.deltaY));
        const factor = Math.exp(clamped * sensitivity);
        this._zoomCameraBy(factor);
      },
      { passive: false }
    );

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  _zoomCameraBy(factor) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const nextLen = THREE.MathUtils.clamp(
      offset.length() * factor,
      this.controls.minDistance,
      this.controls.maxDistance
    );
    offset.setLength(nextLen);
    this.camera.position.copy(this.controls.target).add(offset);
  }

  _flyCameraTo(pos, target, duration = 0.85) {
    this.camAnim = {
      startPos: this.camera.position.clone(),
      endPos: pos instanceof THREE.Vector3 ? pos.clone() : new THREE.Vector3(...pos),
      startTarget: this.controls.target.clone(),
      endTarget: target instanceof THREE.Vector3 ? target.clone() : new THREE.Vector3(...target),
      elapsed: 0,
      duration,
    };
  }

  _initModels() {
    this.earthScene = new EarthInteriorScene();
    this.impactScene = new CrustImpactScene();
    this.impactScene.root.visible = false;

    this.scene.add(this.earthScene.root);
    this.scene.add(this.impactScene.root);
  }

  _initUI() {
    this.labels = new LabelsOverlay(
      document.getElementById('labels-layer'),
      document.getElementById('labels-svg'),
      (id, type) => this._handleInspect(id, type, true)
    );

    this.hud = new HudController({
      onSceneChange: (sceneKey) => this._switchScene(sceneKey),
      onExplode: (fraction) => {
        this.earthScene.setExplode(fraction);
        if (fraction > 0.65 && this.camera.position.length() < 11.5) {
          this._flyCameraTo([-1.6, 3.4, 11.4], [0, 0, 0], 0.85);
        } else if (fraction === 0) {
          this._flyCameraTo(DEFAULT_VIEWS.earth.pos, DEFAULT_VIEWS.earth.target, 0.75);
        }
      },
      onCutaway: (mode) => {
        this.earthScene.setCutMode(mode);
      },
      onClassification: (mode) => {
        this.earthScene.setClassification(mode);
      },
      onProcesses: ({ convection, tectonics, magnetic, labels }) => {
        const magneticTurnedOn = magnetic && !this.showMagnetic;
        this.showTectonics = tectonics;
        this.showMagnetic = magnetic;
        this.earthScene.setProcessVisibility({ convection, tectonics, magnetic });
        this.labels.setEnabled(labels);
        if (magneticTurnedOn && this.camera.position.length() < 12.5) {
          this._flyCameraTo([9.2, 4.4, 10.6], [0, 0, 0], 0.85);
        }
      },
      onImpactChange: ({ pumping, mining, recharge, reclamation, recycling, labels }) => {
        const metrics = this.impactScene.setState({
          pumping,
          mining,
          recharge,
          reclamation,
          recycling,
        });
        this.hud.updateImpactMetrics(metrics);
        this.labels.setEnabled(labels);
      },
      onInspect: (id, type, moveCam) => this._handleInspect(id, type, moveCam),
      onTourStep: (step) => this._applyTourStep(step),
      onZoom: (factor) => {
        this.camAnim = null;
        this._zoomCameraBy(factor);
      },
      onResetCam: () => {
        const def = DEFAULT_VIEWS[this.activeSceneKey];
        this._flyCameraTo(def.pos, def.target, 0.75);
      },
      onAutoRotate: (enabled) => {
        this.controls.autoRotate = enabled;
        this.controls.autoRotateSpeed = 0.85;
      },
    });

    // Initialize Scene 2 metric readout
    this.hud.updateImpactMetrics(this.impactScene.getMetrics());
  }

  _switchScene(sceneKey) {
    this.activeSceneKey = sceneKey;
    this.earthScene.root.visible = sceneKey === 'earth';
    this.impactScene.root.visible = sceneKey === 'impact';

    const labelToggleId = sceneKey === 'earth' ? 'toggle-labels' : 'toggle-impact-labels';
    const showLabels = document.getElementById(labelToggleId).checked;
    this.labels.setEnabled(showLabels);

    const def = DEFAULT_VIEWS[sceneKey];
    this._flyCameraTo(def.pos, def.target, 0.85);
  }

  _handleInspect(id, type, moveCamera = false) {
    this.hud.showInspector(id, type);
    this.labels.setActiveId(id);

    if (this.activeSceneKey === 'earth') {
      this.earthScene.setFocusedLayer(type === 'layer' ? id : null);
      if (moveCamera) {
        const target = this.earthScene.getLayerWorldPosition(id);
        let offset = new THREE.Vector3(4.5, 2.3, 4.7);
        if (type === 'layer' && EARTH_LAYERS[id]?.cameraOffset) {
          offset = new THREE.Vector3(...EARTH_LAYERS[id].cameraOffset);
        } else if (id === 'magneticField') {
          offset = new THREE.Vector3(7.6, 3.3, 8.2);
        } else if (type === 'tectonic') {
          offset = target.clone().normalize().multiplyScalar(3.6).add(new THREE.Vector3(1.2, 1.4, 1.5));
        }
        this._flyCameraTo(target.clone().add(offset), target, 0.8);
      }
    } else if (moveCamera) {
      if (id === 'subsidence' || id === 'aquiferRecharge') {
        this._flyCameraTo([0.5, 4.8, 9.2], [-2.5, 0.1, 0], 0.8);
      } else {
        this._flyCameraTo([7.8, 5.2, 8.4], [2.4, 0.6, 0], 0.8);
      }
    }
  }

  _applyTourStep(step) {
    if (this.activeSceneKey !== step.scene) {
      this.activeSceneKey = step.scene;
      this.earthScene.root.visible = step.scene === 'earth';
      this.impactScene.root.visible = step.scene === 'impact';
    }

    if (step.scene === 'earth') {
      const s = step.state;
      this.hud.applyEarthStepUI(s);
      this.earthScene.setCutMode(s.cutaway);
      this.earthScene.setExplode(s.explode / 100);
      this.earthScene.setClassification(s.classification);
      this.showTectonics = s.tectonics;
      this.showMagnetic = s.magnetic;
      this.earthScene.setProcessVisibility({
        convection: s.convection,
        tectonics: s.tectonics,
        magnetic: s.magnetic,
      });
      this.labels.setEnabled(true);
      if (s.focus) {
        const type = EARTH_LAYERS[s.focus] ? 'layer' : 'tectonic';
        this.hud.showInspector(s.focus, type);
        this.labels.setActiveId(s.focus);
      }
    } else {
      const s = step.state;
      this.hud.setImpactUI(s);
      const metrics = this.impactScene.setState(s);
      this.hud.updateImpactMetrics(metrics);
      this.labels.setEnabled(true);
      if (s.focus) {
        this.hud.showInspector(s.focus, 'impact');
        this.labels.setActiveId(s.focus);
      }
    }

    this._flyCameraTo(step.camera.pos, step.camera.target, 0.95);
  }

  _initPointerInteraction() {
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    this.canvas.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });

    this.canvas.addEventListener('pointerup', (e) => {
      // Ignore orbit drags
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;

      const rect = this.canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, this.camera);
      const targets =
        this.activeSceneKey === 'earth'
          ? this.earthScene.clickableMeshes
          : this.impactScene.clickableMeshes;

      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        if (hitObj.userData.inspectId) {
          this._handleInspect(hitObj.userData.inspectId, hitObj.userData.inspectType, false);
        }
      }
    });
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    // Smooth camera fly-to animation
    if (this.camAnim) {
      this.camAnim.elapsed += dt;
      const t = Math.min(1, this.camAnim.elapsed / this.camAnim.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.camAnim.startPos, this.camAnim.endPos, ease);
      this.controls.target.lerpVectors(this.camAnim.startTarget, this.camAnim.endTarget, ease);
      if (t >= 1) this.camAnim = null;
    }

    this.controls.update();

    if (this.activeSceneKey === 'earth') {
      this.earthScene.update(dt, elapsed);
      const anchors = this.earthScene.getLabelAnchors(this.showTectonics, this.showMagnetic);
      this.labels.update(anchors, this.camera, window.innerWidth, window.innerHeight);
    } else {
      this.impactScene.update(dt, elapsed);
      const anchors = this.impactScene.getLabelAnchors();
      this.labels.update(anchors, this.camera, window.innerWidth, window.innerHeight);
    }

    this.renderer.render(this.scene, this.camera);
  }
}

new EarthModelApp();
