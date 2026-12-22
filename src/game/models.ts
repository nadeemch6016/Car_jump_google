import * as THREE from 'three';
import {
  CAR_PAINTS,
  CarConfig,
  CarModelId,
  NITRO_COLORS,
  RampDef,
  RimStyle,
  StripeStyle,
} from './types';
import { MapThemeDef } from './gameCatalog';
import { buildAltBodyVariant } from './vehicleVariants';
import {
  groundHeightAt,
  HIGHWAY_BARRIERS,
  HIGHWAY_HALF_WIDTH,
  HIGHWAY_MAX_Z,
  HIGHWAY_MIN_Z,
  STUNT_RAMPS,
} from './physics';
import { ProceduralTexturePack } from './textures';

export interface MuscleCarRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  paintMaterials: THREE.MeshPhysicalMaterial[];
  stripeMeshes: THREE.Mesh[];
  stripeMaterial: THREE.MeshStandardMaterial;
  frontLeftPivot: THREE.Group;
  frontRightPivot: THREE.Group;
  wheelMeshes: THREE.Group[];
  rimGroups: THREE.Group[];
  nitroFlames: THREE.Group[];
  nitroCoreMats: THREE.MeshBasicMaterial[];
  nitroOuterMats: THREE.MeshBasicMaterial[];
  nitroLight: THREE.PointLight;
  brakeLightMats: THREE.MeshStandardMaterial[];
  contactShadow: THREE.Mesh;
  applyConfig: (cfg: CarConfig) => void;
  setNitroIntensity: (amount: number, time: number) => void;
  setBraking: (braking: boolean) => void;
}

function buildRimSpokes(style: RimStyle, rimMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const radius = 0.235;

  const lip = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.024, 10, 24),
    rimMat,
  );
  lip.rotation.y = Math.PI / 2;
  g.add(lip);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.85, 0.014, 8, 24),
    rimMat,
  );
  innerRing.rotation.y = Math.PI / 2;
  innerRing.position.x = -0.025;
  g.add(innerRing);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.072, 0.09, 12),
    rimMat,
  );
  hub.rotation.z = Math.PI / 2;
  g.add(hub);

  const count = style === 'mesh' ? 10 : style === 'deepDish' ? 6 : 5;
  const spokeW = style === 'mesh' ? 0.020 : style === 'deepDish' ? 0.036 : 0.044;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, radius * 0.9, spokeW),
      rimMat,
    );
    spoke.position.set(
      0,
      Math.cos(angle) * radius * 0.48,
      Math.sin(angle) * radius * 0.48,
    );
    spoke.rotation.x = -angle;
    g.add(spoke);
  }
  return g;
}

function buildWheelUnit(
  side: -1 | 1,
  style: RimStyle,
  tireMat: THREE.Material,
  rimMat: THREE.Material,
  rotorMat: THREE.Material,
  caliperMat: THREE.Material,
): { spinGroup: THREE.Group; rimHolder: THREE.Group } {
  const spinGroup = new THREE.Group();
  const radius = 0.36;
  const width = 0.29;

  // Rounded-shoulder tire via Torus + Cylinder core
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 24),
    tireMat,
  );
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  spinGroup.add(tire);

  const sidewall = new THREE.Mesh(
    new THREE.TorusGeometry(radius - 0.05, 0.058, 10, 24),
    tireMat,
  );
  sidewall.rotation.y = Math.PI / 2;
  sidewall.position.x = side * (width * 0.42);
  spinGroup.add(sidewall);

  // Steel brake rotor disc
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.20, 0.20, width - 0.06, 20),
    rotorMat,
  );
  rotor.rotation.z = Math.PI / 2;
  spinGroup.add(rotor);

  // Brake caliper accent
  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.08), caliperMat);
  caliper.position.set(side * 0.05, 0.12, -0.11);
  spinGroup.add(caliper);

  // Outer spoke rim seated proudly inside sidewall torus lip so spokes catch the light
  const rimHolder = new THREE.Group();
  rimHolder.position.x = side * (width * 0.5 + 0.008);
  rimHolder.add(buildRimSpokes(style, rimMat));
  spinGroup.add(rimHolder);

  return { spinGroup, rimHolder };
}

/**
 * Showpiece fastback muscle coupe with curved beveled haunches, flush reflective glass,
 * STUNT license plate, tri-bar glowing LED taillights, diffuser aero fins, and quad exhaust nitro jets.
 */
export function buildMuscleCar(
  initialConfig: CarConfig,
  textures: ProceduralTexturePack,
): MuscleCarRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.36;
  root.add(bodyGroup);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#a8161d'),
    metalness: 0.32,
    roughness: 0.44,
    clearcoat: 0.28,
    clearcoatRoughness: 0.36,
    envMapIntensity: 0.56,
  });

  const stripeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#14171c'),
    metalness: 0.28,
    roughness: 0.30,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    roughness: 0.62,
    metalness: 0.30,
  });

  const glossBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x101318,
    metalness: 0.55,
    roughness: 0.16,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee6,
    metalness: 0.94,
    roughness: 0.16,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1320,
    metalness: 0.16,
    roughness: 0.22,
    clearcoat: 0.45,
    clearcoatRoughness: 0.24,
    envMapIntensity: 0.72,
    side: THREE.DoubleSide,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x181a1e,
    roughness: 0.90,
    metalness: 0.04,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x9aa3b2,
    metalness: 0.88,
    roughness: 0.22,
  });

  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0x7c8087,
    metalness: 0.85,
    roughness: 0.35,
  });

  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xc22026,
    metalness: 0.5,
    roughness: 0.32,
  });

  // 1. Curved beveled lower hull & sculpted side profile
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-2.22, 0.05);   // front chin lip
  hullShape.quadraticCurveTo(-2.24, 0.32, -2.04, 0.44); // curved front fascia
  hullShape.lineTo(-0.82, 0.54);   // long muscular hood
  hullShape.quadraticCurveTo(-0.22, 0.56, 0.52, 0.56); // beltline
  hullShape.lineTo(2.06, 0.52);    // rear haunch crest
  hullShape.quadraticCurveTo(2.26, 0.48, 2.24, 0.16); // curved rear bumper
  hullShape.lineTo(2.04, 0.01);    // diffuser underside
  hullShape.lineTo(-2.10, 0.01);   // lower rocker floor
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 1.80,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 3,
    curveSegments: 10,
  });
  hullGeo.rotateY(-Math.PI / 2);
  hullGeo.translate(0.90, 0, 0);
  hullGeo.computeVertexNormals();
  const mainHull = new THREE.Mesh(hullGeo, paintMat);
  mainHull.castShadow = true;
  mainHull.receiveShadow = true;
  bodyGroup.add(mainHull);

  // Subtle integrated body haunches, dark rocker skirts, door crease & recessed dark wheel wells
  const wellMat = new THREE.MeshBasicMaterial({ color: 0x0b0d10 });
  for (const s of [-1, 1]) {
    // Sleek dark lower rocker skirt between wheels
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.085, 1.98), darkTrimMat);
    skirt.position.set(s * 0.99, 0.03, 0.01);
    bodyGroup.add(skirt);

    // Sculpted lower side door crease
    const cove = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 1.62), darkTrimMat);
    cove.position.set(s * 1.01, 0.28, -0.02);
    bodyGroup.add(cove);

    // Integrated subtle upper fender shoulders (hug tightly inside the body line)
    const rearHaunch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.20, 1.24), paintMat);
    rearHaunch.position.set(s * 0.955, 0.42, 1.36);
    rearHaunch.rotation.x = 0.04;
    bodyGroup.add(rearHaunch);

    const frontHaunch = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.17, 1.18), paintMat);
    frontHaunch.position.set(s * 0.945, 0.40, -1.36);
    frontHaunch.rotation.x = -0.03;
    bodyGroup.add(frontHaunch);

    // Dark recessed wheel well arch backing tucked neatly inside body shoulders
    for (const wz of [-1.36, 1.38]) {
      const well = new THREE.Mesh(
        new THREE.CylinderGeometry(0.39, 0.39, 0.24, 18),
        wellMat,
      );
      well.rotation.z = Math.PI / 2;
      well.position.set(s * 0.79, 0.02, wz);
      bodyGroup.add(well);
    }
  }

  // Sculpted hood power bulge & twin dark air vents (flush on top of beveled hull y ~ 0.62)
  const hoodSlope = Math.atan2(0.54 - 0.44, -0.82 - -2.04); // ~0.0817 rad
  const hoodDome = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.055, 1.20), paintMat);
  hoodDome.position.set(0, 0.595, -1.30);
  hoodDome.rotation.x = hoodSlope;
  bodyGroup.add(hoodDome);
  for (const s of [-1, 1]) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.28), darkTrimMat);
    vent.position.set(s * 0.34, 0.625, -1.06);
    vent.rotation.x = hoodSlope;
    bodyGroup.add(vent);
  }

  // 2. Crisp aerodynamic fastback cabin greenhouse with STRAIGHT slopes so glass sits 100% flush!
  // Shape coords: (x = z along car from front - to rear +, y = height)
  const cabinFrontZ = -0.80;
  const cabinFrontY = 0.54;
  const roofFrontZ = -0.08;
  const roofFrontY = 0.99;
  const roofRearZ = 0.56;
  const roofRearY = 0.99;
  const cabinRearZ = 1.68;
  const cabinRearY = 0.55;
  const cabinBevelSize = 0.04;
  const cabinBevelThick = 0.08;

  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(cabinFrontZ, 0.48);
  cabinShape.lineTo(cabinFrontZ, cabinFrontY);
  cabinShape.lineTo(roofFrontZ, roofFrontY);
  cabinShape.lineTo(roofRearZ, roofRearY);
  cabinShape.lineTo(cabinRearZ, cabinRearY);
  cabinShape.lineTo(cabinRearZ, 0.46);
  cabinShape.closePath();

  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: 1.44,
    bevelEnabled: true,
    bevelThickness: cabinBevelThick,
    bevelSize: cabinBevelSize,
    bevelSegments: 2,
  });
  cabinGeo.rotateY(-Math.PI / 2);
  cabinGeo.translate(0.72, 0, 0);
  cabinGeo.computeVertexNormals();
  const cabinMesh = new THREE.Mesh(cabinGeo, paintMat);
  cabinMesh.castShadow = true;
  bodyGroup.add(cabinMesh);

  // Exact flush rear fastback glass + gloss-black trim frame (zero red bleed-through!)
  const rdz = cabinRearZ - roofRearZ;
  const rdy = cabinRearY - roofRearY;
  const rearLen = Math.hypot(rdz, rdy);
  const rearNY = rdz / rearLen;
  const rearNZ = -rdy / rearLen;
  const rearNormalOffset = cabinBevelSize + 0.014;
  const rearMidZ = (roofRearZ + cabinRearZ) * 0.5 + rearNZ * rearNormalOffset;
  const rearMidY = (roofRearY + cabinRearY) * 0.5 + rearNY * rearNormalOffset;
  const rearRotX = -Math.atan2(rearNY, rearNZ);

  const rearTrim = new THREE.Mesh(new THREE.PlaneGeometry(1.38, rearLen - 0.06), glossBlackMat);
  rearTrim.position.set(0, rearMidY - rearNY * 0.005, rearMidZ - rearNZ * 0.005);
  rearTrim.rotation.set(rearRotX, 0, 0);
  bodyGroup.add(rearTrim);

  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.26, rearLen - 0.14), glassMat);
  rearGlass.position.set(0, rearMidY, rearMidZ);
  rearGlass.rotation.set(rearRotX, 0, 0);
  bodyGroup.add(rearGlass);

  // Exact flush front windshield + gloss-black trim frame
  const fdz = roofFrontZ - cabinFrontZ;
  const fdy = roofFrontY - cabinFrontY;
  const frontLen = Math.hypot(fdz, fdy);
  const frontNY = fdz / frontLen;
  const frontNZ = -fdy / frontLen;
  const frontNormalOffset = cabinBevelSize + 0.014;
  const frontMidZ = (cabinFrontZ + roofFrontZ) * 0.5 + frontNZ * frontNormalOffset;
  const frontMidY = (cabinFrontY + roofFrontY) * 0.5 + frontNY * frontNormalOffset;
  const frontRotX = -Math.atan2(frontNY, frontNZ);

  const frontTrim = new THREE.Mesh(new THREE.PlaneGeometry(1.38, frontLen - 0.05), glossBlackMat);
  frontTrim.position.set(0, frontMidY - frontNY * 0.005, frontMidZ - frontNZ * 0.005);
  frontTrim.rotation.set(frontRotX, 0, 0);
  bodyGroup.add(frontTrim);

  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.26, frontLen - 0.13), glassMat);
  frontGlass.position.set(0, frontMidY, frontMidZ);
  frontGlass.rotation.set(frontRotX, 0, 0);
  bodyGroup.add(frontGlass);

  // Trapezoidal side window glass matching fastback profile + B-pillar + mirrors
  const sideWinShape = new THREE.Shape();
  sideWinShape.moveTo(-0.56, 0.62);
  sideWinShape.lineTo(-0.04, 0.93);
  sideWinShape.lineTo(0.56, 0.93);
  sideWinShape.lineTo(1.20, 0.64);
  sideWinShape.closePath();
  const sideWinGeo = new THREE.ExtrudeGeometry(sideWinShape, {
    depth: 0.025,
    bevelEnabled: false,
  });
  sideWinGeo.rotateY(-Math.PI / 2);

  for (const s of [-1, 1]) {
    const sideGlass = new THREE.Mesh(sideWinGeo, glassMat);
    // Cabin outer bevel face sits at ±(0.72 + 0.08) = ±0.80
    sideGlass.position.set(s === 1 ? 0.815 : -0.79, 0, 0);
    bodyGroup.add(sideGlass);

    // Sleek dark B-pillar divider
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.30, 0.065), glossBlackMat);
    bPillar.position.set(s * 0.815, 0.77, 0.36);
    bodyGroup.add(bPillar);

    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.075), darkTrimMat);
    mirrorArm.position.set(s * 0.95, 0.59, -0.44);
    bodyGroup.add(mirrorArm);
    const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.095, 0.14), paintMat);
    mirrorCap.position.set(s * 1.05, 0.62, -0.44);
    bodyGroup.add(mirrorCap);
  }

  // 3. Sculpted rear ducktail lip spoiler (flush on trunk)
  const spoilerGeo = new THREE.BoxGeometry(1.88, 0.075, 0.24);
  const spoiler = new THREE.Mesh(spoilerGeo, glossBlackMat);
  spoiler.position.set(0, 0.62, 2.13);
  spoiler.rotation.x = 0.26;
  spoiler.castShadow = true;
  bodyGroup.add(spoiler);

  // 4. Gloss black rear deck bezel + iconic tri-bar glowing LED taillights + center badge
  const rearBezel = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.25, 0.09), glossBlackMat);
  rearBezel.position.set(0, 0.38, 2.31);
  bodyGroup.add(rearBezel);

  // Small metallic chrome badge right in the middle of the taillight bar
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.04), chromeMat);
  badge.position.set(0, 0.38, 2.36);
  bodyGroup.add(badge);

  const brakeLightMats: THREE.MeshStandardMaterial[] = [];
  for (const side of [-1, 1]) {
    const tlMat = new THREE.MeshStandardMaterial({
      color: 0xff2218,
      emissive: new THREE.Color(0xff1e10),
      emissiveIntensity: 2.5,
      roughness: 0.14,
    });
    brakeLightMats.push(tlMat);
    for (let bar = 0; bar < 3; bar++) {
      const xPos = side * (0.48 + bar * 0.155);
      const triBar = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.195, 0.05), tlMat);
      triBar.position.set(xPos, 0.38, 2.355);
      triBar.rotation.z = side * -0.14;
      bodyGroup.add(triBar);
    }
  }

  // 5. Recessed lower rear diffuser + 4 vertical aero fins + STUNT license plate!
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.23, 0.22), darkTrimMat);
  diffuser.position.set(0, 0.115, 2.27);
  bodyGroup.add(diffuser);

  for (const fx of [-0.30, -0.10, 0.10, 0.30]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.14, 0.22), glossBlackMat);
    fin.position.set(fx, 0.06, 2.31);
    bodyGroup.add(fin);
  }

  // STUNT License Plate (matches poster!)
  const plateMat = new THREE.MeshStandardMaterial({
    map: textures.plateMap,
    color: 0xffffff,
    roughness: 0.38,
    metalness: 0.12,
  });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.17), plateMat);
  plate.position.set(0, 0.17, 2.39);
  bodyGroup.add(plate);

  // 6. Quad chrome exhaust tips nested in dark diffuser pockets + sleek cyan plasma nitro jets
  const exhaustXs = [-0.66, -0.50, 0.50, 0.66];
  const nitroFlames: THREE.Group[] = [];
  const nitroCoreMats: THREE.MeshBasicMaterial[] = [];
  const nitroOuterMats: THREE.MeshBasicMaterial[] = [];

  for (const ex of exhaustXs) {
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.062, 0.22, 14),
      chromeMat,
    );
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.075, 2.34);
    bodyGroup.add(pipe);

    const innerHole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.043, 0.043, 0.06, 10),
      wellMat,
    );
    innerHole.rotation.x = Math.PI / 2;
    innerHole.position.set(ex, 0.075, 2.43);
    bodyGroup.add(innerHole);

    // Tapered cyan plasma jet cone pair anchored cleanly inside the tip
    const flameGroup = new THREE.Group();
    flameGroup.position.set(ex, 0.075, 2.42);

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xc2fbff,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const outerMat = new THREE.MeshBasicMaterial({
      color: 0x00b8ff,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    nitroCoreMats.push(coreMat);
    nitroOuterMats.push(outerMat);

    const coreGeo = new THREE.ConeGeometry(0.042, 0.66, 10);
    coreGeo.rotateX(Math.PI / 2);
    coreGeo.translate(0, 0, 0.32);
    flameGroup.add(new THREE.Mesh(coreGeo, coreMat));

    const outerGeo = new THREE.ConeGeometry(0.082, 1.05, 12);
    outerGeo.rotateX(Math.PI / 2);
    outerGeo.translate(0, 0, 0.50);
    flameGroup.add(new THREE.Mesh(outerGeo, outerMat));

    flameGroup.visible = false;
    bodyGroup.add(flameGroup);
    nitroFlames.push(flameGroup);
  }

  // Cyan bounce glow under exhausts on highway asphalt
  const nitroLight = new THREE.PointLight(0x00d9ff, 0, 12, 1.7);
  nitroLight.position.set(0, 0.18, 2.95);
  bodyGroup.add(nitroLight);

  // Front headlights & chin splitter
  const frontSplitter = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.06, 0.26), glossBlackMat);
  frontSplitter.position.set(0, 0.025, -2.23);
  bodyGroup.add(frontSplitter);
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xfff1cc,
    emissive: new THREE.Color(0xffdfa0),
    emissiveIntensity: 2.2,
  });
  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.075, 0.06), hlMat);
    hl.position.set(side * 0.68, 0.35, -2.25);
    bodyGroup.add(hl);
  }

  // 7. Thin flush racing stripes (twin / single / none) across hood, roof, and trunk
  const stripeMeshes: THREE.Mesh[] = [];
  const stripeConfigs = [
    { x: -0.175, y: 0.628, z: -1.30, rx: hoodSlope, w: 0.165, l: 1.18 },
    { x: 0.175, y: 0.628, z: -1.30, rx: hoodSlope, w: 0.165, l: 1.18 },
    { x: -0.175, y: 1.033, z: 0.24, rx: 0, w: 0.165, l: 0.66 },
    { x: 0.175, y: 1.033, z: 0.24, rx: 0, w: 0.165, l: 0.66 },
    { x: -0.175, y: 0.618, z: 1.88, rx: 0.03, w: 0.165, l: 0.44 },
    { x: 0.175, y: 0.618, z: 1.88, rx: 0.03, w: 0.165, l: 0.44 },
  ];
  for (const sc of stripeConfigs) {
    const sm = new THREE.Mesh(new THREE.BoxGeometry(sc.w, 0.008, sc.l), stripeMat);
    sm.position.set(sc.x, sc.y, sc.z);
    sm.rotation.x = sc.rx;
    sm.material.polygonOffset = true;
    sm.material.polygonOffsetFactor = -1;
    bodyGroup.add(sm);
    stripeMeshes.push(sm);
  }

  // 8. Four Detailed Wheel Assemblies (FL, FR, RL, RR)
  const frontLeftPivot = new THREE.Group();
  frontLeftPivot.position.set(-0.96, 0.36, -1.36);
  const frontRightPivot = new THREE.Group();
  frontRightPivot.position.set(0.96, 0.36, -1.36);
  root.add(frontLeftPivot, frontRightPivot);

  const fl = buildWheelUnit(-1, initialConfig.rimStyle, tireMat, rimMat, rotorMat, caliperMat);
  frontLeftPivot.add(fl.spinGroup);
  const fr = buildWheelUnit(1, initialConfig.rimStyle, tireMat, rimMat, rotorMat, caliperMat);
  frontRightPivot.add(fr.spinGroup);

  const rl = buildWheelUnit(-1, initialConfig.rimStyle, tireMat, rimMat, rotorMat, caliperMat);
  rl.spinGroup.position.set(-0.97, 0.36, 1.38);
  root.add(rl.spinGroup);

  const rr = buildWheelUnit(1, initialConfig.rimStyle, tireMat, rimMat, rotorMat, caliperMat);
  rr.spinGroup.position.set(0.97, 0.36, 1.38);
  root.add(rr.spinGroup);

  const wheelMeshes = [fl.spinGroup, fr.spinGroup, rl.spinGroup, rr.spinGroup];
  const rimGroups = [fl.rimHolder, fr.rimHolder, rl.rimHolder, rr.rimHolder];

  // 9. Soft radial contact shadow plane directly beneath car
  const shadowGeo = new THREE.PlaneGeometry(3.6, 6.1);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.035;
  root.add(contactShadow);

  // Reparent muscle body meshes into muscleGroup (keeping nitroFlames & nitroLight always visible on bodyGroup!)
  const keepAlways = new Set<THREE.Object3D>([...nitroFlames, nitroLight]);
  const muscleGroup = new THREE.Group();
  for (const child of [...bodyGroup.children]) {
    if (!keepAlways.has(child)) {
      bodyGroup.remove(child);
      muscleGroup.add(child);
    }
  }
  bodyGroup.add(muscleGroup);

  const variantMats = {
    paintMat,
    stripeMat,
    glassMat,
    darkTrimMat,
    glossBlackMat,
    chromeMat,
    hlMat,
    tlMat: brakeLightMats[0],
  };
  const variantGroups: Record<CarModelId, THREE.Group> = {
    muscle: muscleGroup,
    gt: buildAltBodyVariant('gt', variantMats),
    buggy: buildAltBodyVariant('buggy', variantMats),
    hyper: buildAltBodyVariant('hyper', variantMats),
  };
  bodyGroup.add(variantGroups.gt, variantGroups.buggy, variantGroups.hyper);

  let currentRimStyle: RimStyle = initialConfig.rimStyle;

  const applyConfig = (cfg: CarConfig) => {
    const paint = CAR_PAINTS.find((p) => p.id === cfg.paintId) ?? CAR_PAINTS[0];
    paintMat.color.set(paint.bodyHex);
    stripeMat.color.set(paint.stripeHex);

    const activeModel: CarModelId = cfg.modelId || 'muscle';
    (Object.keys(variantGroups) as CarModelId[]).forEach((mId) => {
      variantGroups[mId].visible = mId === activeModel;
    });

    const nitro = NITRO_COLORS.find((n) => n.id === cfg.nitroColorId) ?? NITRO_COLORS[0];
    nitroCoreMats.forEach((m) => m.color.set(nitro.coreHex));
    nitroOuterMats.forEach((m) => m.color.set(nitro.glowHex));
    nitroLight.color.set(nitro.glowHex);

    const style: StripeStyle = cfg.stripeStyle;
    stripeMeshes.forEach((m, idx) => {
      const isLeft = idx % 2 === 0;
      if (style === 'none') {
        m.visible = false;
      } else if (style === 'twin') {
        m.visible = true;
        m.position.x = isLeft ? -0.175 : 0.175;
        m.scale.x = 1.0;
      } else {
        m.visible = isLeft;
        m.position.x = 0;
        m.scale.x = 1.85;
      }
    });

    if (cfg.rimStyle !== currentRimStyle) {
      currentRimStyle = cfg.rimStyle;
      rimGroups.forEach((holder) => {
        while (holder.children.length > 0) {
          holder.remove(holder.children[0]);
        }
        holder.add(buildRimSpokes(cfg.rimStyle, rimMat));
      });
    }
  };

  applyConfig(initialConfig);

  const setNitroIntensity = (amount: number, time: number) => {
    const active = amount > 0.02;
    for (let i = 0; i < nitroFlames.length; i++) {
      const fg = nitroFlames[i];
      fg.visible = active;
      if (active) {
        const flicker = 0.88 + Math.sin(time * 58 + i * 1.9) * 0.12;
        const lenScale = (0.42 + amount * 0.62) * flicker;
        const radScale = 0.78 + amount * 0.24;
        fg.scale.set(radScale, radScale, lenScale);
      }
    }
    nitroLight.intensity = active ? 2.8 * amount : 0;
  };

  const setBraking = (braking: boolean) => {
    const intensity = braking ? 4.4 : 2.3;
    for (let i = 0; i < brakeLightMats.length; i++) {
      brakeLightMats[i].emissiveIntensity = intensity;
    }
  };

  return {
    root,
    bodyGroup,
    paintMaterials: [paintMat],
    stripeMeshes,
    stripeMaterial: stripeMat,
    frontLeftPivot,
    frontRightPivot,
    wheelMeshes,
    rimGroups,
    nitroFlames,
    nitroCoreMats,
    nitroOuterMats,
    nitroLight,
    brakeLightMats,
    contactShadow,
    applyConfig,
    setNitroIntensity,
    setBraking,
  };
}

/** Bright golden-yellow stunt ramp with heavy steel side bracing & skid-marked deck */
export function buildStuntRamp(def: RampDef, textures: ProceduralTexturePack): THREE.Group {
  const g = new THREE.Group();
  const baseY = groundHeightAt(def.x, def.z);
  g.position.set(def.x, baseY, def.z);

  const halfW = def.width * 0.5;
  const halfL = def.length * 0.5;
  const segs = 12;

  const shape = new THREE.Shape();
  shape.moveTo(-halfL, 0);
  shape.lineTo(halfL, 0);
  shape.lineTo(halfL, def.height);
  for (let i = segs - 1; i >= 0; i--) {
    const t = i / segs;
    const eased = 0.25 * t * t + 0.75 * t;
    shape.lineTo(-halfL + t * def.length, def.height * eased);
  }
  shape.closePath();

  const sideMat = new THREE.MeshStandardMaterial({
    map: textures.rampSideMap,
    color: 0xffffff,
    roughness: 0.76,
    metalness: 0.14,
  });

  const wedgeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: def.width,
    bevelEnabled: false,
  });
  wedgeGeo.rotateY(def.direction === -1 ? Math.PI / 2 : -Math.PI / 2);
  wedgeGeo.translate(def.direction === -1 ? -halfW : halfW, 0, 0);
  wedgeGeo.computeVertexNormals();

  const wedge = new THREE.Mesh(wedgeGeo, sideMat);
  wedge.castShadow = true;
  wedge.receiveShadow = true;
  g.add(wedge);

  const deckGeo = new THREE.PlaneGeometry(def.width, def.length, 1, segs);
  deckGeo.rotateX(-Math.PI / 2);
  const posAttr = deckGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const zVal = posAttr.getZ(i);
    const t =
      def.direction === -1
        ? (halfL - zVal) / def.length
        : (zVal + halfL) / def.length;
    const cT = Math.max(0, Math.min(1, t));
    const eased = 0.25 * cT * cT + 0.75 * cT;
    posAttr.setY(i, def.height * eased + 0.03);
  }
  deckGeo.computeVertexNormals();

  const deckMat = new THREE.MeshStandardMaterial({
    map: textures.rampDeckMap,
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.receiveShadow = true;
  g.add(deck);

  // Dark steel corner trim rails
  const steelTrimMat = new THREE.MeshStandardMaterial({
    color: 0x3b352c,
    roughness: 0.55,
    metalness: 0.65,
  });
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, def.height, 0.22), steelTrimMat);
    post.position.set(
      side * (halfW - 0.07),
      def.height * 0.5,
      def.direction === -1 ? -halfL + 0.14 : halfL - 0.14,
    );
    post.castShadow = true;
    g.add(post);
  }

  return g;
}

/**
 * Dramatic twilight-amber sunset sky dome clamped smoothly to prevent HDR whiteout bloom!
 * Deep slate-blue zenith -> dusty violet mid-sky -> glowing fiery orange-gold horizon.
 */
export function buildSunsetSkyDome(sunDir: THREE.Vector3): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(820, 36, 22);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: true,
    uniforms: {
      uSunDir: { value: sunDir.clone().normalize() },
      uZenithColor: { value: new THREE.Color('#1f3254') },
      uMidColor: { value: new THREE.Color('#6b4f6e') },
      uHorizonColor: { value: new THREE.Color('#e88a38') },
      uSunGlowColor: { value: new THREE.Color('#ffaf52') },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunGlowColor;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);

        // Rich sunset gradient from fiery orange horizon through lavender twilight to deep slate blue
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        col = mix(col, uZenithColor, smoothstep(0.20, 0.72, h));

        // Layered perspective sunset clouds with glowing golden rims
        if (dir.y > 0.015) {
          vec2 cuv = dir.xz / (dir.y + 0.16) * 1.1;
          float n = noise(cuv) * 0.52 + noise(cuv * 2.15 + 3.7) * 0.28 + noise(cuv * 4.8 - 1.9) * 0.20;
          float mask = smoothstep(0.46, 0.84, n) * smoothstep(0.015, 0.12, h) * (1.0 - smoothstep(0.40, 0.82, h));
          float towardSun = pow(max(dot(dir, uSunDir), 0.0), 2.8);
          vec3 cloudDark = vec3(0.32, 0.25, 0.36);
          vec3 cloudLit = vec3(1.0, 0.68, 0.34);
          vec3 cloudCol = mix(cloudDark, cloudLit, 0.25 + 0.75 * towardSun);
          col = mix(col, cloudCol, mask * 0.68);
        }

        // Restrained, gorgeous solar glow clamped safely below bloom blowout threshold!
        float sunDot = max(dot(dir, uSunDir), 0.0);
        col += uSunGlowColor * pow(sunDot, 10.0) * 0.26;
        col += vec3(1.0, 0.76, 0.38) * pow(sunDot, 64.0) * 0.38;
        col += vec3(1.0, 0.94, 0.78) * smoothstep(0.9988, 0.9995, sunDot) * 0.82;

        // Hard safety clamp so sky never causes whiteout glare on mobile GPUs
        col = clamp(col, vec3(0.0), vec3(1.08));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(skyGeo, skyMat);
}

/** Generate a crisp roadside highway sign canvas texture */
function createRoadSignTexture(title: string, subtitle: string, accentHex = '#f5b82e'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f3d2e';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#e8eef0';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, c.width - 24, c.height - 24);
  ctx.fillStyle = accentHex;
  ctx.fillRect(28, 30, 12, c.height - 60);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 58, 76);
  ctx.fillStyle = '#d1fae5';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(subtitle, 58, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Build terrain, highway, instanced barriers/lamps/posts, bridges, roadside signs, industrial base, water tower, radio tower & layered pines */
export function buildWorldEnvironment(
  textures: ProceduralTexturePack,
  initialTreeCount = 310,
): {
  group: THREE.Group;
  towerBeacon: THREE.Mesh;
  setTreeCount: (count: number) => void;
  applyMapTheme: (theme: MapThemeDef) => void;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTex: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // 1. Sculpted rolling valley terrain mesh with rich grass, dirt & rock blending
  const terrainW = 460;
  const terrainL = 620;
  const terrainGeo = trackGeo(new THREE.PlaneGeometry(terrainW, terrainL, 96, 128));
  terrainGeo.rotateX(-Math.PI / 2);
  terrainGeo.translate(0, 0, -135);

  const pos = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = new THREE.Color('#5a6738');
  const cGrassDark = new THREE.Color('#3b4826');
  const cDirt = new THREE.Color('#7f6549');
  const cRock = new THREE.Color('#6b635a');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = groundHeightAt(x, z);
    pos.setY(i, h);

    const inYard = x <= -12 && x >= -70 && z >= -220 && z <= -38;
    const yardBlend = inYard ? 0.85 : 0;
    const slopeCheck = Math.abs(groundHeightAt(x + 2, z) - h) + Math.abs(groundHeightAt(x, z + 2) - h);
    const rockBlend = Math.min(1, Math.max(0, (slopeCheck - 0.85) * 0.78));
    const grassMix = Math.sin(x * 0.05) * Math.cos(z * 0.04) * 0.5 + 0.5;

    tmpColor.copy(cGrass).lerp(cGrassDark, grassMix);
    tmpColor.lerp(cDirt, yardBlend);
    tmpColor.lerp(cRock, rockBlend * 0.85);
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = trackMat(new THREE.MeshStandardMaterial({
    map: textures.grassMap,
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.25,
  }));
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.frustumCulled = true;
  group.add(terrainMesh);

  // 2. Distant atmospheric mountain silhouette ring behind valley horizon (instanced shared ConeGeometry)
  const mountainMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x3b3544,
    roughness: 0.95,
    metalness: 0.0,
    envMapIntensity: 0.15,
  }));
  const mtnPositions = [
    [-210, -410, 95, 62],
    [-95, -455, 110, 74],
    [35, -470, 120, 52],
    [165, -430, 105, 68],
    [275, -330, 95, 58],
    [-275, -260, 88, 54],
  ];
  const mtnGeo = trackGeo(new THREE.ConeGeometry(1, 1, 7));
  const mtnIM = new THREE.InstancedMesh(mtnGeo, mountainMat, mtnPositions.length);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < mtnPositions.length; i++) {
    const [mx, mz, rad, mh] = mtnPositions[i];
    dummy.position.set(mx, mh * 0.36 - 8, mz);
    dummy.rotation.set(0, mx * 0.03, 0);
    dummy.scale.set(rad, mh, rad);
    dummy.updateMatrix();
    mtnIM.setMatrixAt(i, dummy.matrix);
  }
  mtnIM.instanceMatrix.needsUpdate = true;
  mtnIM.computeBoundingSphere();
  mtnIM.frustumCulled = true;
  group.add(mtnIM);

  // 3. Divided dark weathered asphalt highway
  const roadLen = HIGHWAY_MAX_Z - HIGHWAY_MIN_Z;
  const roadGeo = trackGeo(new THREE.PlaneGeometry(HIGHWAY_HALF_WIDTH * 2, roadLen));
  roadGeo.rotateX(-Math.PI / 2);
  const roadMat = trackMat(new THREE.MeshStandardMaterial({
    map: textures.asphaltMap,
    bumpMap: textures.asphaltBump,
    bumpScale: 0.028,
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.02,
    envMapIntensity: 0.24,
  }));
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.position.set(0, 0.05, (HIGHWAY_MIN_Z + HIGHWAY_MAX_Z) * 0.5);
  road.receiveShadow = true;
  road.frustumCulled = true;
  group.add(road);

  // 4. Dirt service yard next to industrial warehouses
  const dirtGeo = trackGeo(new THREE.PlaneGeometry(34, 165));
  dirtGeo.rotateX(-Math.PI / 2);
  const dirtMat = trackMat(new THREE.MeshStandardMaterial({
    map: textures.dirtMap,
    color: 0xffffff,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.2,
  }));
  const dirtYard = new THREE.Mesh(dirtGeo, dirtMat);
  dirtYard.position.set(-34, 0.06, -128);
  dirtYard.receiveShadow = true;
  dirtYard.frustumCulled = true;
  group.add(dirtYard);

  // 5. Instanced Concrete Jersey Barriers (single draw call for all highway barriers!)
  const barrierMat = trackMat(new THREE.MeshStandardMaterial({
    map: textures.concreteMap,
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.03,
    envMapIntensity: 0.25,
  }));
  const wallBarriers = HIGHWAY_BARRIERS.filter((b) => b.height <= 1.5);
  const unitBoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const barrierIM = new THREE.InstancedMesh(unitBoxGeo, barrierMat, wallBarriers.length);
  for (let i = 0; i < wallBarriers.length; i++) {
    const b = wallBarriers[i];
    dummy.position.set(b.x, b.height * 0.5, b.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(b.halfW * 2, b.height, b.halfL * 2);
    dummy.updateMatrix();
    barrierIM.setMatrixAt(i, dummy.matrix);
  }
  barrierIM.instanceMatrix.needsUpdate = true;
  barrierIM.computeBoundingSphere();
  barrierIM.castShadow = true;
  barrierIM.receiveShadow = true;
  barrierIM.frustumCulled = true;
  group.add(barrierIM);

  // 5b. Instanced Coastal / Shoulder Guardrail Beams & Reflective Guide Posts
  const steelBeamMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x8f98a6,
    metalness: 0.72,
    roughness: 0.42,
  }));
  const reflectorAmberMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffd066,
    emissive: new THREE.Color(0xff9e2c),
    emissiveIntensity: 1.85,
  }));
  const postPositions: number[] = [];
  for (let z = -316; z <= 70; z += 14) {
    postPositions.push(z);
  }
  const railPostGeo = trackGeo(new THREE.BoxGeometry(0.14, 1.32, 0.14));
  const railCapGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.22, 0.12));
  const postIM = new THREE.InstancedMesh(railPostGeo, steelBeamMat, postPositions.length);
  const reflectorIM = new THREE.InstancedMesh(railCapGeo, reflectorAmberMat, postPositions.length);
  for (let i = 0; i < postPositions.length; i++) {
    const z = postPositions[i];
    dummy.position.set(11.4, 0.66, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postIM.setMatrixAt(i, dummy.matrix);

    dummy.position.set(11.24, 1.24, z);
    dummy.updateMatrix();
    reflectorIM.setMatrixAt(i, dummy.matrix);
  }
  postIM.instanceMatrix.needsUpdate = true;
  postIM.computeBoundingSphere();
  postIM.frustumCulled = true;
  reflectorIM.instanceMatrix.needsUpdate = true;
  reflectorIM.computeBoundingSphere();
  reflectorIM.frustumCulled = true;
  group.add(postIM, reflectorIM);

  // Continuous metallic rail strip capping east shoulder jersey barrier
  const eastRailGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.24, 392));
  const eastRail = new THREE.Mesh(eastRailGeo, steelBeamMat);
  eastRail.position.set(11.12, 1.12, -122);
  eastRail.frustumCulled = true;
  group.add(eastRail);

  // 6. Instanced Highway Street Lamps (3 draw calls total instead of 27!)
  const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c3036, metalness: 0.72, roughness: 0.38 }));
  const lampHeadMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xffd584,
    emissive: new THREE.Color(0xff9d36),
    emissiveIntensity: 1.55,
  }));
  const lampZs: number[] = [];
  for (let z = -310; z <= 55; z += 44) {
    lampZs.push(z);
  }
  const lampPoleGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.14, 7.6, 8));
  const lampArmGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.12, 0.12));
  const lampHeadGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.15, 0.28));

  const poleIM = new THREE.InstancedMesh(lampPoleGeo, poleMat, lampZs.length);
  const armIM = new THREE.InstancedMesh(lampArmGeo, poleMat, lampZs.length);
  const headIM = new THREE.InstancedMesh(lampHeadGeo, lampHeadMat, lampZs.length);
  for (let i = 0; i < lampZs.length; i++) {
    const z = lampZs[i];
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);

    dummy.position.set(12.2, 3.8, z);
    dummy.updateMatrix();
    poleIM.setMatrixAt(i, dummy.matrix);

    dummy.position.set(11.2, 7.5, z);
    dummy.updateMatrix();
    armIM.setMatrixAt(i, dummy.matrix);

    dummy.position.set(10.35, 7.38, z);
    dummy.updateMatrix();
    headIM.setMatrixAt(i, dummy.matrix);
  }
  [poleIM, armIM, headIM].forEach((im) => {
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.frustumCulled = true;
    group.add(im);
  });

  // 6b. Distinct Navigation Landmarks: 2 Steel Highway Overpass Bridges + North Arch + Roadside Signs
  const accentStripMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 1.5,
  }));
  const concretePierMat = trackMat(new THREE.MeshStandardMaterial({
    map: textures.concreteMap,
    color: 0xcbd5e1,
    roughness: 0.88,
    metalness: 0.08,
  }));

  const buildOverpassBridge = (z: number, title: string, accentHex: string) => {
    const bridge = new THREE.Group();
    bridge.position.set(0, 0, z);
    // Piers match HIGHWAY_BARRIERS collision boxes at x: ±13.6
    const pierGeo = trackGeo(new THREE.BoxGeometry(1.8, 9.6, 2.4));
    for (const sx of [-13.6, 13.6]) {
      const pier = new THREE.Mesh(pierGeo, concretePierMat);
      pier.position.set(sx, 4.8, 0);
      pier.castShadow = true;
      pier.receiveShadow = true;
      bridge.add(pier);
    }
    // Elevated truss span deck (clear height ~8.6m so mega ramp jumps pass underneath!)
    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(30.4, 1.35, 3.2)), poleMat);
    deck.position.set(0, 9.4, 0);
    deck.castShadow = true;
    bridge.add(deck);

    // Top steel guard rail beams
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(30.6, 0.28, 0.28)), steelBeamMat);
    rail.position.set(0, 10.3, 1.48);
    bridge.add(rail);
    const railBack = rail.clone();
    railBack.position.z = -1.48;
    bridge.add(railBack);

    // Glowing clearance strip facing northbound players
    const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24.0, 0.16, 0.12)), accentStripMat);
    strip.position.set(0, 8.75, 1.62);
    bridge.add(strip);

    // Overhead highway landmark gantry sign
    const signTex = createRoadSignTexture(title, 'EXPRESS LANE ▲', accentHex);
    disposableTex.push(signTex);
    const signMat = trackMat(new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.48,
      metalness: 0.15,
    }));
    const signPanel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.2, 2.2)), signMat);
    signPanel.position.set(4.8, 9.65, 1.68);
    bridge.add(signPanel);

    group.add(bridge);
  };

  buildOverpassBridge(-120, 'GANTRY BRIDGE', '#38bdf8');
  buildOverpassBridge(-240, 'APEX OVERPASS', '#f5b82e');

  // North turnaround landmark arch at z = -328
  const northArch = new THREE.Group();
  northArch.position.set(0, 0, -328);
  const archGoldMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xf5b82e,
    roughness: 0.45,
    metalness: 0.35,
    emissive: new THREE.Color(0xd97706),
    emissiveIntensity: 0.35,
  }));
  const archLegGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.58, 11.5, 10));
  for (const sx of [-12.6, 12.6]) {
    const leg = new THREE.Mesh(archLegGeo, archGoldMat);
    leg.position.set(sx, 5.75, 0);
    northArch.add(leg);
  }
  const archBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(27.0, 1.4, 1.4)), poleMat);
  archBeam.position.set(0, 11.6, 0);
  northArch.add(archBeam);
  const archGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22.5, 0.25, 0.25)), accentStripMat);
  archGlow.position.set(0, 10.9, 0.72);
  northArch.add(archGlow);
  group.add(northArch);

  // Roadside distance & direction signs on right shoulder
  const buildRoadsideSign = (x: number, z: number, title: string, subtitle: string, accent: string) => {
    const sGroup = new THREE.Group();
    sGroup.position.set(x, 0, z);
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6));
    for (const sx of [-1.2, 1.2]) {
      const leg = new THREE.Mesh(legGeo, poleMat);
      leg.position.set(sx, 2.1, 0);
      sGroup.add(leg);
    }
    const tex = createRoadSignTexture(title, subtitle, accent);
    disposableTex.push(tex);
    const sMat = trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.52, metalness: 0.12 }));
    const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 1.55, 0.14)), poleMat);
    board.position.set(0, 3.85, 0);
    sGroup.add(board);
    const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.0, 1.42)), sMat);
    face.position.set(0, 3.85, 0.08);
    sGroup.add(face);
    group.add(sGroup);
  };

  buildRoadsideSign(14.4, -56, 'VALLEY BASE', 'EXIT LEFT  ·  0.2 KM', '#f5b82e');
  buildRoadsideSign(14.4, -182, 'APEX OVERPASS', 'STUNT ZONE · 60M', '#38bdf8');

  // 7. Bright Yellow Stunt Ramps
  for (let i = 0; i < STUNT_RAMPS.length; i++) {
    group.add(buildStuntRamp(STUNT_RAMPS[i], textures));
  }

  // 8. Industrial Valley Compound (warehouses + vents + water tower + watchtowers + containers)
  const warehouseWallMat = trackMat(new THREE.MeshStandardMaterial({
    map: textures.warehouseMap,
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.22,
    envMapIntensity: 0.35,
  }));
  const roofMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x3b3531,
    roughness: 0.82,
    metalness: 0.28,
  }));
  const doorMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x22262b,
    roughness: 0.68,
    metalness: 0.4,
  }));

  const buildWarehouse = (x: number, z: number, w: number, l: number, h: number) => {
    const wh = new THREE.Group();
    wh.position.set(x, groundHeightAt(x, z), z);
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, l)), warehouseWallMat);
    box.position.y = h * 0.5;
    box.castShadow = true;
    box.receiveShadow = true;
    wh.add(box);
    const roofGeo = trackGeo(new THREE.ConeGeometry(Math.hypot(w, l) * 0.56, 2.3, 4));
    roofGeo.rotateY(Math.PI / 4);
    roofGeo.scale((w / Math.hypot(w, l)) * 1.44, 1, (l / Math.hypot(w, l)) * 1.44);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = h + 1.1;
    roof.castShadow = true;
    wh.add(roof);
    for (const vz of [-l * 0.18, l * 0.18]) {
      const vent = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.55, 1.3, 8)), poleMat);
      vent.position.set(0, h + 2.2, vz);
      wh.add(vent);
    }
    for (const dz of [-l * 0.24, l * 0.24]) {
      const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, h * 0.55, 3.8)), doorMat);
      door.position.set(w * 0.5 + 0.02, h * 0.275, dz);
      wh.add(door);
    }
    group.add(wh);
  };

  buildWarehouse(-46, -78, 17.5, 25.5, 6.4);
  buildWarehouse(-58, -145, 16.5, 20.5, 5.6);
  buildWarehouse(-42, -192, 14.5, 22.5, 6.2);

  // Industrial cylindrical water tower on steel legs
  const wtBase = new THREE.Group();
  wtBase.position.set(-28, groundHeightAt(-28, -148), -148);
  const wtLegGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 11.5, 6));
  for (const sx of [-1.8, 1.8]) {
    for (const sz of [-1.8, 1.8]) {
      const leg = new THREE.Mesh(wtLegGeo, poleMat);
      leg.position.set(sx, 5.75, sz);
      wtBase.add(leg);
    }
  }
  const tank = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 5.4, 14)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x626b75, roughness: 0.65, metalness: 0.45 })),
  );
  tank.position.y = 13.8;
  wtBase.add(tank);
  const tankRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.5, 2.2, 14)), roofMat);
  tankRoof.position.y = 17.5;
  wtBase.add(tankRoof);
  group.add(wtBase);

  // Watchtowers (shared leg geometry)
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4f3e2c, roughness: 0.92, metalness: 0.05 }));
  const buildWatchtower = (x: number, z: number, height: number) => {
    const wt = new THREE.Group();
    wt.position.set(x, groundHeightAt(x, z), z);
    const legGeo = trackGeo(new THREE.BoxGeometry(0.24, height, 0.24));
    for (const sx of [-1.2, 1.2]) {
      for (const sz of [-1.2, 1.2]) {
        const leg = new THREE.Mesh(legGeo, woodMat);
        leg.position.set(sx, height * 0.5, sz);
        leg.castShadow = true;
        wt.add(leg);
      }
    }
    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 0.3, 3.6)), woodMat);
    deck.position.y = height;
    wt.add(deck);
    const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 2.3, 2.8)), warehouseWallMat);
    cabin.position.y = height + 1.25;
    wt.add(cabin);
    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.7, 0.28, 3.7)), roofMat);
    roof.position.y = height + 2.55;
    wt.add(roof);
    group.add(wt);
  };

  buildWatchtower(-62, -62, 7.6);
  buildWatchtower(-24, -178, 7.0);

  // Ribbed shipping containers
  const rustRed = trackMat(new THREE.MeshStandardMaterial({
    map: textures.containerMap,
    color: 0x9b3b2e,
    roughness: 0.78,
    metalness: 0.3,
  }));
  const steelBlue = trackMat(new THREE.MeshStandardMaterial({
    map: textures.containerMap,
    color: 0x3b5870,
    roughness: 0.76,
    metalness: 0.32,
  }));
  const c1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.6, 2.7, 2.6)), rustRed);
  c1.position.set(-30, 1.35, -96);
  c1.castShadow = true;
  group.add(c1);

  const c2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 2.7, 8.6)), steelBlue);
  c2.position.set(-34, 1.35, -165);
  c2.castShadow = true;
  group.add(c2);

  // 9. Tall Red-and-White Lattice Radio Tower on the West Hillside (reuses shared strut & ring geometries)
  const towerX = -78;
  const towerZ = -142;
  const towerBaseY = groundHeightAt(towerX, towerZ);
  const towerGroup = new THREE.Group();
  towerGroup.position.set(towerX, towerBaseY, towerZ);

  const towerRed = trackMat(new THREE.MeshStandardMaterial({ color: 0xa82e25, roughness: 0.58, metalness: 0.45 }));
  const towerWhite = trackMat(new THREE.MeshStandardMaterial({ color: 0xd8d7d4, roughness: 0.60, metalness: 0.38 }));
  const towerHeight = 46;
  const levels = 7;
  const unitStrutGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 1, 6));

  for (let l = 0; l < levels; l++) {
    const t0 = l / levels;
    const t1 = (l + 1) / levels;
    const y0 = t0 * towerHeight;
    const y1 = t1 * towerHeight;
    const r0 = 3.6 * (1 - t0 * 0.74);
    const r1 = 3.6 * (1 - t1 * 0.74);
    const mat = l % 2 === 0 ? towerRed : towerWhite;

    const ring = new THREE.Mesh(unitBoxGeo, mat);
    ring.scale.set(r1 * 2, 0.36, r1 * 2);
    ring.position.y = y1;
    towerGroup.add(ring);

    const midY = (y0 + y1) * 0.5;
    const segH = Math.hypot(r0 - r1, y1 - y0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const strut = new THREE.Mesh(unitStrutGeo, mat);
        strut.position.set(sx * (r0 + r1) * 0.5, midY, sz * (r0 + r1) * 0.5);
        strut.scale.set(1, segH, 1);
        strut.rotation.z = sx * Math.atan2(r0 - r1, y1 - y0);
        strut.rotation.x = -sz * Math.atan2(r0 - r1, y1 - y0);
        towerGroup.add(strut);
      }
    }
  }

  const spire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.25, 10, 8)), towerWhite);
  spire.position.y = towerHeight + 5;
  towerGroup.add(spire);

  const beaconMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xff3b2f,
    emissive: new THREE.Color(0xff2a1a),
    emissiveIntensity: 3.0,
  }));
  const towerBeacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.55, 10, 8)), beaconMat);
  towerBeacon.position.y = towerHeight + 10.2;
  towerGroup.add(towerBeacon);
  group.add(towerGroup);

  // 10. Rich 4-Tier Dark Evergreen Pine Forest (InstancedMesh + per-instance color variation!)
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.36, 3.4, 6));
  trunkGeo.translate(0, 1.7, 0);
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2c1e, roughness: 0.96, envMapIntensity: 0.15 }));

  const tier1Geo = trackGeo(new THREE.ConeGeometry(3.0, 4.2, 8));
  tier1Geo.translate(0, 4.0, 0);
  const tier2Geo = trackGeo(new THREE.ConeGeometry(2.4, 3.9, 8));
  tier2Geo.translate(0, 6.2, 0);
  const tier3Geo = trackGeo(new THREE.ConeGeometry(1.75, 3.6, 8));
  tier3Geo.translate(0, 8.3, 0);
  const tier4Geo = trackGeo(new THREE.ConeGeometry(1.05, 3.0, 7));
  tier4Geo.translate(0, 10.1, 0);

  const foliageMatDark = trackMat(new THREE.MeshStandardMaterial({
    color: 0x26381c,
    roughness: 0.97,
    metalness: 0.0,
    envMapIntensity: 0.2,
  }));
  const foliageMatMid = trackMat(new THREE.MeshStandardMaterial({
    color: 0x2f4422,
    roughness: 0.95,
    metalness: 0.0,
    envMapIntensity: 0.22,
  }));

  const forestGroup = new THREE.Group();
  group.add(forestGroup);
  let activeForestMeshes: THREE.InstancedMesh[] = [];
  let builtTreeCount = -1;

  const setTreeCount = (count: number) => {
    const clampedCount = Math.max(40, Math.min(600, Math.round(count)));
    if (clampedCount === builtTreeCount) return;
    builtTreeCount = clampedCount;

    for (const old of activeForestMeshes) {
      forestGroup.remove(old);
      old.dispose();
    }
    activeForestMeshes = [];

    const treeCoords: Array<[number, number, number]> = [];
    let seed = 4242;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < clampedCount; i++) {
      const x = (rng() - 0.5) * 400;
      const z = -345 + rng() * 445;
      if (Math.abs(x) < 22) continue;
      if (x < -12 && x > -72 && z > -218 && z < -45) continue;
      if (Math.hypot(x - towerX, z - towerZ) < 11) continue;
      const scale = 0.72 + rng() * 0.92;
      treeCoords.push([x, z, scale]);
    }

    const trunkIM = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
    const f1IM = new THREE.InstancedMesh(tier1Geo, foliageMatDark, treeCoords.length);
    const f2IM = new THREE.InstancedMesh(tier2Geo, foliageMatMid, treeCoords.length);
    const f3IM = new THREE.InstancedMesh(tier3Geo, foliageMatDark, treeCoords.length);
    const f4IM = new THREE.InstancedMesh(tier4Geo, foliageMatMid, treeCoords.length);
    const treeDummy = new THREE.Object3D();
    const tint = new THREE.Color();

    for (let i = 0; i < treeCoords.length; i++) {
      const [tx, tz, sc] = treeCoords[i];
      const ty = groundHeightAt(tx, tz);
      treeDummy.position.set(tx, ty - 0.18, tz);
      treeDummy.rotation.set(0, rng() * Math.PI * 2, 0);
      treeDummy.scale.set(sc, sc * (0.92 + rng() * 0.18), sc);
      treeDummy.updateMatrix();
      trunkIM.setMatrixAt(i, treeDummy.matrix);
      f1IM.setMatrixAt(i, treeDummy.matrix);
      f2IM.setMatrixAt(i, treeDummy.matrix);
      f3IM.setMatrixAt(i, treeDummy.matrix);
      f4IM.setMatrixAt(i, treeDummy.matrix);

      // Subtle natural per-instance brightness/hue tint variation (±14%)
      const lum = 0.86 + rng() * 0.28;
      tint.setRGB(lum, lum * (0.96 + rng() * 0.08), lum * 0.94);
      f1IM.setColorAt(i, tint);
      f2IM.setColorAt(i, tint);
      f3IM.setColorAt(i, tint);
      f4IM.setColorAt(i, tint);
    }
    activeForestMeshes = [trunkIM, f1IM, f2IM, f3IM, f4IM];
    activeForestMeshes.forEach((im) => {
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      im.frustumCulled = true;
      forestGroup.add(im);
    });
  };

  setTreeCount(initialTreeCount);

  const applyMapTheme = (theme: MapThemeDef) => {
    terrainMat.color.set(theme.terrainTintHex);
    foliageMatDark.color.set(theme.foliageTintHex).multiplyScalar(0.84);
    foliageMatMid.color.set(theme.foliageTintHex);
    mountainMat.color.set(theme.fogHex).multiplyScalar(0.62);
    dirtMat.color.set(theme.terrainTintHex);
    accentStripMat.color.set(theme.accentHex);
    accentStripMat.emissive.set(theme.accentHex);
  };

  const dispose = () => {
    for (const old of activeForestMeshes) {
      forestGroup.remove(old);
      old.dispose();
    }
    disposableGeos.forEach((g) => g.dispose());
    disposableMats.forEach((m) => m.dispose());
    disposableTex.forEach((t) => t.dispose());
  };

  return { group, towerBeacon, setTreeCount, applyMapTheme, dispose };
}
