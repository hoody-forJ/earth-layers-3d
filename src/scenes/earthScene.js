import * as THREE from 'three';
import {
  createEarthSurfaceTextures,
  createInnerCoreTexture,
  createMantleTexture,
  createOuterCoreTexture,
} from '../textures/proceduralTextures.js';

const LAYER_SPECS = [
  { id: 'innerCore', rInner: 0, rOuter: 0.78, explodeDist: 2.85 },
  { id: 'outerCore', rInner: 0.78, rOuter: 1.48, explodeDist: 1.55 },
  { id: 'mantle', rInner: 1.48, rOuter: 2.58, explodeDist: 0.2 },
  { id: 'asthenosphere', rInner: 2.58, rOuter: 2.75, explodeDist: -1.0 },
  { id: 'lithosphere', rInner: 2.75, rOuter: 2.91, explodeDist: -2.05 },
  { id: 'crust', rInner: 2.91, rOuter: 3.0, explodeDist: -3.1 },
];

const EXPLODE_DIR = new THREE.Vector3(0.86, 0.05, 0.51).normalize();

// Helper to convert (phi, theta, r) matching Three.js SphereGeometry coords
function spherePoint(r, phi, theta) {
  return new THREE.Vector3(
    -r * Math.cos(phi) * Math.sin(theta),
    r * Math.cos(theta),
    r * Math.sin(phi) * Math.sin(theta)
  );
}

// Create a solid concentric shell (outer sphere + inner sphere + cutaway cap walls)
function buildSolidShell(rInner, rOuter, cutMode, outerMat, capMat, innerMat) {
  const group = new THREE.Group();

  if (rInner === 0) {
    // Solid inner core sphere (always full gleaming sphere so it stands out in cutaway)
    const geo = new THREE.SphereGeometry(rOuter, 56, 40);
    const mesh = new THREE.Mesh(geo, outerMat);
    group.add(mesh);
    return group;
  }

  let phiStart = Math.PI;
  let phiLength = Math.PI * 1.5;
  if (cutMode === 'half') {
    phiStart = Math.PI;
    phiLength = Math.PI;
  } else if (cutMode === 'full') {
    phiStart = 0;
    phiLength = Math.PI * 2;
  }

  // Outer curved shell
  const outerGeo = new THREE.SphereGeometry(rOuter, 64, 48, phiStart, phiLength);
  const outerMesh = new THREE.Mesh(outerGeo, outerMat);
  group.add(outerMesh);

  if (cutMode !== 'full') {
    // Inner hollow spherical surface
    const innerGeo = new THREE.SphereGeometry(rInner, 56, 40, phiStart, phiLength);
    const innerMesh = new THREE.Mesh(innerGeo, innerMat || capMat);
    group.add(innerMesh);

    if (cutMode === 'quarter') {
      // Wall 1: +X plane (phi = PI)
      const capGeo1 = new THREE.RingGeometry(rInner, rOuter, 64, 3, -Math.PI / 2, Math.PI);
      const cap1 = new THREE.Mesh(capGeo1, capMat);
      group.add(cap1);

      // Wall 2: +Z plane (phi = PI/2)
      const capGeo2 = new THREE.RingGeometry(rInner, rOuter, 64, 3, -Math.PI / 2, Math.PI);
      const cap2 = new THREE.Mesh(capGeo2, capMat);
      cap2.rotation.y = -Math.PI / 2;
      group.add(cap2);
    } else if (cutMode === 'half') {
      // Full annulus at z = 0
      const capGeo = new THREE.RingGeometry(rInner, rOuter, 72, 3, 0, Math.PI * 2);
      const cap = new THREE.Mesh(capGeo, capMat);
      group.add(cap);
    }
  }

  return group;
}

export class EarthInteriorScene {
  constructor() {
    this.root = new THREE.Group();
    this.cutMode = 'quarter';
    this.classification = 'chemical';
    this.targetExplode = 0;
    this.currentExplode = 0;
    this.focusedId = null;

    this.layerGroups = {};
    this.clickableMeshes = [];
    this.convectionParticles = [];
    this.magneticParticles = [];
    this.solarWindParticles = [];
    this.volcanoPuffs = [];
    this.seismicRings = [];
    this.divergentArrows = [];

    this._initMaterials();
    this._initStarfield();
    this._initLayers();
    this._initAtmosphere();
    this._initConvectionCurrents();
    this._initPlateTectonics();
    this._initMagneticField();
  }

  _initMaterials() {
    const { colorMap, bumpMap } = createEarthSurfaceTextures();
    this.mantleTex = createMantleTexture();
    this.outerCoreTex = createOuterCoreTexture();
    this.innerCoreTex = createInnerCoreTexture();

    this.materials = {
      innerCore: {
        outer: new THREE.MeshStandardMaterial({
          map: this.innerCoreTex,
          color: 0xffe484,
          emissive: 0xffa726,
          emissiveIntensity: 0.62,
          metalness: 0.65,
          roughness: 0.25,
        }),
      },
      outerCore: {
        outer: new THREE.MeshStandardMaterial({
          map: this.outerCoreTex,
          color: 0xffb732,
          emissive: 0xff7b00,
          emissiveIntensity: 0.68,
          roughness: 0.32,
          metalness: 0.2,
        }),
        cap: new THREE.MeshStandardMaterial({
          map: this.outerCoreTex,
          color: 0xffa629,
          emissive: 0xff6d00,
          emissiveIntensity: 0.55,
          roughness: 0.38,
          side: THREE.DoubleSide,
        }),
        inner: new THREE.MeshStandardMaterial({
          map: this.outerCoreTex,
          color: 0xff9219,
          emissive: 0xe65100,
          emissiveIntensity: 0.45,
          side: THREE.BackSide,
        }),
      },
      mantle: {
        outer: new THREE.MeshStandardMaterial({
          map: this.mantleTex,
          color: 0xd84315,
          emissive: 0x8a1c08,
          emissiveIntensity: 0.45,
          roughness: 0.65,
        }),
        cap: new THREE.MeshStandardMaterial({
          map: this.mantleTex,
          color: 0xcf3812,
          emissive: 0x7a1705,
          emissiveIntensity: 0.42,
          roughness: 0.62,
          side: THREE.DoubleSide,
        }),
        inner: new THREE.MeshStandardMaterial({
          map: this.mantleTex,
          color: 0xbf2c0e,
          emissive: 0x6b1404,
          emissiveIntensity: 0.35,
          side: THREE.BackSide,
        }),
      },
      asthenosphere: {
        outer: new THREE.MeshStandardMaterial({
          map: this.mantleTex,
          color: 0xf4511e,
          emissive: 0xc62800,
          emissiveIntensity: 0.55,
          roughness: 0.48,
        }),
        cap: new THREE.MeshStandardMaterial({
          color: 0xff5722,
          emissive: 0xb72800,
          emissiveIntensity: 0.52,
          roughness: 0.48,
          side: THREE.DoubleSide,
        }),
        inner: new THREE.MeshStandardMaterial({
          color: 0xe64a19,
          emissive: 0x9c2000,
          emissiveIntensity: 0.4,
          side: THREE.BackSide,
        }),
      },
      lithosphere: {
        outer: new THREE.MeshStandardMaterial({
          color: 0x5c534a,
          roughness: 0.85,
          metalness: 0.08,
        }),
        cap: new THREE.MeshStandardMaterial({
          color: 0x78716c,
          emissive: 0x1c1917,
          emissiveIntensity: 0.15,
          roughness: 0.82,
          side: THREE.DoubleSide,
        }),
        inner: new THREE.MeshStandardMaterial({
          color: 0x44403c,
          side: THREE.BackSide,
        }),
      },
      crust: {
        outer: new THREE.MeshStandardMaterial({
          map: colorMap,
          bumpMap: bumpMap,
          bumpScale: 0.09,
          roughness: 0.72,
          metalness: 0.08,
        }),
        cap: new THREE.MeshStandardMaterial({
          color: 0x8c735b,
          roughness: 0.88,
          side: THREE.DoubleSide,
        }),
        inner: new THREE.MeshStandardMaterial({
          color: 0x4b5563,
          side: THREE.BackSide,
        }),
      },
    };
  }

  _initStarfield() {
    const count = 900;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 38 + Math.random() * 48;
      const theta = Math.acos(2 * Math.random() - 1);
      const phi = Math.random() * Math.PI * 2;
      positions[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      positions[i * 3 + 1] = r * Math.cos(theta);
      positions[i * 3 + 2] = r * Math.sin(theta) * Math.sin(phi);

      const tint = 0.78 + Math.random() * 0.22;
      colors[i * 3] = tint;
      colors[i * 3 + 1] = tint * (0.94 + Math.random() * 0.06);
      colors[i * 3 + 2] = 1.0;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.22,
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    this.starfield = new THREE.Points(geo, mat);
    this.root.add(this.starfield);
  }

  _initLayers() {
    this.layersContainer = new THREE.Group();
    this.root.add(this.layersContainer);

    for (const spec of LAYER_SPECS) {
      const holder = new THREE.Group();
      holder.userData.layerId = spec.id;
      holder.userData.explodeDist = spec.explodeDist;
      this.layerGroups[spec.id] = holder;
      this.layersContainer.add(holder);
    }

    // Core internal glow light
    this.coreLight = new THREE.PointLight(0xffa73b, 3.2, 12, 1.5);
    this.layerGroups.innerCore.add(this.coreLight);

    this._rebuildLayerMeshes();
  }

  _rebuildLayerMeshes() {
    this.clickableMeshes = [];

    for (const spec of LAYER_SPECS) {
      const holder = this.layerGroups[spec.id];
      // Remove existing shell meshes (keep attachments like coreLight or convection)
      const toRemove = holder.children.filter((c) => c.userData.isShellMesh);
      for (const child of toRemove) {
        child.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
        });
        holder.remove(child);
      }

      const mats = this.materials[spec.id];
      const shell = buildSolidShell(
        spec.rInner,
        spec.rOuter,
        this.cutMode,
        mats.outer,
        mats.cap,
        mats.inner
      );
      shell.userData.isShellMesh = true;
      shell.traverse((obj) => {
        if (obj.isMesh) {
          obj.userData.inspectId = spec.id;
          obj.userData.inspectType = 'layer';
          this.clickableMeshes.push(obj);
        }
      });
      holder.add(shell);
    }
  }

  _initAtmosphere() {
    const atmoGeo = new THREE.SphereGeometry(3.14, 56, 40);
    const atmoMat = new THREE.ShaderMaterial({
      uniforms: {
        glowColor: { value: new THREE.Color(0x4ea8ff) },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          vViewPosition = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        void main() {
          vec3 viewDir = normalize(vViewPosition);
          float rim = 1.0 - max(0.0, dot(viewDir, vNormal));
          float intensity = pow(rim, 3.4) * 0.72;
          gl_FragColor = vec4(glowColor, intensity);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      depthWrite: false,
    });
    this.atmosphere = new THREE.Mesh(atmoGeo, atmoMat);
    this.layerGroups.crust.add(this.atmosphere);
  }

  _initConvectionCurrents() {
    this.convectionGroup = new THREE.Group();
    this.layerGroups.mantle.add(this.convectionGroup);

    // Build 2 clear closed convection loops on the +X cutaway plane (z = +0.04)
    // and 2 loops on the +Z cutaway plane (x = +0.04)
    const buildLoop = (plane, ySign, clockwise) => {
      const pts = [];
      const steps = 32;
      const rMid = 2.02;
      const rSpan = 0.44;
      const aCenter = ySign > 0 ? 0.52 : -0.52;
      const aSpan = 0.36;

      for (let i = 0; i < steps; i++) {
        const t = (i / steps) * Math.PI * 2 * (clockwise ? 1 : -1);
        const r = rMid + Math.cos(t) * rSpan;
        const angle = aCenter + Math.sin(t) * aSpan;
        const horiz = r * Math.cos(angle);
        const vert = r * Math.sin(angle);
        if (plane === 'X') {
          pts.push(new THREE.Vector3(horiz, vert, 0.035));
        } else {
          pts.push(new THREE.Vector3(0.035, vert, horiz));
        }
      }
      const curve = new THREE.CatmullRomCurve3(pts, true);

      // Subtle glowing guide ribbon
      const tubeGeo = new THREE.TubeGeometry(curve, 48, 0.024, 8, true);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: 0xffb347,
        transparent: true,
        opacity: 0.48,
      });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      tube.userData.inspectId = 'convection';
      tube.userData.inspectType = 'tectonic';
      this.convectionGroup.add(tube);

      // Animated directional arrow cones riding the convection cell
      const arrowCount = 4;
      const coneGeo = new THREE.ConeGeometry(0.068, 0.17, 10);
      for (let i = 0; i < arrowCount; i++) {
        const phase = i / arrowCount;
        const mat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
        const cone = new THREE.Mesh(coneGeo, mat);
        cone.userData.inspectId = 'convection';
        cone.userData.inspectType = 'tectonic';
        this.convectionGroup.add(cone);
        this.convectionParticles.push({ mesh: cone, curve, phase, speed: 0.14 });
      }
    };

    buildLoop('X', 1, true);
    buildLoop('X', -1, false);
    buildLoop('Z', 1, false);
    buildLoop('Z', -1, true);
  }

  _initPlateTectonics() {
    this.tectonicsGroup = new THREE.Group();
    this.layerGroups.crust.add(this.tectonicsGroup);

    // 1. DIVERGENT BOUNDARY (Mid-Ocean Ridge) near top-front (+Z edge, phi = 0.42*PI, theta = 0.27*PI)
    const ridgeGroup = new THREE.Group();
    const ridgePts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const theta = 0.16 * Math.PI + t * 0.28 * Math.PI;
      const phi = 0.43 * Math.PI + Math.sin(t * Math.PI) * 0.06;
      ridgePts.push(spherePoint(3.035, phi, theta));
    }
    const ridgeCurve = new THREE.CatmullRomCurve3(ridgePts);
    const magmaSeam = new THREE.Mesh(
      new THREE.TubeGeometry(ridgeCurve, 24, 0.036, 8, false),
      new THREE.MeshBasicMaterial({ color: 0xff6b2b })
    );
    magmaSeam.userData.inspectId = 'divergent';
    magmaSeam.userData.inspectType = 'tectonic';
    ridgeGroup.add(magmaSeam);

    // Diverging arrow pairs on each side of the ridge
    const ridgeCenter = spherePoint(3.12, 0.44 * Math.PI, 0.29 * Math.PI);
    const normalR = ridgeCenter.clone().normalize();
    const tangentPhi = new THREE.Vector3(-Math.sin(0.44 * Math.PI), 0, -Math.cos(0.44 * Math.PI)).normalize();
    const arrowMatDiv = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
    for (const dirSign of [-1, 1]) {
      const arrow = this._makeFlatArrow(arrowMatDiv, 0.24);
      const basePos = ridgeCenter.clone().addScaledVector(tangentPhi, dirSign * 0.24);
      arrow.position.copy(basePos);
      const dir = tangentPhi.clone().multiplyScalar(dirSign);
      this._orientOnSphere(arrow, normalR, dir);
      arrow.userData.inspectId = 'divergent';
      arrow.userData.inspectType = 'tectonic';
      ridgeGroup.add(arrow);
      this.divergentArrows.push({ mesh: arrow, basePos, dir });
    }
    this.tectonicsGroup.add(ridgeGroup);

    // 2. CONVERGENT BOUNDARY (Subduction Zone + Trench + Volcano + Coastal Mountains) near +X upper rim
    const convGroup = new THREE.Group();
    const subPhi = 1.07 * Math.PI;
    const subTheta = 0.28 * Math.PI;
    const volcanoPos = spherePoint(3.01, subPhi, subTheta);
    const volNormal = volcanoPos.clone().normalize();

    // 3D Volcanic Cone (Volcanic Arc / Andes)
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.34, 16),
      new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 })
    );
    cone.position.copy(volcanoPos.clone().addScaledVector(volNormal, 0.14));
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), volNormal);
    cone.userData.inspectId = 'convergent';
    cone.userData.inspectType = 'tectonic';
    convGroup.add(cone);

    // Glowing crater lava tip
    const crater = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xff5722 })
    );
    crater.position.copy(volcanoPos.clone().addScaledVector(volNormal, 0.30));
    convGroup.add(crater);

    // Rising ash / CO2 plume puffs
    const puffGeo = new THREE.SphereGeometry(0.06, 10, 8);
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(
        puffGeo,
        new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          transparent: true,
          opacity: 0.55,
          roughness: 1,
        })
      );
      convGroup.add(puff);
      this.volcanoPuffs.push({
        mesh: puff,
        origin: crater.position.clone(),
        normal: volNormal.clone(),
        phase: i / 6,
      });
    }

    // Coastal Mountain Chain (Andes / Himalayas peaks beside volcano)
    const mountainOffsets = [
      [1.14 * Math.PI, 0.25 * Math.PI, 0.26],
      [1.19 * Math.PI, 0.29 * Math.PI, 0.22],
      [1.11 * Math.PI, 0.34 * Math.PI, 0.24],
    ];
    for (const [mPhi, mTheta, h] of mountainOffsets) {
      const mPos = spherePoint(3.0, mPhi, mTheta);
      const mNorm = mPos.clone().normalize();
      const peak = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, h, 7),
        new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85 })
      );
      peak.position.copy(mPos.clone().addScaledVector(mNorm, h * 0.42));
      peak.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), mNorm);
      peak.userData.inspectId = 'convergent';
      peak.userData.inspectType = 'tectonic';
      convGroup.add(peak);
    }

    // Subducting Oceanic Slab diving into the upper mantle right along the +X cutaway edge!
    const slabPts = [
      new THREE.Vector3(2.96, 1.85, -0.02),
      new THREE.Vector3(2.85, 1.56, -0.02),
      new THREE.Vector3(2.62, 1.28, -0.02),
      new THREE.Vector3(2.36, 1.06, -0.02),
    ];
    const slabCurve = new THREE.CatmullRomCurve3(slabPts);
    const slabMesh = new THREE.Mesh(
      new THREE.TubeGeometry(slabCurve, 20, 0.055, 8, false),
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        emissive: 0x991b1b,
        emissiveIntensity: 0.42,
        roughness: 0.7,
      })
    );
    slabMesh.userData.inspectId = 'convergent';
    slabMesh.userData.inspectType = 'tectonic';
    convGroup.add(slabMesh);

    // Rising magma chamber feeding volcano from subducting slab
    const magmaPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.58, 1.32, -0.02),
      spherePoint(2.75, subPhi, subTheta),
      volcanoPos.clone(),
    ]);
    const magmaPipe = new THREE.Mesh(
      new THREE.TubeGeometry(magmaPath, 16, 0.032, 8, false),
      new THREE.MeshBasicMaterial({ color: 0xff6a00 })
    );
    convGroup.add(magmaPipe);

    // Converging red arrows pointing toward the subduction trench
    const trenchPos = spherePoint(3.11, 1.03 * Math.PI, 0.27 * Math.PI);
    const trenchNorm = trenchPos.clone().normalize();
    const convMat = new THREE.MeshBasicMaterial({ color: 0xf87171 });
    const convArrow = this._makeFlatArrow(convMat, 0.24);
    convArrow.position.copy(trenchPos);
    const intoSub = volcanoPos.clone().sub(trenchPos).normalize();
    this._orientOnSphere(convArrow, trenchNorm, intoSub);
    convGroup.add(convArrow);
    this.tectonicsGroup.add(convGroup);

    // 3. TRANSFORM FAULT BOUNDARY (front-upper-left, phi = 0.24*PI, theta = 0.35*PI)
    const transGroup = new THREE.Group();
    const tPhi = 0.24 * Math.PI;
    const tTheta = 0.36 * Math.PI;
    const transCenter = spherePoint(3.04, tPhi, tTheta);
    const transNorm = transCenter.clone().normalize();
    const slideDir = new THREE.Vector3(0.4, -0.55, 0.72).projectOnPlane(transNorm).normalize();
    const perpDir = new THREE.Vector3().crossVectors(transNorm, slideDir).normalize();

    const faultLine = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.03, 0.65),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    faultLine.position.copy(transCenter);
    this._orientOnSphere(faultLine, transNorm, slideDir);
    faultLine.userData.inspectId = 'transform';
    faultLine.userData.inspectType = 'tectonic';
    transGroup.add(faultLine);

    const yellowMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    for (const s of [-1, 1]) {
      const a = this._makeFlatArrow(yellowMat, 0.22);
      a.position.copy(transCenter.clone().addScaledVector(perpDir, s * 0.13).addScaledVector(transNorm, 0.04));
      this._orientOnSphere(a, transNorm, slideDir.clone().multiplyScalar(s));
      a.userData.inspectId = 'transform';
      a.userData.inspectType = 'tectonic';
      transGroup.add(a);
    }

    // Expanding earthquake wave rings
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.08, 0.115, 28),
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
        })
      );
      ring.position.copy(transCenter.clone().addScaledVector(transNorm, 0.03));
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), transNorm);
      transGroup.add(ring);
      this.seismicRings.push({ mesh: ring, phase: i * 0.5 });
    }
    this.tectonicsGroup.add(transGroup);

    // 4. HOTSPOT (Hawaii Mantle Plume Chain, phi = 0.07*PI, theta = 0.48*PI)
    const hotGroup = new THREE.Group();
    const islandChain = [
      [0.07 * Math.PI, 0.48 * Math.PI, 0.11, true],
      [0.03 * Math.PI, 0.45 * Math.PI, 0.075, false],
      [-0.01 * Math.PI, 0.43 * Math.PI, 0.055, false],
      [-0.05 * Math.PI, 0.41 * Math.PI, 0.04, false],
    ];
    for (const [hPhi, hTheta, rad, active] of islandChain) {
      const p = spherePoint(3.01, hPhi, hTheta);
      const n = p.clone().normalize();
      const island = new THREE.Mesh(
        new THREE.ConeGeometry(rad, rad * 1.4, 10),
        new THREE.MeshStandardMaterial({
          color: active ? 0xf97316 : 0x4d7c5c,
          emissive: active ? 0xea580c : 0x000000,
          emissiveIntensity: active ? 0.65 : 0,
          roughness: 0.7,
        })
      );
      island.position.copy(p.clone().addScaledVector(n, rad * 0.5));
      island.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
      island.userData.inspectId = 'hotspot';
      island.userData.inspectType = 'tectonic';
      hotGroup.add(island);
    }
    this.tectonicsGroup.add(hotGroup);

    // Collect clickable tectonic meshes
    this.tectonicsGroup.traverse((obj) => {
      if (obj.isMesh && obj.userData.inspectId) {
        this.clickableMeshes.push(obj);
      }
    });
  }

  _makeFlatArrow(material, length = 0.22) {
    const group = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, length * 0.65), material);
    shaft.position.z = -length * 0.15;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.062, length * 0.5, 4), material);
    head.rotation.x = Math.PI / 2;
    head.position.z = length * 0.35;
    group.add(shaft, head);
    return group;
  }

  _orientOnSphere(obj, normal, forwardDir) {
    const up = normal.clone().normalize();
    const fwd = forwardDir.clone().projectOnPlane(up).normalize();
    const right = new THREE.Vector3().crossVectors(up, fwd).normalize();
    const m = new THREE.Matrix4().makeBasis(right, up, fwd);
    obj.quaternion.setFromRotationMatrix(m);
  }

  _initMagneticField() {
    this.magneticGroup = new THREE.Group();
    this.magneticGroup.visible = false;
    this.root.add(this.magneticGroup);

    // Dipole field lines around Earth rendered as luminous 3D tubes: r = L * sin^2(theta)
    const shells = [4.5, 5.75];
    const tubeMatInner = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
    });
    const tubeMatOuter = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.56,
    });
    const dotGeo = new THREE.SphereGeometry(0.075, 10, 10);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });

    for (const L of shells) {
      const count = 8;
      for (let i = 0; i < count; i++) {
        const azimuth = (i / count) * Math.PI * 2;
        const pts = [];
        const steps = 48;
        for (let s = 3; s <= steps - 3; s++) {
          const theta = (s / steps) * Math.PI;
          const sinT = Math.sin(theta);
          const r = L * sinT * sinT;
          if (r < 1.2) continue;
          const x = r * sinT * Math.cos(azimuth);
          const y = r * Math.cos(theta);
          const z = r * sinT * Math.sin(azimuth);
          pts.push(new THREE.Vector3(x, y, z));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const tubeGeo = new THREE.TubeGeometry(curve, 44, L > 5 ? 0.024 : 0.032, 6, false);
        const tube = new THREE.Mesh(tubeGeo, L > 5 ? tubeMatOuter : tubeMatInner);
        this.magneticGroup.add(tube);

        // Moving magnetic flux bead
        const dot = new THREE.Mesh(dotGeo, dotMat);
        this.magneticGroup.add(dot);
        this.magneticParticles.push({
          mesh: dot,
          curve,
          phase: (i / count + (L > 5 ? 0.3 : 0)) % 1,
          speed: 0.2,
        });
      }
    }

    // Deflected Solar Wind particle streaks coming from -X and curving around magnetosphere
    const windGeo = new THREE.BoxGeometry(0.32, 0.045, 0.045);
    const windMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    for (let i = 0; i < 42; i++) {
      const p = new THREE.Mesh(windGeo, windMat);
      this.magneticGroup.add(p);
      this.solarWindParticles.push({
        mesh: p,
        phase: Math.random(),
        yOff: (Math.random() - 0.5) * 6.8,
        zOff: (Math.random() - 0.5) * 5.0,
        speed: 0.26 + Math.random() * 0.16,
      });
    }
  }

  setCutMode(mode) {
    if (this.cutMode === mode) return;
    this.cutMode = mode;
    this._rebuildLayerMeshes();
    this._updateConvectionVisibility();
  }

  setExplode(fraction) {
    this.targetExplode = Math.max(0, Math.min(1, fraction));
  }

  setClassification(mode) {
    this.classification = mode;
    const isMech = mode === 'mechanical';
    // Highlight Lithosphere and Asthenosphere more strongly in Mechanical mode
    this.materials.lithosphere.cap.emissive.setHex(isMech ? 0x2563eb : 0x1c1917);
    this.materials.lithosphere.cap.emissiveIntensity = isMech ? 0.55 : 0.15;
    this.materials.asthenosphere.cap.emissiveIntensity = isMech ? 0.85 : 0.52;
  }

  setProcessVisibility({ convection, tectonics, magnetic }) {
    if (typeof convection === 'boolean') {
      this._convectionRequested = convection;
      this._updateConvectionVisibility();
    }
    if (typeof tectonics === 'boolean') {
      this._tectonicsRequested = tectonics;
      this.tectonicsGroup.visible = tectonics;
    }
    if (typeof magnetic === 'boolean') {
      this.magneticGroup.visible = magnetic;
    }
  }

  _updateConvectionVisibility() {
    const req = this._convectionRequested ?? true;
    this.convectionGroup.visible = req && this.cutMode !== 'full';
  }

  setFocusedLayer(layerId) {
    this.focusedId = layerId;
    // Slight emissive highlight on focused layer
    for (const spec of LAYER_SPECS) {
      const matSet = this.materials[spec.id];
      const isTarget = spec.id === layerId;
      if (matSet.outer && 'emissiveIntensity' in matSet.outer) {
        if (spec.id === 'crust') {
          matSet.outer.emissive.setHex(isTarget ? 0x1d4ed8 : 0x000000);
          matSet.outer.emissiveIntensity = isTarget ? 0.25 : 0;
        } else if (spec.id === 'lithosphere') {
          matSet.outer.emissive.setHex(isTarget ? 0x3b82f6 : 0x000000);
          matSet.outer.emissiveIntensity = isTarget ? 0.35 : 0;
        }
      }
    }
  }

  getLabelAnchors(showTectonics, showMagnetic) {
    const anchors = [];
    const e = this.currentExplode;
    const posOf = (layerId, localVec) => {
      const g = this.layerGroups[layerId];
      return localVec.clone().add(g.position);
    };

    if (this.classification === 'chemical') {
      anchors.push(
        {
          id: 'crust',
          type: 'layer',
          text: 'Crust',
          sub: '5–70 km · 1%',
          color: '#4f8360',
          position: posOf('crust', spherePoint(3.04, 1.42 * Math.PI, 0.34 * Math.PI)),
        },
        {
          id: 'mantle',
          type: 'layer',
          text: 'Mantle',
          sub: '2,900 km · 84%',
          color: '#c23616',
          position: posOf('mantle', new THREE.Vector3(2.05, -0.15, 0.08)),
        },
        {
          id: 'outerCore',
          type: 'layer',
          text: 'Outer Core',
          sub: 'Liquid · 2,200 km',
          color: '#f59e0b',
          position: posOf('outerCore', new THREE.Vector3(1.12, -0.58, 0.12)),
        },
        {
          id: 'innerCore',
          type: 'layer',
          text: 'Inner Core',
          sub: 'Solid · 1,250 km',
          color: '#fde047',
          position: posOf('innerCore', new THREE.Vector3(0.45, -0.12, 0.55)),
        }
      );
    } else {
      anchors.push(
        {
          id: 'lithosphere',
          type: 'layer',
          text: 'Lithosphere',
          sub: 'Rigid Plates · 50–150 km',
          color: '#60a5fa',
          position: posOf('lithosphere', new THREE.Vector3(2.85, 0.55, 0.08)),
        },
        {
          id: 'asthenosphere',
          type: 'layer',
          text: 'Asthenosphere',
          sub: 'Plastic Upper Mantle',
          color: '#fb923c',
          position: posOf('asthenosphere', new THREE.Vector3(2.68, -0.25, 0.08)),
        },
        {
          id: 'mantle',
          type: 'layer',
          text: 'Lower Mantle',
          sub: 'Convecting Rock',
          color: '#c23616',
          position: posOf('mantle', new THREE.Vector3(1.95, -0.82, 0.08)),
        },
        {
          id: 'outerCore',
          type: 'layer',
          text: 'Outer Core',
          sub: 'Liquid Metal',
          color: '#f59e0b',
          position: posOf('outerCore', new THREE.Vector3(1.15, -0.35, 0.12)),
        },
        {
          id: 'innerCore',
          type: 'layer',
          text: 'Inner Core',
          sub: 'Solid Metal',
          color: '#fde047',
          position: posOf('innerCore', new THREE.Vector3(0.42, -0.1, 0.52)),
        }
      );
    }

    if (this.convectionGroup.visible && e < 0.35) {
      anchors.push({
        id: 'convection',
        type: 'tectonic',
        text: 'Convection Currents',
        sub: 'Heat Rises & Sinks',
        color: '#fbbf24',
        position: posOf('mantle', new THREE.Vector3(0.12, 1.08, 1.98)),
      });
    }

    if (showTectonics && e < 0.35) {
      anchors.push(
        {
          id: 'divergent',
          type: 'tectonic',
          text: 'Mid-Ocean Ridge',
          sub: 'Divergent Boundary',
          color: '#7dd3fc',
          position: posOf('crust', spherePoint(3.26, 0.44 * Math.PI, 0.24 * Math.PI)),
        },
        {
          id: 'convergent',
          type: 'tectonic',
          text: 'Subduction Zone',
          sub: 'Convergent Boundary',
          color: '#f87171',
          position: posOf('crust', spherePoint(3.38, 1.08 * Math.PI, 0.25 * Math.PI)),
        },
        {
          id: 'transform',
          type: 'tectonic',
          text: 'Transform Fault',
          sub: 'Earthquakes',
          color: '#fde047',
          position: posOf('crust', spherePoint(3.22, 0.24 * Math.PI, 0.35 * Math.PI)),
        },
        {
          id: 'hotspot',
          type: 'tectonic',
          text: 'Hotspot (Hawaii)',
          sub: 'Mantle Plume',
          color: '#fb923c',
          position: posOf('crust', spherePoint(3.22, 0.05 * Math.PI, 0.48 * Math.PI)),
        }
      );
    }

    if (showMagnetic) {
      anchors.push({
        id: 'magneticField',
        type: 'tectonic',
        text: 'Magnetic Field',
        sub: 'Blocks Solar Wind',
        color: '#38bdf8',
        position: new THREE.Vector3(-4.5, 2.1, 0.6),
      });
    }

    return anchors;
  }

  getLayerWorldPosition(id) {
    if (this.layerGroups[id]) {
      return this.layerGroups[id].position.clone();
    }
    if (id === 'divergent') return spherePoint(3.0, 0.44 * Math.PI, 0.28 * Math.PI);
    if (id === 'convergent') return spherePoint(3.0, 1.08 * Math.PI, 0.28 * Math.PI);
    if (id === 'transform') return spherePoint(3.0, 0.24 * Math.PI, 0.36 * Math.PI);
    if (id === 'hotspot') return spherePoint(3.0, 0.06 * Math.PI, 0.48 * Math.PI);
    if (id === 'convection') return new THREE.Vector3(1.1, 0.7, 1.1);
    return new THREE.Vector3(0, 0, 0);
  }

  update(dt, elapsed) {
    // Smooth disassembly interpolation
    this.currentExplode += (this.targetExplode - this.currentExplode) * Math.min(1, dt * 7);
    for (const spec of LAYER_SPECS) {
      const g = this.layerGroups[spec.id];
      g.position.copy(EXPLODE_DIR).multiplyScalar(spec.explodeDist * this.currentExplode);
    }

    // Subtle molten outer core & mantle texture drift
    this.outerCoreTex.offset.x = (elapsed * 0.032) % 1;
    this.mantleTex.offset.y = (elapsed * 0.012) % 1;

    // Gentle core metallic pulse
    this.materials.innerCore.outer.emissiveIntensity = 0.56 + Math.sin(elapsed * 2.1) * 0.1;

    // Animate convection current arrows
    if (this.convectionGroup.visible) {
      const up = new THREE.Vector3(0, 1, 0);
      for (const item of this.convectionParticles) {
        item.phase = (item.phase + dt * item.speed) % 1;
        const pos = item.curve.getPointAt(item.phase);
        const tangent = item.curve.getTangentAt(item.phase).normalize();
        item.mesh.position.copy(pos);
        item.mesh.quaternion.setFromUnitVectors(up, tangent);

        // Color by depth: brighter yellow-orange near core (hot rising), deeper red near crust (cooling)
        const dist = Math.hypot(pos.x, pos.y, pos.z);
        const heat = THREE.MathUtils.clamp((2.55 - dist) / 1.0, 0, 1);
        item.mesh.material.color.setHSL(0.04 + heat * 0.1, 1.0, 0.52 + heat * 0.18);
      }
    }

    // Animate tectonic surface details
    if (this.tectonicsGroup.visible) {
      // Divergent arrows gently pulse outward
      const pulse = (elapsed * 0.75) % 1;
      for (const a of this.divergentArrows) {
        a.mesh.position.copy(a.basePos).addScaledVector(a.dir, pulse * 0.14);
      }

      // Volcano ash / CO2 plume puffs
      for (const p of this.volcanoPuffs) {
        const t = (p.phase + elapsed * 0.28) % 1;
        p.mesh.position.copy(p.origin).addScaledVector(p.normal, t * 0.65);
        p.mesh.position.x += Math.sin(t * 5 + p.phase * 6) * 0.04;
        const sc = 0.5 + t * 1.4;
        p.mesh.scale.setScalar(sc);
        p.mesh.material.opacity = (1 - t) * 0.55;
      }

      // Transform fault earthquake waves
      for (const r of this.seismicRings) {
        const t = (r.phase + elapsed * 0.55) % 1;
        const sc = 0.6 + t * 3.1;
        r.mesh.scale.setScalar(sc);
        r.mesh.material.opacity = (1 - t) * 0.78;
      }
    }

    // Animate magnetic field & solar wind deflection
    if (this.magneticGroup.visible) {
      for (const mp of this.magneticParticles) {
        mp.phase = (mp.phase + dt * mp.speed) % 1;
        mp.mesh.position.copy(mp.curve.getPointAt(mp.phase));
      }

      for (const sw of this.solarWindParticles) {
        sw.phase = (sw.phase + dt * sw.speed) % 1;
        const x = -11 + sw.phase * 15.5;
        // Deflect outward around magnetosphere bow shock centered at x ~ -2.5
        const radial = Math.hypot(sw.yOff, sw.zOff) + 0.001;
        const bowFactor = Math.exp(-Math.pow((x + 3.2) / 3.4, 2));
        const push = Math.max(0, 5.2 - radial) * bowFactor * 1.15;
        const y = sw.yOff + (sw.yOff / radial) * push;
        const z = sw.zOff + (sw.zOff / radial) * push;
        sw.mesh.position.set(x, y, z);
      }
    }
  }
}
