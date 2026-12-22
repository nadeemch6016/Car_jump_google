import * as THREE from 'three';
import { CarModelId } from './types';

export interface VariantMaterials {
  paintMat: THREE.MeshPhysicalMaterial;
  stripeMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshPhysicalMaterial;
  darkTrimMat: THREE.MeshStandardMaterial;
  glossBlackMat: THREE.MeshStandardMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  hlMat: THREE.MeshStandardMaterial;
  tlMat: THREE.MeshStandardMaterial;
}

/**
 * Builds distinct low-poly 3D body shells for the selectable car models:
 * - 'gt': sleek wide-body Drift GT with swan-neck wing & full-width LED tailbar
 * - 'buggy': lifted off-road Dune Buggy with exposed roll-cage, roof lights & spare tire
 * - 'hyper': ultra-low angular Hyper Wedge supercar with twin aero fins & side scoops
 */
export function buildAltBodyVariant(
  modelId: Exclude<CarModelId, 'muscle'>,
  m: VariantMaterials,
): THREE.Group {
  const g = new THREE.Group();

  if (modelId === 'gt') {
    // Sleek low wide-body sports coupe
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.38, 4.44), m.paintMat);
    base.position.set(0, 0.24, 0.04);
    base.castShadow = true;
    g.add(base);

    // Wide fender flares
    for (const sx of [-1, 1]) {
      const flareF = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.96), m.paintMat);
      flareF.position.set(sx * 1.02, 0.26, -1.32);
      g.add(flareF);
      const flareR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 1.08), m.paintMat);
      flareR.position.set(sx * 1.04, 0.28, 1.36);
      g.add(flareR);
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 2.2), m.glossBlackMat);
      skirt.position.set(sx * 1.01, 0.07, 0.04);
      g.add(skirt);
    }

    // Sloped hood
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.14, 1.55), m.paintMat);
    hood.position.set(0, 0.45, -1.32);
    hood.rotation.x = 0.1;
    g.add(hood);

    // Swept cockpit greenhouse
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.42, 1.65), m.paintMat);
    cabin.position.set(0, 0.65, 0.18);
    cabin.castShadow = true;
    g.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.04, 0.85), m.glassMat);
    windshield.position.set(0, 0.68, -0.78);
    windshield.rotation.x = 0.48;
    g.add(windshield);

    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.92), m.glassMat);
    rearGlass.position.set(0, 0.68, 1.15);
    rearGlass.rotation.x = -0.45;
    g.add(rearGlass);

    for (const sx of [-1, 1]) {
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.28, 1.32), m.glassMat);
      sideGlass.position.set(sx * 0.78, 0.66, 0.2);
      g.add(sideGlass);
    }

    // Swan-neck GT wing
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.06, 0.34), m.glossBlackMat);
    wingBlade.position.set(0, 0.88, 2.02);
    wingBlade.rotation.x = 0.08;
    g.add(wingBlade);
    for (const sx of [-0.52, 0.52]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.16), m.darkTrimMat);
      pylon.position.set(sx, 0.66, 2.0);
      g.add(pylon);
    }

    // Center stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.015, 3.8), m.stripeMat);
    stripe.position.set(0, 0.865, 0.18);
    g.add(stripe);

    // Diffuser + full-width LED tailbar + headlights
    const rearStrip = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.085, 0.06), m.tlMat);
    rearStrip.position.set(0, 0.34, 2.27);
    g.add(rearStrip);

    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.16, 0.2), m.darkTrimMat);
    diffuser.position.set(0, 0.11, 2.24);
    g.add(diffuser);

    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.06), m.hlMat);
      hl.position.set(sx * 0.66, 0.32, -2.18);
      g.add(hl);
    }
    return g;
  }

  if (modelId === 'buggy') {
    // Lifted off-road stunt truck / rail
    const tub = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.46, 4.18), m.paintMat);
    tub.position.set(0, 0.52, 0.02);
    tub.castShadow = true;
    g.add(tub);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.22, 4.24), m.darkTrimMat);
    chassis.position.set(0, 0.26, 0.02);
    g.add(chassis);

    // Raised hood cowl
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.18, 1.38), m.paintMat);
    hood.position.set(0, 0.78, -1.24);
    hood.rotation.x = 0.08;
    g.add(hood);

    // Open-air roll cage frame
    for (const sx of [-0.76, 0.76]) {
      const aPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.78, 8), m.glossBlackMat);
      aPillar.position.set(sx, 1.06, -0.45);
      aPillar.rotation.x = 0.36;
      g.add(aPillar);

      const bPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 8), m.glossBlackMat);
      bPillar.position.set(sx, 1.08, 0.65);
      g.add(bPillar);

      const cBar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.15, 8), m.glossBlackMat);
      cBar.position.set(sx, 1.04, 1.24);
      cBar.rotation.x = -0.68;
      g.add(cBar);

      const roofRail = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.18, 8), m.glossBlackMat);
      roofRail.rotation.x = Math.PI / 2;
      roofRail.position.set(sx, 1.4, 0.16);
      g.add(roofRail);
    }

    const roofPanel = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.07, 1.06), m.paintMat);
    roofPanel.position.set(0, 1.42, 0.18);
    g.add(roofPanel);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, 0.05), m.glassMat);
    windshield.position.set(0, 1.05, -0.42);
    windshield.rotation.x = 0.32;
    g.add(windshield);

    // Roof LED rally light bar
    const lightBarFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.12, 0.14), m.glossBlackMat);
    lightBarFrame.position.set(0, 1.5, -0.26);
    g.add(lightBarFrame);
    const lightBarGlow = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.07, 0.05), m.hlMat);
    lightBarGlow.position.set(0, 1.5, -0.34);
    g.add(lightBarGlow);

    // Angled rear spare tire mounted in bed
    const spare = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.24, 16),
      m.glossBlackMat,
    );
    spare.position.set(0, 0.92, 1.58);
    spare.rotation.x = 0.72;
    g.add(spare);

    // Heavy front/rear bullbars
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.16, 0.24), m.darkTrimMat);
    rearBumper.position.set(0, 0.42, 2.15);
    g.add(rearBumper);

    for (const sx of [-0.66, 0.66]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.06), m.tlMat);
      tl.position.set(sx, 0.62, 2.12);
      g.add(tl);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.06), m.hlMat);
      hl.position.set(sx, 0.62, -2.08);
      g.add(hl);
    }
    return g;
  }

  // 'hyper': ultra-low angular wedge supercar
  const wedgeLower = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 4.52), m.paintMat);
  wedgeLower.position.set(0, 0.19, 0.04);
  wedgeLower.castShadow = true;
  g.add(wedgeLower);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.18, 1.65), m.paintMat);
  nose.position.set(0, 0.28, -1.48);
  nose.rotation.x = 0.16;
  g.add(nose);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.34, 1.92), m.glassMat);
  canopy.position.set(0, 0.48, -0.02);
  g.add(canopy);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.12, 1.04), m.paintMat);
  roofCap.position.set(0, 0.65, 0.16);
  g.add(roofCap);

  // Side aero intake blades
  for (const sx of [-1, 1]) {
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 1.48), m.glossBlackMat);
    scoop.position.set(sx * 0.96, 0.38, 0.66);
    g.add(scoop);

    const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.24, 1.38), m.paintMat);
    rearDeck.position.set(sx * 0.72, 0.44, 1.56);
    g.add(rearDeck);

    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.56), m.paintMat);
    fin.position.set(sx * 0.92, 0.66, 2.02);
    g.add(fin);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.08), m.hlMat);
    hl.position.set(sx * 0.72, 0.26, -2.26);
    g.add(hl);
  }

  // Center LMP spine fin + wide rear wing
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 1.36), m.stripeMat);
  spine.position.set(0, 0.66, 1.35);
  g.add(spine);

  const hyperWing = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.06, 0.38), m.glossBlackMat);
  hyperWing.position.set(0, 0.76, 2.12);
  g.add(hyperWing);

  // Signature razor taillights + wide diffuser
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.065, 0.06), m.tlMat);
  tailBar.position.set(0, 0.36, 2.31);
  g.add(tailBar);

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.19, 0.24), m.darkTrimMat);
  diffuser.position.set(0, 0.11, 2.26);
  g.add(diffuser);

  const centerExhaust = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.18, 12),
    m.chromeMat,
  );
  centerExhaust.rotation.x = Math.PI / 2;
  centerExhaust.position.set(0, 0.22, 2.36);
  g.add(centerExhaust);

  return g;
}

export interface AiRivalVisual {
  root: THREE.Group;
  flames: THREE.Mesh[];
  wheels: THREE.Mesh[];
}

/** Lightweight AI rival vehicle with matte anti-glare paint, glowing lights, and boost flames */
export function buildAiRivalCar(bodyHex: string): AiRivalVisual {
  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(bodyHex),
    roughness: 0.48,
    metalness: 0.28,
    envMapIntensity: 0.55,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x111926,
    roughness: 0.25,
    metalness: 0.5,
  });
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xff2a1e,
    emissive: new THREE.Color(0xff2214),
    emissiveIntensity: 2.2,
  });
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c8,
    emissive: new THREE.Color(0xffdfa0),
    emissiveIntensity: 1.8,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.92 });
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xff9e44,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.46, 4.32), bodyMat);
  lower.position.set(0, 0.52, 0);
  lower.castShadow = false;
  root.add(lower);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.44, 1.88), glassMat);
  cabin.position.set(0, 0.94, 0.14);
  root.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 1.24), bodyMat);
  roof.position.set(0, 1.18, 0.16);
  root.add(roof);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.06, 0.28), darkMat);
  wing.position.set(0, 0.92, 1.98);
  root.add(wing);

  for (const sx of [-0.66, 0.66]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.06), tlMat);
    tl.position.set(sx, 0.56, 2.18);
    root.add(tl);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.06), hlMat);
    hl.position.set(sx, 0.52, -2.18);
    root.add(hl);
  }

  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheels: THREE.Mesh[] = [];
  for (const [wx, wz] of [
    [-0.95, -1.32],
    [0.95, -1.32],
    [-0.95, 1.32],
    [0.95, 1.32],
  ]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, 0.36, wz);
    root.add(w);
    wheels.push(w);
  }

  const flameGeo = new THREE.ConeGeometry(0.085, 0.95, 8);
  flameGeo.rotateX(Math.PI / 2);
  flameGeo.translate(0, 0, 0.45);
  const flames: THREE.Mesh[] = [];
  for (const fx of [-0.52, 0.52]) {
    const f = new THREE.Mesh(flameGeo, flameMat);
    f.position.set(fx, 0.36, 2.2);
    f.visible = false;
    root.add(f);
    flames.push(f);
  }

  return { root, flames, wheels };
}
