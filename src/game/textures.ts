import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic PRNG for clean repeatable surface grain */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ProceduralTexturePack {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  asphaltRough: THREE.CanvasTexture;
  rampDeckMap: THREE.CanvasTexture;
  rampSideMap: THREE.CanvasTexture;
  concreteMap: THREE.CanvasTexture;
  warehouseMap: THREE.CanvasTexture;
  containerMap: THREE.CanvasTexture;
  dirtMap: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  plateMap: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  particleSoft: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTexturePack {
  const aniso = Math.max(1, Math.min(16, maxAnisotropy));

  // 1. Rich dark weathered highway asphalt (sharp 1px micro-aggregate, muted non-blooming lane markings)
  const [roadC, rCtx] = makeCanvas(1024, 1024);
  const rand = mulberry32(1337);
  rCtx.fillStyle = '#33363c';
  rCtx.fillRect(0, 0, 1024, 1024);

  // Subtle longitudinal paving bands
  for (let x = 0; x < 1024; x += 128) {
    rCtx.fillStyle = (x / 128) % 2 === 0 ? 'rgba(255,255,255,0.015)' : 'rgba(0,0,0,0.03)';
    rCtx.fillRect(x, 0, 128, 1024);
  }

  // Crisp fine aggregate grain (1px-2px, realistic tarmac texture)
  for (let i = 0; i < 95000; i++) {
    const x = rand() * 1024;
    const y = rand() * 1024;
    const v = 34 + Math.floor(rand() * 40);
    rCtx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    rCtx.fillRect(x, y, rand() < 0.7 ? 1 : 2, rand() < 0.7 ? 1 : 2);
  }

  // Worn rubber tire tracks in each lane (darker + glossy)
  const laneCenters = [150, 320, 704, 874];
  for (const cx of laneCenters) {
    for (const offset of [-32, 32]) {
      const grad = rCtx.createLinearGradient(cx + offset - 26, 0, cx + offset + 26, 0);
      grad.addColorStop(0, 'rgba(12,13,15,0)');
      grad.addColorStop(0.5, 'rgba(12,13,15,0.42)');
      grad.addColorStop(1, 'rgba(12,13,15,0)');
      rCtx.fillStyle = grad;
      rCtx.fillRect(cx + offset - 26, 0, 52, 1024);
    }
  }

  // Realistic tar-patched cracks
  rCtx.strokeStyle = 'rgba(16, 17, 20, 0.58)';
  rCtx.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    let px = rand() * 1024;
    let py = rand() * 1024;
    rCtx.beginPath();
    rCtx.moveTo(px, py);
    for (let s = 0; s < 6; s++) {
      px += (rand() - 0.5) * 44;
      py += rand() * 58;
      rCtx.lineTo(px, py);
    }
    rCtx.stroke();
  }

  // Median concrete apron bed
  rCtx.fillStyle = '#2d2f33';
  rCtx.fillRect(482, 0, 60, 1024);

  // Subtle shoulder lines (muted warm gray-white so bloom NEVER blows them out!)
  rCtx.fillStyle = 'rgba(182, 180, 172, 0.85)';
  rCtx.fillRect(46, 0, 9, 1024);
  rCtx.fillRect(969, 0, 9, 1024);

  // Inner golden-yellow lines flanking median
  rCtx.fillStyle = 'rgba(202, 146, 36, 0.88)';
  rCtx.fillRect(466, 0, 9, 1024);
  rCtx.fillRect(549, 0, 9, 1024);

  // Crisp dashed white lane dividers (muted reflectivity!)
  rCtx.fillStyle = 'rgba(190, 188, 180, 0.82)';
  for (let y = 24; y < 1024; y += 128) {
    rCtx.fillRect(235, y, 8, 60);
    rCtx.fillRect(781, y, 8, 60);
  }

  // Faint diagonal rumble strips on outer edges
  rCtx.fillStyle = 'rgba(18, 19, 22, 0.45)';
  for (let y = 0; y < 1024; y += 16) {
    rCtx.fillRect(26, y, 14, 6);
    rCtx.fillRect(984, y, 14, 6);
  }

  const asphaltMap = finalizeTexture(roadC, true, aniso, 1, 22);

  // 2. Asphalt micro bump & roughness maps (shiny worn tire tracks catch sunset reflections!)
  const [bumpC, bCtx] = makeCanvas(512, 512);
  const bRand = mulberry32(42);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 42000; i++) {
    const v = 86 + Math.floor(bRand() * 88);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(bRand() * 512, bRand() * 512, 2, 2);
  }
  const asphaltBump = finalizeTexture(bumpC, false, aniso, 2, 44);

  const [roughC, rgCtx] = makeCanvas(512, 512);
  rgCtx.fillStyle = '#d4d4d4'; // matte tarmac
  rgCtx.fillRect(0, 0, 512, 512);
  // Slightly smoother worn tire grooves for golden sunset sheen
  for (const cx of [75, 160, 352, 437]) {
    for (const off of [-16, 16]) {
      const g = rgCtx.createLinearGradient(cx + off - 12, 0, cx + off + 12, 0);
      g.addColorStop(0, 'rgba(212,212,212,0)');
      g.addColorStop(0.5, 'rgba(130,130,130,0.85)');
      g.addColorStop(1, 'rgba(212,212,212,0)');
      rgCtx.fillStyle = g;
      rgCtx.fillRect(cx + off - 12, 0, 24, 512);
    }
  }
  const asphaltRough = finalizeTexture(roughC, false, aniso, 1, 22);

  // 3. Vibrant golden-amber painted wood stunt ramp deck with sharp bolts & rubber skids
  const [rampC, rampCtx] = makeCanvas(512, 1024);
  const rpRand = mulberry32(9001);
  rampCtx.fillStyle = '#d49014';
  rampCtx.fillRect(0, 0, 512, 1024);

  const plankCount = 10;
  const pw = 512 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const shade = (rpRand() - 0.5) * 20;
    rampCtx.fillStyle = `rgb(${212 + shade}, ${144 + shade * 0.75}, ${22 + shade * 0.3})`;
    rampCtx.fillRect(i * pw, 0, pw - 2, 1024);
    rampCtx.fillStyle = 'rgba(54, 30, 6, 0.58)';
    rampCtx.fillRect(i * pw + pw - 2, 0, 2, 1024);
  }

  // Wood grain streaks & wear scuffs
  for (let i = 0; i < 420; i++) {
    rampCtx.fillStyle = `rgba(92, 52, 8, ${0.07 + rpRand() * 0.1})`;
    rampCtx.fillRect(rpRand() * 512, rpRand() * 1024, 1 + rpRand() * 3, 28 + rpRand() * 110);
  }

  // Steel cross-brace ribs + dark bolts
  for (let y = 100; y < 1024; y += 180) {
    rampCtx.fillStyle = 'rgba(66, 40, 10, 0.35)';
    rampCtx.fillRect(0, y, 512, 6);
    rampCtx.fillStyle = 'rgba(30, 22, 12, 0.72)';
    for (let x = 26; x < 512; x += 51.2) {
      rampCtx.beginPath();
      rampCtx.arc(x, y + 3, 3.2, 0, Math.PI * 2);
      rampCtx.fill();
    }
  }

  // Dark tire skid marks centered up the ramp
  for (const tx of [164, 348]) {
    const grad = rampCtx.createLinearGradient(tx - 32, 0, tx + 32, 0);
    grad.addColorStop(0, 'rgba(20, 16, 12, 0)');
    grad.addColorStop(0.5, 'rgba(22, 18, 14, 0.52)');
    grad.addColorStop(1, 'rgba(20, 16, 12, 0)');
    rampCtx.fillStyle = grad;
    rampCtx.fillRect(tx - 32, 0, 64, 1024);
  }

  // High-contrast launch lip black/yellow chevrons
  rampCtx.fillStyle = '#e5a41e';
  rampCtx.fillRect(0, 0, 512, 40);
  rampCtx.fillStyle = '#201a12';
  for (let x = -40; x < 560; x += 64) {
    rampCtx.beginPath();
    rampCtx.moveTo(x, 40);
    rampCtx.lineTo(x + 28, 40);
    rampCtx.lineTo(x + 48, 0);
    rampCtx.lineTo(x + 20, 0);
    rampCtx.closePath();
    rampCtx.fill();
  }
  const rampDeckMap = finalizeTexture(rampC, true, aniso, 1, 1);

  // 4. Heavy steel/timber ramp side truss
  const [rsC, rsCtx] = makeCanvas(512, 256);
  rsCtx.fillStyle = '#a86b10';
  rsCtx.fillRect(0, 0, 512, 256);
  rsCtx.strokeStyle = 'rgba(42, 24, 6, 0.72)';
  rsCtx.lineWidth = 12;
  for (let x = 0; x < 512; x += 128) {
    rsCtx.strokeRect(x + 6, 8, 116, 240);
    rsCtx.beginPath();
    rsCtx.moveTo(x + 12, 244);
    rsCtx.lineTo(x + 116, 12);
    rsCtx.stroke();
    rsCtx.beginPath();
    rsCtx.moveTo(x + 12, 12);
    rsCtx.lineTo(x + 116, 244);
    rsCtx.stroke();
  }
  const rampSideMap = finalizeTexture(rsC, true, aniso, 1, 1);

  // 5. Concrete jersey barrier texture
  const [cC, cCtx] = makeCanvas(512, 256);
  const cRand = mulberry32(2026);
  cCtx.fillStyle = '#7b766e';
  cCtx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 16000; i++) {
    const v = 96 + Math.floor(cRand() * 48);
    cCtx.fillStyle = `rgb(${v},${v - 4},${v - 9})`;
    cCtx.fillRect(cRand() * 512, cRand() * 256, 2, 2);
  }
  const grime = cCtx.createLinearGradient(0, 120, 0, 256);
  grime.addColorStop(0, 'rgba(38,34,30,0)');
  grime.addColorStop(1, 'rgba(28,24,20,0.58)');
  cCtx.fillStyle = grime;
  cCtx.fillRect(0, 120, 512, 136);
  cCtx.fillStyle = 'rgba(32,28,24,0.58)';
  cCtx.fillRect(253, 0, 5, 256);
  const concreteMap = finalizeTexture(cC, true, aniso, 4, 1);

  // 6. Corrugated industrial warehouse siding with weathered rust & subtle warm windows
  const [wC, wCtx] = makeCanvas(512, 512);
  wCtx.fillStyle = '#5c5853';
  wCtx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 14) {
    wCtx.fillStyle = 'rgba(255,244,228,0.09)';
    wCtx.fillRect(x, 0, 5, 512);
    wCtx.fillStyle = 'rgba(18,16,14,0.28)';
    wCtx.fillRect(x + 8, 0, 5, 512);
  }
  // Upper industrial clerestory windows catching warm sunset bounce
  for (let x = 36; x < 480; x += 88) {
    wCtx.fillStyle = '#252930';
    wCtx.fillRect(x, 110, 56, 42);
    wCtx.fillStyle = 'rgba(245, 166, 72, 0.42)';
    wCtx.fillRect(x + 4, 114, 48, 34);
    wCtx.strokeStyle = '#3b3c3f';
    wCtx.lineWidth = 3;
    wCtx.strokeRect(x, 110, 56, 42);
  }
  const rust = wCtx.createLinearGradient(0, 310, 0, 512);
  rust.addColorStop(0, 'rgba(92,50,28,0)');
  rust.addColorStop(1, 'rgba(66,36,20,0.52)');
  wCtx.fillStyle = rust;
  wCtx.fillRect(0, 310, 512, 202);
  const warehouseMap = finalizeTexture(wC, true, aniso, 2, 1);

  // 7. Ribbed shipping container texture
  const [ctC, ctCtx] = makeCanvas(256, 128);
  ctCtx.fillStyle = '#cccccc';
  ctCtx.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x += 10) {
    ctCtx.fillStyle = 'rgba(0,0,0,0.22)';
    ctCtx.fillRect(x, 8, 4, 112);
    ctCtx.fillStyle = 'rgba(255,255,255,0.14)';
    ctCtx.fillRect(x + 4, 8, 3, 112);
  }
  ctCtx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctCtx.lineWidth = 8;
  ctCtx.strokeRect(0, 0, 256, 128);
  const containerMap = finalizeTexture(ctC, true, aniso, 1, 1);

  // 8. Dirt road / yard texture
  const [dC, dCtx] = makeCanvas(512, 512);
  const dRand = mulberry32(555);
  dCtx.fillStyle = '#6c5842';
  dCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 24000; i++) {
    const v = (dRand() - 0.5) * 32;
    dCtx.fillStyle = `rgb(${108 + v},${88 + v * 0.85},${66 + v * 0.7})`;
    dCtx.fillRect(dRand() * 512, dRand() * 512, 2, 2);
  }
  const dirtMap = finalizeTexture(dC, true, aniso, 8, 12);

  // 9. Grass hill micro texture
  const [gC, gCtx] = makeCanvas(512, 512);
  const gRand = mulberry32(888);
  gCtx.fillStyle = '#4c5a31';
  gCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26000; i++) {
    const v = (gRand() - 0.5) * 30;
    gCtx.fillStyle = `rgb(${76 + v},${90 + v * 1.1},${48 + v * 0.65})`;
    gCtx.fillRect(gRand() * 512, gRand() * 512, 2, 3);
  }
  const grassMap = finalizeTexture(gC, true, aniso, 28, 28);

  // 10. STUNT Rear License Plate CanvasTexture (matches poster!)
  const [plC, plCtx] = makeCanvas(256, 96);
  plCtx.fillStyle = '#e6e8ec';
  plCtx.fillRect(0, 0, 256, 96);
  plCtx.strokeStyle = '#1d2430';
  plCtx.lineWidth = 8;
  plCtx.strokeRect(4, 4, 248, 88);
  plCtx.fillStyle = '#153a6e';
  plCtx.fillRect(10, 10, 236, 18);
  plCtx.fillStyle = '#ffffff';
  plCtx.font = 'bold 11px sans-serif';
  plCtx.textAlign = 'center';
  plCtx.fillText('SUNSET VALLEY', 128, 23);
  plCtx.fillStyle = '#151920';
  plCtx.font = 'bold 48px sans-serif';
  plCtx.fillText('STUNT', 128, 76);
  const plateMap = finalizeTexture(plC, true, aniso, 1, 1);
  plateMap.wrapS = THREE.ClampToEdgeWrapping;
  plateMap.wrapT = THREE.ClampToEdgeWrapping;

  // 11. Soft radial contact shadow under car
  const [sC, sCtx] = makeCanvas(256, 256);
  const sGrad = sCtx.createRadialGradient(128, 128, 18, 128, 128, 118);
  sGrad.addColorStop(0, 'rgba(6, 6, 8, 0.88)');
  sGrad.addColorStop(0.58, 'rgba(8, 8, 10, 0.48)');
  sGrad.addColorStop(1, 'rgba(8, 8, 10, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 256, 256);
  const contactShadow = finalizeTexture(sC, true, 1, 1, 1);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  // 12. Soft particle sprite for smoke / dust / nitro glow
  const [pC, pCtx] = makeCanvas(128, 128);
  const pGrad = pCtx.createRadialGradient(64, 64, 2, 64, 64, 60);
  pGrad.addColorStop(0, 'rgba(255,255,255,1)');
  pGrad.addColorStop(0.4, 'rgba(255,255,255,0.55)');
  pGrad.addColorStop(1, 'rgba(255,255,255,0)');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 128, 128);
  const particleSoft = finalizeTexture(pC, true, 1, 1, 1);
  particleSoft.wrapS = THREE.ClampToEdgeWrapping;
  particleSoft.wrapT = THREE.ClampToEdgeWrapping;

  return {
    asphaltMap,
    asphaltBump,
    asphaltRough,
    rampDeckMap,
    rampSideMap,
    concreteMap,
    warehouseMap,
    containerMap,
    dirtMap,
    grassMap,
    plateMap,
    contactShadow,
    particleSoft,
    dispose: () => {
      asphaltMap.dispose();
      asphaltBump.dispose();
      asphaltRough.dispose();
      rampDeckMap.dispose();
      rampSideMap.dispose();
      concreteMap.dispose();
      warehouseMap.dispose();
      containerMap.dispose();
      dirtMap.dispose();
      grassMap.dispose();
      plateMap.dispose();
      contactShadow.dispose();
      particleSoft.dispose();
    },
  };
}
