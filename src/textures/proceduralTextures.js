import * as THREE from 'three';

// Simple deterministic pseudo-random & 2D value noise for procedural geological textures
function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, octaves = 5) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * smoothNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

// Convert lon (-180..180), lat (-90..90) to equirectangular canvas coordinates
function lonLatToXY(lon, lat, w, h) {
  const x = ((lon + 180) / 360) * w;
  const y = ((90 - lat) / 180) * h;
  return [x, y];
}

function drawPolygon(ctx, points, w, h) {
  ctx.beginPath();
  points.forEach(([lon, lat], i) => {
    const [x, y] = lonLatToXY(lon, lat, w, h);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fill();
}

// Simplified accurate continent polygons (lon, lat)
const CONTINENTS = [
  // North America
  [[-168, 66], [-152, 71], [-130, 70], [-105, 70], [-82, 65], [-64, 60], [-56, 52], [-66, 44], [-75, 36], [-81, 25], [-88, 21], [-97, 26], [-96, 19], [-84, 10], [-78, 8], [-85, 11], [-94, 16], [-105, 20], [-112, 28], [-118, 33], [-125, 42], [-126, 49], [-136, 57], [-152, 60], [-164, 59]],
  // Greenland
  [[-52, 60], [-42, 61], [-22, 70], [-18, 81], [-45, 83], [-68, 77], [-56, 68]],
  // South America
  [[-78, 9], [-68, 11], [-60, 8], [-50, 1], [-35, -6], [-38, -15], [-43, -23], [-53, -34], [-65, -42], [-68, -54], [-74, -52], [-73, -38], [-71, -18], [-81, -5], [-79, 2]],
  // Europe
  [[-9, 37], [-9, 43], [-2, 44], [-4, 48], [2, 51], [8, 54], [6, 61], [15, 69], [30, 70], [42, 67], [58, 69], [60, 56], [42, 46], [30, 46], [26, 40], [18, 40], [12, 44], [5, 43], [-4, 36]],
  // UK & Ireland
  [[-6, 50], [-2, 51], [1, 53], [-3, 58], [-6, 57]],
  // Africa
  [[-17, 15], [-13, 28], [-6, 36], [10, 37], [24, 32], [33, 31], [43, 12], [51, 11], [42, -2], [40, -15], [33, -26], [26, -34], [18, -34], [14, -22], [11, -6], [8, 4], [-5, 5], [-16, 11]],
  // Madagascar
  [[44, -25], [47, -25], [50, -13], [47, -14]],
  // Asia
  [[27, 41], [36, 37], [36, 30], [48, 30], [56, 24], [59, 22], [53, 16], [44, 13], [40, 21], [50, 26], [62, 25], [69, 22], [77, 8], [81, 16], [89, 22], [97, 16], [100, 7], [104, 2], [105, 10], [109, 13], [108, 21], [118, 24], [122, 31], [121, 38], [127, 36], [130, 42], [136, 45], [141, 53], [150, 59], [163, 60], [176, 66], [156, 70], [128, 73], [102, 76], [78, 72], [60, 69], [56, 55], [46, 46], [38, 44]],
  // Japan
  [[130, 32], [136, 34], [141, 38], [145, 44], [141, 44], [139, 39], [133, 35]],
  // Indonesia / SE Asia islands
  [[96, 5], [105, -6], [115, -8], [114, -6], [104, -1]],
  [[109, 1], [118, 5], [117, -3], [111, -3]],
  // Australia
  [[114, -22], [122, -17], [131, -12], [136, -12], [142, -11], [146, -18], [153, -27], [150, -37], [140, -38], [131, -32], [115, -34], [113, -26]],
  // New Zealand
  [[167, -46], [174, -41], [178, -37], [175, -36], [171, -43]],
  // Antarctica
  [[-180, -72], [-120, -73], [-62, -64], [-55, -72], [0, -70], [60, -68], [120, -67], [170, -72], [180, -72], [180, -90], [-180, -90]],
];

export function createEarthSurfaceTextures() {
  const w = 1024;
  const h = 512;

  // 1) Land mask canvas
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const mCtx = maskCanvas.getContext('2d');
  mCtx.fillStyle = '#000';
  mCtx.fillRect(0, 0, w, h);
  mCtx.fillStyle = '#fff';
  for (const poly of CONTINENTS) {
    drawPolygon(mCtx, poly, w, h);
  }
  // Slightly soften coastlines before perturbing with noise
  const blurCanvas = document.createElement('canvas');
  blurCanvas.width = w;
  blurCanvas.height = h;
  const bCtx = blurCanvas.getContext('2d');
  bCtx.filter = 'blur(3px)';
  bCtx.drawImage(maskCanvas, 0, 0);
  const maskData = bCtx.getImageData(0, 0, w, h).data;

  // 2) Diffuse & Bump & Roughness canvases
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d');
  const colorImg = cCtx.createImageData(w, h);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bumpCtx = bumpCanvas.getContext('2d');
  const bumpImg = bumpCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    const lat = 90 - (y / h) * 180;
    const absLat = Math.abs(lat);
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const maskVal = maskData[idx] / 255;

      const nx = (x / w) * 14;
      const ny = (y / h) * 7;
      const n1 = fbm(nx, ny, 5);
      const n2 = fbm(nx * 2.4 + 13.7, ny * 2.4 + 4.1, 4);

      const landSignal = maskVal + (n1 - 0.5) * 0.24;
      let r, g, b, elev;

      if (landSignal > 0.48) {
        // Continental crust
        const highland = Math.max(0, Math.min(1, (n2 - 0.42) * 2.2));
        // Mountain boosts near Himalayas / Andes / Rockies
        const lon = (x / w) * 360 - 180;
        const inAndes = lon > -78 && lon < -66 && lat < 8 && lat > -50;
        const inHimalayas = lon > 70 && lon < 104 && lat > 25 && lat < 39;
        const inRockies = lon > -124 && lon < -104 && lat > 30 && lat < 60;
        const mountainBoost = inAndes || inHimalayas || inRockies ? 0.45 : 0;
        const hVal = Math.min(1, highland + mountainBoost);

        if (absLat > 68 || hVal > 0.84) {
          // Ice / Snow peak
          r = 228;
          g = 236;
          b = 244;
        } else if (absLat > 16 && absLat < 34 && lon > -15 && lon < 65 && n1 > 0.42) {
          // Sahara / Arabia desert
          r = 186 + n2 * 30;
          g = 158 + n2 * 24;
          b = 112 + n2 * 18;
        } else if (absLat > 18 && absLat < 35 && lon > 115 && lon < 146) {
          // Australian outback
          r = 178 + n2 * 22;
          g = 122 + n2 * 18;
          b = 84 + n2 * 14;
        } else if (hVal > 0.55) {
          // Mountain rock
          r = 122 + hVal * 46;
          g = 110 + hVal * 38;
          b = 94 + hVal * 32;
        } else {
          // Forest / lush land
          const dryness = Math.max(0, (n1 - 0.52) * 1.4);
          r = 46 + dryness * 98 + n2 * 20;
          g = 104 + (1 - dryness) * 38 + n2 * 18;
          b = 54 + dryness * 24 + n2 * 12;
        }
        elev = 145 + hVal * 105;
      } else {
        // Oceanic crust & bathymetry
        const shelf = Math.max(0, Math.min(1, (landSignal - 0.25) / 0.23));
        const bathy = n2 * 0.5 + n1 * 0.5;
        r = 12 + shelf * 24 + bathy * 12;
        g = 46 + shelf * 56 + bathy * 22;
        b = 96 + shelf * 64 + bathy * 34;
        elev = 40 + shelf * 60 + bathy * 20;
      }

      colorImg.data[idx] = Math.min(255, Math.max(0, r));
      colorImg.data[idx + 1] = Math.min(255, Math.max(0, g));
      colorImg.data[idx + 2] = Math.min(255, Math.max(0, b));
      colorImg.data[idx + 3] = 255;

      bumpImg.data[idx] = elev;
      bumpImg.data[idx + 1] = elev;
      bumpImg.data[idx + 2] = elev;
      bumpImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(colorImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);

  // Subtle Mid-Atlantic & Pacific ridge bathymetry accents on color map
  cCtx.strokeStyle = 'rgba(255, 130, 68, 0.24)';
  cCtx.lineWidth = 2.2;
  cCtx.beginPath();
  [[-32, 65], [-36, 45], [-42, 25], [-35, 8], [-16, -2], [-14, -22], [-12, -45]].forEach(([lon, lat], i) => {
    const [x, y] = lonLatToXY(lon, lat, w, h);
    if (i === 0) cCtx.moveTo(x, y);
    else cCtx.lineTo(x, y);
  });
  cCtx.stroke();

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return { colorMap, bumpMap };
}

export function createMantleTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const n1 = fbm((x / size) * 8, (y / size) * 8, 5);
      const n2 = fbm((x / size) * 16 + n1 * 2.2, (y / size) * 16 + n1 * 1.8, 4);
      const heat = Math.min(1, Math.max(0, n2 * 1.25 - 0.12));

      img.data[idx] = Math.floor(110 + heat * 145);
      img.data[idx + 1] = Math.floor(18 + Math.pow(heat, 1.7) * 135);
      img.data[idx + 2] = Math.floor(8 + Math.pow(heat, 2.8) * 38);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createOuterCoreTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const swirl = fbm((x / size) * 6, (y / size) * 6, 4);
      const bands = Math.sin((x / size) * Math.PI * 10 + swirl * 6.5) * 0.5 + 0.5;
      const glow = 0.55 * swirl + 0.45 * bands;

      img.data[idx] = Math.floor(220 + glow * 35);
      img.data[idx + 1] = Math.floor(105 + glow * 115);
      img.data[idx + 2] = Math.floor(12 + Math.pow(glow, 2.2) * 85);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createInnerCoreTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const n = fbm((x / size) * 12, (y / size) * 12, 4);
      img.data[idx] = Math.floor(235 + n * 20);
      img.data[idx + 1] = Math.floor(195 + n * 48);
      img.data[idx + 2] = Math.floor(90 + n * 85);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createRockStrataTexture(baseColor, veinColor) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, y, size, 2 + (i % 4));
  }
  if (veinColor) {
    ctx.strokeStyle = veinColor;
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 30 + i * 38);
      ctx.bezierCurveTo(80, 15 + i * 40, 170, 50 + i * 34, size, 25 + i * 38);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
