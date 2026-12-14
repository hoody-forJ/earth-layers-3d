import * as THREE from 'three';
import { createRockStrataTexture } from '../textures/proceduralTextures.js';

export class CrustImpactScene {
  constructor() {
    this.root = new THREE.Group();
    this.clickableMeshes = [];

    // Simulation state
    this.state = {
      pumping: 65,
      mining: 65,
      recharge: false,
      reclamation: false,
      recycling: false,
    };

    // Smoothed animation values
    this.anim = {
      subsidence: 0.65,
      miningImpact: 0.65,
      acidLevel: 0.65,
      rechargeAmt: 0,
      reclaimAmt: 0,
    };

    this.pumpRings = [];
    this.rechargeDrops = [];
    this.runoffParticles = [];
    this.fishList = [];
    this.forestTrees = [];
    this.reclaimedTrees = [];
    this.buildings = [];

    this._buildDiorama();
  }

  _registerClickable(obj, id) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.userData.inspectId = id;
        child.userData.inspectType = 'impact';
        this.clickableMeshes.push(child);
      }
    });
  }

  _buildDiorama() {
    const bedrockTex = createRockStrataTexture('#3b3f4a', null);
    const sulfurBedrockTex = createRockStrataTexture('#47433c', '#eab308');
    const sedimentTex = createRockStrataTexture('#7c644b', null);

    // Subtle glowing pedestal rim under the floating geological slice
    const baseRim = new THREE.Mesh(
      new THREE.BoxGeometry(11.1, 0.14, 6.7),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.5,
        roughness: 0.4,
      })
    );
    baseRim.position.set(0, -2.32, 0);
    this.root.add(baseRim);

    // =====================================================
    // LEFT HALF: AQUIFER, PUMPING, SUBSIDENCE & RECHARGE
    // =====================================================
    // Deep Bedrock (left)
    const leftBedrock = new THREE.Mesh(
      new THREE.BoxGeometry(5.4, 0.95, 6.4),
      new THREE.MeshStandardMaterial({ map: bedrockTex, roughness: 0.92 })
    );
    leftBedrock.position.set(-2.7, -1.75, 0);
    this._registerClickable(leftBedrock, 'subsidence');
    this.root.add(leftBedrock);

    // Confined Aquifer Layer (compresses vertically as pore pressure drops!)
    this.aquiferMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.55,
      roughness: 0.35,
      transparent: true,
      opacity: 0.92,
    });
    this.aquiferMesh = new THREE.Mesh(new THREE.BoxGeometry(5.38, 1.05, 6.36), this.aquiferMat);
    this.aquiferMesh.position.set(-2.7, -0.75, 0);
    this._registerClickable(this.aquiferMesh, 'subsidence');
    this.root.add(this.aquiferMesh);

    // Upper Sediment + Surface Group (moves DOWN with land subsidence!)
    this.subsidenceGroup = new THREE.Group();
    this.root.add(this.subsidenceGroup);

    const upperSediment = new THREE.Mesh(
      new THREE.BoxGeometry(5.4, 0.72, 6.4),
      new THREE.MeshStandardMaterial({ map: sedimentTex, roughness: 0.88 })
    );
    upperSediment.position.set(-2.7, 0.14, 0);
    this._registerClickable(upperSediment, 'subsidence');
    this.subsidenceGroup.add(upperSediment);

    // Valley Topsoil / Land Surface
    const valleyTop = new THREE.Mesh(
      new THREE.BoxGeometry(5.4, 0.24, 6.4),
      new THREE.MeshStandardMaterial({ color: 0x4d7c4f, roughness: 0.85 })
    );
    valleyTop.position.set(-2.7, 0.62, 0);
    this._registerClickable(valleyTop, 'subsidence');
    this.subsidenceGroup.add(valleyTop);

    // Urban Concrete Pad
    const cityPad = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.06, 3.0),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 })
    );
    cityPad.position.set(-3.9, 0.77, -1.2);
    this.subsidenceGroup.add(cityPad);

    // City Buildings (Tokyo / Houston / Mexico City representation)
    const bldSpecs = [
      [-4.65, -1.9, 0.52, 1.35, 0.52, 0.06],
      [-3.95, -2.0, 0.6, 1.75, 0.58, -0.05],
      [-3.25, -1.8, 0.48, 1.1, 0.48, 0.08],
      [-4.45, -0.9, 0.55, 1.05, 0.5, -0.07],
      [-3.65, -0.75, 0.64, 1.45, 0.55, 0.05],
      [-3.0, -0.5, 0.44, 0.85, 0.44, -0.06],
    ];
    const bldMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      emissive: 0x1e293b,
      roughness: 0.45,
      metalness: 0.25,
    });
    for (const [bx, bz, bw, bh, bd, maxTilt] of bldSpecs) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bldMat);
      b.position.set(bx, 0.8 + bh / 2, bz);
      this._registerClickable(b, 'subsidence');
      this.subsidenceGroup.add(b);
      this.buildings.push({ mesh: b, maxTilt });
    }

    // Agricultural Crop Strips & Irrigation Canal (San Joaquin Valley / Delta-Mendota Canal)
    for (let i = 0; i < 5; i++) {
      const crop = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.08, 0.26),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x65a30d : 0x4d7c0f, roughness: 0.9 })
      );
      crop.position.set(-3.9, 0.78, 1.05 + i * 0.42);
      this.subsidenceGroup.add(crop);
    }

    const canal = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.07, 5.8),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.25, metalness: 0.1 })
    );
    canal.position.set(-2.05, 0.76, 0);
    this._registerClickable(canal, 'subsidence');
    this.subsidenceGroup.add(canal);

    // Groundwater Pumping Well Tower + Subsurface Pipe
    const wellTower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.22, 0.75, 10),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.35 })
    );
    wellTower.position.set(-1.05, 1.12, 1.55);
    this._registerClickable(wellTower, 'subsidence');
    this.subsidenceGroup.add(wellTower);

    const wellPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 2.3, 10),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.6, roughness: 0.3 })
    );
    wellPipe.position.set(-1.05, -0.25, 1.55);
    this.root.add(wellPipe);

    // Animated upward extraction rings along the pump pipe
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.13, 0.025, 8, 18),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-1.05, -1.0, 1.55);
      this.root.add(ring);
      this.pumpRings.push({ mesh: ring, phase: i / 5 });
    }

    // Urban Floodwater Pool (appears when ground subsides below surrounding grade!)
    this.floodMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0,
      roughness: 0.18,
      metalness: 0.2,
    });
    this.floodWater = new THREE.Mesh(new THREE.BoxGeometry(5.32, 0.08, 6.26), this.floodMat);
    this.floodWater.position.set(-2.7, 0.66, 0);
    this.root.add(this.floodWater);

    // Original Ground Reference Marker Line (dashed glowing line showing how far the ground sank!)
    const refLinePts = [
      new THREE.Vector3(-5.42, 0.74, 3.22),
      new THREE.Vector3(-0.02, 0.74, 3.22),
    ];
    const refGeo = new THREE.BufferGeometry().setFromPoints(refLinePts);
    const refMat = new THREE.LineDashedMaterial({
      color: 0xfbbf24,
      dashSize: 0.22,
      gapSize: 0.12,
    });
    this.originalGradeLine = new THREE.Line(refGeo, refMat);
    this.originalGradeLine.computeLineDistances();
    this.root.add(this.originalGradeLine);

    // SOLUTION #1: Managed Aquifer Recharge Basin & Injection Drops
    this.rechargeGroup = new THREE.Group();
    const rechargeBasin = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.14, 1.3),
      new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: 0x0d9488,
        emissiveIntensity: 0.55,
        roughness: 0.2,
      })
    );
    rechargeBasin.position.set(-1.05, 0.78, -1.55);
    this._registerClickable(rechargeBasin, 'aquiferRecharge');
    this.rechargeGroup.add(rechargeBasin);

    const injPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 2.0, 10),
      new THREE.MeshStandardMaterial({ color: 0x5eead4, metalness: 0.4, roughness: 0.3 })
    );
    injPipe.position.set(-1.05, -0.2, -1.55);
    this.rechargeGroup.add(injPipe);

    const dropGeo = new THREE.SphereGeometry(0.075, 8, 8);
    const dropMat = new THREE.MeshBasicMaterial({ color: 0x5eead4 });
    for (let i = 0; i < 6; i++) {
      const drop = new THREE.Mesh(dropGeo, dropMat);
      this.rechargeGroup.add(drop);
      this.rechargeDrops.push({ mesh: drop, phase: i / 6 });
    }
    this.root.add(this.rechargeGroup);

    // =====================================================
    // RIGHT HALF: MINING, SULFUR ROCK, AMD, STREAM & HABITAT
    // =====================================================
    // Deep Bedrock with Sulfur-Containing Rock Vein
    const rightBedrock = new THREE.Mesh(
      new THREE.BoxGeometry(5.4, 2.35, 6.4),
      new THREE.MeshStandardMaterial({ map: sulfurBedrockTex, roughness: 0.9 })
    );
    rightBedrock.position.set(2.7, -1.05, 0);
    this._registerClickable(rightBedrock, 'mining');
    this.root.add(rightBedrock);

    // Exposed Sulfur Vein highlight (glows pyrite-yellow / rusted orange when exposed!)
    this.sulfurMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      emissive: 0xca8a04,
      emissiveIntensity: 0.45,
      roughness: 0.55,
    });
    const sulfurVein = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.26, 6.44), this.sulfurMat);
    sulfurVein.position.set(3.2, -0.42, 0);
    sulfurVein.rotation.z = 0.14;
    this._registerClickable(sulfurVein, 'mining');
    this.root.add(sulfurVein);

    // Deep Underground Mine Shaft & Tunnel cut on front face
    this.deepMineGroup = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 1.55, 0.25),
      new THREE.MeshBasicMaterial({ color: 0x090d16 })
    );
    shaft.position.set(3.8, -0.05, 3.16);
    const tunnel = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.34, 0.28),
      new THREE.MeshBasicMaterial({ color: 0x090d16 })
    );
    tunnel.position.set(3.15, -0.78, 3.16);
    this.deepMineGroup.add(shaft, tunnel);
    this.root.add(this.deepMineGroup);

    // Right Upper Soil / Watershed Base
    const rightSoil = new THREE.Mesh(
      new THREE.BoxGeometry(5.4, 0.65, 6.4),
      new THREE.MeshStandardMaterial({ map: sedimentTex, roughness: 0.9 })
    );
    rightSoil.position.set(2.7, 0.42, 0);
    this._registerClickable(rightSoil, 'mining');
    this.root.add(rightSoil);

    // Green Hillside Surface (Right)
    this.hillMat = new THREE.MeshStandardMaterial({ color: 0x3f7a4c, roughness: 0.88 });
    const hillSurface = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.2, 6.4), this.hillMat);
    hillSurface.position.set(2.7, 0.82, 0);
    this._registerClickable(hillSurface, 'mining');
    this.root.add(hillSurface);

    // Elevated Mountain Ridge on far right (where mining pit is carved)
    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.95, 5.8),
      new THREE.MeshStandardMaterial({ color: 0x4b6e4e, roughness: 0.9 })
    );
    ridge.position.set(3.95, 1.32, -0.1);
    this._registerClickable(ridge, 'mining');
    this.root.add(ridge);

    // Open-Pit Surface Mine Terraces (grows with mining, disappears when reclaimed!)
    this.minePitGroup = new THREE.Group();
    const pitColors = [0x92400e, 0x78350f, 0x57260b];
    for (let step = 0; step < 3; step++) {
      const radius = 1.18 - step * 0.28;
      const tier = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius * 0.82, 0.16, 12),
        new THREE.MeshStandardMaterial({
          color: pitColors[step],
          roughness: 0.92,
        })
      );
      tier.position.set(3.65, 1.84 - step * 0.11, -0.45);
      this._registerClickable(tier, 'mining');
      this.minePitGroup.add(tier);
    }
    this.root.add(this.minePitGroup);

    // Acid Mine Drainage / Eroded Sediment Runoff Channel flowing from Mine to Stream
    this.amdChannelMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x9a3412,
      emissiveIntensity: 0.4,
      roughness: 0.35,
    });
    const amdChannel = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.42), this.amdChannelMat);
    amdChannel.position.set(2.15, 0.94, 0.25);
    amdChannel.rotation.y = 0.32;
    this._registerClickable(amdChannel, 'mining');
    this.root.add(amdChannel);

    // Watershed Stream & Pond (color shifts from clean teal to orange acidic AMD!)
    this.streamMat = new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      emissive: 0x0f766e,
      emissiveIntensity: 0.28,
      roughness: 0.22,
      metalness: 0.12,
      transparent: true,
      opacity: 0.9,
    });
    const stream = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 6.2), this.streamMat);
    stream.position.set(0.75, 0.9, 0);
    this._registerClickable(stream, 'mining');
    this.root.add(stream);

    // Fish & Underwater Aquatic Plants in the stream/pond
    const fishGeo = new THREE.ConeGeometry(0.06, 0.18, 6);
    fishGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const fish = new THREE.Mesh(
        fishGeo,
        new THREE.MeshBasicMaterial({ color: 0x99f6e4 })
      );
      fish.position.set(0.58 + (i % 2) * 0.32, 0.96, -2.1 + i * 0.85);
      this.root.add(fish);
      this.fishList.push({ mesh: fish, baseZ: fish.position.z, phase: i * 1.1 });
    }

    // Animated Sediment & Acid Runoff Particles flowing into the stream
    const partGeo = new THREE.SphereGeometry(0.055, 6, 6);
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const p = new THREE.Mesh(partGeo, mat);
      this.root.add(p);
      this.runoffParticles.push({ mesh: p, phase: i / 16 });
    }

    // Forest Habitat Trees (demonstrate Habitat Fragmentation when mining clears middle corridor!)
    const treePositions = [
      // Corridor trees cleared by mining (fragmentation zone)
      [2.1, 0.92, -1.5, true], [2.5, 0.92, -0.8, true], [2.3, 0.92, 0.9, true],
      [2.7, 0.92, 1.5, true], [3.1, 1.78, -1.8, true], [3.5, 1.78, 1.1, true],
      [4.2, 1.78, 0.9, true], [2.0, 0.92, -0.1, true], [2.8, 0.92, 0.3, true],
      [3.3, 1.78, -0.4, true],
      // Outer intact patch trees
      [1.7, 0.92, -2.5, false], [2.2, 0.92, -2.4, false], [4.7, 1.78, -2.3, false],
      [4.8, 1.78, -1.5, false], [1.7, 0.92, 2.3, false], [2.3, 0.92, 2.5, false],
      [4.6, 1.78, 2.1, false], [4.9, 1.78, 1.4, false],
    ];
    for (const [tx, ty, tz, vulnerable] of treePositions) {
      const tree = this._makeTree(vulnerable ? 0x22c55e : 0x16a34a);
      tree.position.set(tx, ty, tz);
      this._registerClickable(tree, vulnerable ? 'mining' : 'reclamation');
      this.root.add(tree);
      this.forestTrees.push({ mesh: tree, vulnerable });
    }

    // SOLUTION #2: Mine Reclamation Cap, Native Plants & Alkaline Limestone Neutralization Beds
    this.reclamationGroup = new THREE.Group();
    const reclaimCap = new THREE.Mesh(
      new THREE.CylinderGeometry(1.25, 1.32, 0.24, 14),
      new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.85 })
    );
    reclaimCap.position.set(3.65, 1.84, -0.45);
    this._registerClickable(reclaimCap, 'reclamation');
    this.reclamationGroup.add(reclaimCap);

    // Native plants restored on top of refilled mine
    const nativeOffsets = [
      [3.3, 1.96, -0.7], [3.8, 1.96, -0.2], [4.0, 1.96, -0.8], [3.5, 1.96, -0.1],
    ];
    for (const [nx, ny, nz] of nativeOffsets) {
      const t = this._makeTree(0x4ade80);
      t.position.set(nx, ny, nz);
      this.reclamationGroup.add(t);
      this.reclaimedTrees.push(t);
    }

    // White Alkaline Limestone Neutralization Beds along the runoff channel (Bennett Branch!)
    const limeMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x94a3b8,
      emissiveIntensity: 0.2,
      roughness: 0.75,
    });
    for (let i = 0; i < 4; i++) {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.56), limeMat);
      bed.position.set(1.55 + i * 0.42, 0.98, 0.45 - i * 0.14);
      bed.rotation.y = 0.32;
      this._registerClickable(bed, 'reclamation');
      this.reclamationGroup.add(bed);
    }
    this.root.add(this.reclamationGroup);
  }

  _makeTree(leafColor) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.055, 0.26, 6),
      new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.9 })
    );
    trunk.position.y = 0.13;
    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.56, 7),
      new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.8 })
    );
    crown.position.y = 0.48;
    g.add(trunk, crown);
    return g;
  }

  setState(partial) {
    Object.assign(this.state, partial);
    return this.getMetrics();
  }

  getMetrics() {
    const pumpFactor = this.state.pumping / 100;
    const effectiveSubsidence = Math.max(
      0,
      pumpFactor * (this.state.recharge ? 0.24 : 1.0)
    );
    const aquiferPressure = Math.round(
      Math.min(100, Math.max(12, 100 - effectiveSubsidence * 82))
    );
    const subsidenceFt = +(effectiveSubsidence * 10).toFixed(1);

    // Mining + Recycling + Reclamation (27–40% acid reduction per EPA Bennett Branch)
    const recyclingMult = this.state.recycling ? 0.62 : 1.0;
    const effectiveMining = (this.state.mining / 100) * recyclingMult;
    const acidReduction = this.state.reclamation ? 0.62 : 1.0; // ~38% acidity reduction
    const effectiveAcid = effectiveMining * acidReduction;

    const streamPH = +(7.2 - effectiveAcid * 3.8).toFixed(1);
    const biodiversity = Math.round(
      Math.max(
        18,
        Math.min(
          100,
          100 - effectiveMining * 44 - effectiveSubsidence * 18 + (this.state.reclamation ? 22 : 0)
        )
      )
    );

    return {
      subsidenceFt,
      streamPH,
      aquiferPressure,
      biodiversity,
      effectiveSubsidence,
      effectiveMining,
      effectiveAcid,
    };
  }

  getLabelAnchors() {
    const m = this.getMetrics();
    const subDrop = m.effectiveSubsidence * 0.45;
    const anchors = [
      {
        id: 'subsidence',
        type: 'impact',
        text: 'Land Subsidence',
        sub: m.subsidenceFt > 0.5 ? `-${m.subsidenceFt} ft sink` : 'Ground Stable',
        color: '#38bdf8',
        position: new THREE.Vector3(-3.8, 2.35 - subDrop, -1.2),
      },
      {
        id: 'subsidence',
        type: 'impact',
        text: 'Confined Aquifer',
        sub: `Pressure: ${m.aquiferPressure}%`,
        color: '#0ea5e9',
        position: new THREE.Vector3(-2.7, -0.75, 3.25),
      },
      {
        id: 'mining',
        type: 'impact',
        text: this.state.reclamation ? 'Reclaimed Mine Site' : 'Surface & Deep Mine',
        sub: this.state.reclamation ? 'Topsoil Restored' : 'Exposes Sulfur Rock',
        color: this.state.reclamation ? '#4ade80' : '#f97316',
        position: new THREE.Vector3(3.65, 2.35, -0.45),
      },
      {
        id: 'mining',
        type: 'impact',
        text: 'Acid Mine Drainage',
        sub: `Stream: ${m.streamPH} pH`,
        color: m.streamPH < 5.5 ? '#f87171' : '#2dd4bf',
        position: new THREE.Vector3(0.85, 1.35, 1.25),
      },
    ];

    if (this.state.recharge) {
      anchors.push({
        id: 'aquiferRecharge',
        type: 'impact',
        text: 'Managed Aquifer Recharge',
        sub: 'Coachella Valley Strategy',
        color: '#4ade80',
        position: new THREE.Vector3(-1.05, 1.35, -1.55),
      });
    }

    if (this.state.reclamation) {
      anchors.push({
        id: 'reclamation',
        type: 'impact',
        text: 'Limestone Neutralization',
        sub: '27–40% Less Acid (EPA)',
        color: '#4ade80',
        position: new THREE.Vector3(2.15, 1.45, 0.35),
      });
    }

    return anchors;
  }

  update(dt, elapsed) {
    const m = this.getMetrics();
    const lerp = Math.min(1, dt * 5.5);
    this.anim.subsidence += (m.effectiveSubsidence - this.anim.subsidence) * lerp;
    this.anim.miningImpact += (m.effectiveMining - this.anim.miningImpact) * lerp;
    this.anim.acidLevel += (m.effectiveAcid - this.anim.acidLevel) * lerp;
    this.anim.rechargeAmt += ((this.state.recharge ? 1 : 0) - this.anim.rechargeAmt) * lerp;
    this.anim.reclaimAmt += ((this.state.reclamation ? 1 : 0) - this.anim.reclaimAmt) * lerp;

    // 1. Aquifer Compression & Land Subsidence
    const comp = this.anim.subsidence; // 0..1
    const aqScaleY = 1 - comp * 0.45;
    this.aquiferMesh.scale.y = aqScaleY;
    this.aquiferMesh.position.y = -1.275 + (1.05 * aqScaleY) / 2;

    const drop = comp * 0.47;
    this.subsidenceGroup.position.y = -drop;

    // Building structural tilt under severe subsidence
    for (const b of this.buildings) {
      b.mesh.rotation.z = b.maxTilt * Math.max(0, comp - 0.25) * 1.4;
    }

    // Aquifer color dims when depleted, brightens when recharged
    this.aquiferMat.emissiveIntensity = 0.22 + (1 - comp) * 0.45 + this.anim.rechargeAmt * 0.2;

    // Urban Floodwater appears in sunken basin when subsidence > 0.35
    const floodAlpha = THREE.MathUtils.clamp((comp - 0.32) * 1.25, 0, 0.65);
    this.floodMat.opacity = floodAlpha;
    this.floodWater.visible = floodAlpha > 0.02;
    this.floodWater.position.y = 0.72 - drop * 0.62;

    // Pumping animation rings moving upward
    const pumpRate = this.state.pumping / 100;
    for (const pr of this.pumpRings) {
      pr.mesh.visible = pumpRate > 0.05;
      pr.phase = (pr.phase + dt * (0.25 + pumpRate * 0.85)) % 1;
      pr.mesh.position.y = -1.15 + pr.phase * 2.15;
      pr.mesh.material.opacity = (1 - Math.abs(pr.phase - 0.5) * 1.8) * 0.85;
    }

    // Managed Aquifer Recharge basin & downward drops
    this.rechargeGroup.visible = this.anim.rechargeAmt > 0.05;
    this.rechargeGroup.position.y = -drop;
    for (const d of this.rechargeDrops) {
      d.phase = (d.phase + dt * 0.6) % 1;
      d.mesh.position.set(-1.05, 0.65 - d.phase * 1.65, -1.55);
    }

    // 2. Mining, Acid Mine Drainage, Erosion & Habitat Fragmentation
    const mineVis = this.anim.miningImpact * (1 - this.anim.reclaimAmt * 0.92);
    this.minePitGroup.visible = mineVis > 0.04;
    this.minePitGroup.scale.set(
      0.35 + mineVis * 0.82,
      0.3 + mineVis * 0.95,
      0.35 + mineVis * 0.82
    );
    this.deepMineGroup.visible = this.anim.miningImpact > 0.15;

    // Sulfur vein glows rusty orange when actively oxidizing
    this.sulfurMat.emissiveIntensity = 0.15 + this.anim.acidLevel * 0.75;

    // Stream & AMD color interpolation: Clean Teal (#14b8a6) -> Toxic Orange-Amber (#c2410c)
    const cleanColor = new THREE.Color(0x14b8a6);
    const acidColor = new THREE.Color(0xc2410c);
    this.streamMat.color.lerpColors(cleanColor, acidColor, this.anim.acidLevel);
    this.streamMat.emissive.lerpColors(
      new THREE.Color(0x0f766e),
      new THREE.Color(0x7c2d12),
      this.anim.acidLevel
    );

    this.amdChannelMat.color.lerpColors(
      new THREE.Color(0x38bdf8),
      new THREE.Color(0xea580c),
      this.anim.acidLevel
    );

    // Runoff particles from mine pit into stream
    for (const rp of this.runoffParticles) {
      rp.mesh.visible = this.anim.acidLevel > 0.08;
      rp.phase = (rp.phase + dt * (0.22 + this.anim.acidLevel * 0.5)) % 1;
      if (rp.phase < 0.5) {
        const t = rp.phase * 2;
        rp.mesh.position.set(3.1 - t * 2.35, 1.25 - t * 0.3, -0.25 + t * 0.75);
      } else {
        const t = (rp.phase - 0.5) * 2;
        rp.mesh.position.set(0.75 + Math.sin(t * 8) * 0.12, 0.96, 0.5 + t * 2.5);
      }
      rp.mesh.material.color.setHex(this.anim.acidLevel > 0.45 ? 0xf97316 : 0xb45309);
    }

    // Fish visibility & swimming (decline when pH drops!)
    const healthyFishCount = Math.round((1 - this.anim.acidLevel) * this.fishList.length);
    this.fishList.forEach((f, idx) => {
      f.mesh.visible = idx < healthyFishCount;
      f.mesh.position.z = f.baseZ + Math.sin(elapsed * 1.4 + f.phase) * 0.25;
    });

    // Habitat Fragmentation: vulnerable middle trees shrink/vanish as mining expands, recover with reclamation
    const clearThreshold = this.anim.miningImpact * (1 - this.anim.reclaimAmt * 0.85);
    this.forestTrees.forEach((t, idx) => {
      if (!t.vulnerable) return;
      const cutoff = ((idx % 10) + 1) / 10;
      const alive = clearThreshold < cutoff;
      const targetScale = alive ? 1 : 0.001;
      const s = t.mesh.scale.x + (targetScale - t.mesh.scale.x) * Math.min(1, dt * 6);
      t.mesh.scale.setScalar(s);
      t.mesh.visible = s > 0.04;
    });

    // Mine Reclamation & Limestone Neutralization visual toggle
    this.reclamationGroup.visible = this.anim.reclaimAmt > 0.05;
    this.reclamationGroup.scale.y = Math.max(0.05, this.anim.reclaimAmt);
  }
}
