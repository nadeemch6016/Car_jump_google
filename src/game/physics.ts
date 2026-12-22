import {
  AabbBarrier,
  CarConfig,
  DEFAULT_CAR_CONFIG,
  InputState,
  PhysicsState,
  RampDef,
  StuntEvent,
  SurfaceSample,
  WorldLandmark,
} from './types';

/** World layout constants shared between physics and 3D builder */
export const HIGHWAY_HALF_WIDTH = 11.2; // Two 2-lane carriageways + shoulders
export const MEDIAN_HALF_WIDTH = 0.65;
export const HIGHWAY_MIN_Z = -340;
export const HIGHWAY_MAX_Z = 95;
export const WORLD_BOUND_X = 165;
export const WORLD_MIN_Z = -365;
export const WORLD_MAX_Z = 120;
export const COMPASS_NORTH_OFFSET_DEG = 38; // Aligns forward highway view near "NE" like reference

export const CAR_HALF_WIDTH = 0.96;
export const CAR_HALF_LENGTH = 2.28;
export const CAR_WHEEL_RADIUS = 0.36;
export const CAR_MASS = 1400; // Matches Unity Rigidbody mass: 1400

/** Bright yellow stunt ramps placed along the divided highway & valley */
export const STUNT_RAMPS: RampDef[] = [
  // Primary hero ramp directly ahead on the right northbound lane
  {
    id: 'ramp_north_hero',
    x: 4.9,
    z: -34,
    width: 4.8,
    length: 12.5,
    height: 2.85,
    direction: -1,
    surface: 'highway',
  },
  // Second northbound highway kicker
  {
    id: 'ramp_north_2',
    x: 5.2,
    z: -102,
    width: 5.0,
    length: 13.5,
    height: 3.3,
    direction: -1,
    surface: 'highway',
  },
  // Third northbound express ramp
  {
    id: 'ramp_north_3',
    x: 4.8,
    z: -178,
    width: 5.2,
    length: 14.5,
    height: 3.7,
    direction: -1,
    surface: 'highway',
  },
  // North turnaround mega ramp
  {
    id: 'ramp_north_mega',
    x: 5.1,
    z: -258,
    width: 5.6,
    length: 16.0,
    height: 4.2,
    direction: -1,
    surface: 'highway',
  },
  // Southbound return lane ramps
  {
    id: 'ramp_south_1',
    x: -5.0,
    z: -230,
    width: 5.0,
    length: 13.5,
    height: 3.3,
    direction: 1,
    surface: 'highway',
  },
  {
    id: 'ramp_south_2',
    x: -5.0,
    z: -135,
    width: 5.2,
    length: 14.5,
    height: 3.7,
    direction: 1,
    surface: 'highway',
  },
  {
    id: 'ramp_south_3',
    x: -4.9,
    z: -42,
    width: 4.8,
    length: 12.5,
    height: 2.9,
    direction: 1,
    surface: 'highway',
  },
  // Valley yard stunt jump near the warehouses
  {
    id: 'ramp_valley_1',
    x: -36,
    z: -120,
    width: 5.5,
    length: 13.0,
    height: 3.1,
    direction: -1,
    surface: 'valley',
  },
];

/** Concrete jersey barriers along the highway median with wide gaps at ends and crossover zones */
export const HIGHWAY_BARRIERS: AabbBarrier[] = [
  // Median segments (leaving crossover gaps near z = +18, -68, -148, -220, -295)
  { x: 0, z: -24, halfW: 0.45, halfL: 34, height: 0.95 },
  { x: 0, z: -108, halfW: 0.45, halfL: 31, height: 0.95 },
  { x: 0, z: -186, halfW: 0.45, halfL: 28, height: 0.95 },
  { x: 0, z: -258, halfW: 0.45, halfL: 28, height: 0.95 },
  { x: 0, z: 48, halfW: 0.45, halfL: 22, height: 0.95 },
  // Right-hand shoulder guardrail / jersey barrier (continuous along east edge)
  { x: 11.4, z: -122, halfW: 0.42, halfL: 196, height: 0.95 },
  // Left-hand shoulder concrete wall with openings into the industrial valley dirt road
  { x: -11.4, z: 32, halfW: 0.42, halfL: 36, height: 0.95 },
  { x: -11.4, z: -58, halfW: 0.42, halfL: 22, height: 0.95 },
  { x: -11.4, z: -195, halfW: 0.42, halfL: 48, height: 0.95 },
  // Industrial warehouse footprints (simplified collision boxes)
  { x: -46, z: -78, halfW: 9.0, halfL: 13.0, height: 7.5 },
  { x: -58, z: -145, halfW: 8.5, halfL: 10.5, height: 6.5 },
  { x: -42, z: -192, halfW: 7.5, halfL: 11.5, height: 7.0 },
  { x: -30, z: -96, halfW: 3.4, halfL: 1.5, height: 2.8 }, // shipping container pair
  { x: -34, z: -165, halfW: 1.6, halfL: 4.5, height: 2.8 }, // shipping container
  // Landmark towers (audit fix: previously missing collision boxes!)
  { x: -28, z: -148, halfW: 2.2, halfL: 2.2, height: 15.0 }, // industrial water tower
  { x: -62, z: -62, halfW: 1.8, halfL: 1.8, height: 10.0 },  // south watchtower
  { x: -24, z: -178, halfW: 1.8, halfL: 1.8, height: 9.5 },  // north watchtower
  { x: -78, z: -142, halfW: 3.4, halfL: 3.4, height: 46.0 }, // hillside radio tower
  // Steel highway overpass bridge piers (tucked safely outside shoulders)
  { x: -13.6, z: -120, halfW: 1.0, halfL: 1.4, height: 10.5 },
  { x: 13.6, z: -120, halfW: 1.0, halfL: 1.4, height: 10.5 },
  { x: -13.6, z: -240, halfW: 1.0, halfL: 1.4, height: 10.5 },
  { x: 13.6, z: -240, halfW: 1.0, halfL: 1.4, height: 10.5 },
];

/** Shared navigation landmarks for 3D scenery and the 2D minimap */
export const WORLD_LANDMARKS: WorldLandmark[] = [
  { id: 'bridge_south', label: 'Gantry Bridge', shortTag: 'B1', x: 0, z: -120, kind: 'bridge', colorHex: '#38bdf8' },
  { id: 'bridge_north', label: 'Apex Overpass', shortTag: 'B2', x: 0, z: -240, kind: 'bridge', colorHex: '#38bdf8' },
  { id: 'water_tower', label: 'Water Tower', shortTag: 'W', x: -28, z: -148, kind: 'water', colorHex: '#94a3b8' },
  { id: 'radio_tower', label: 'Radio Tower', shortTag: 'T', x: -78, z: -142, kind: 'tower', colorHex: '#ef4444' },
  { id: 'industrial', label: 'Valley Base', shortTag: 'H', x: -46, z: -78, kind: 'warehouse', colorHex: '#f5b82e' },
  { id: 'turnaround', label: 'North Arch', shortTag: 'N', x: 0, z: -328, kind: 'turnaround', colorHex: '#f4cf58' },
];

/** Deterministic smooth value noise for rolling valley terrain */
function hash2(ix: number, iz: number): number {
  const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/** Rolling hills surrounding the flat central highway & industrial valley */
export function groundHeightAt(x: number, z: number): number {
  // Flat highway corridor
  const distFromHighway = Math.abs(x) - (HIGHWAY_HALF_WIDTH + 3.2);
  if (distFromHighway <= 0 && z >= HIGHWAY_MIN_Z - 20 && z <= HIGHWAY_MAX_Z + 20) {
    return 0;
  }

  // Flat-ish industrial compound basin on the west (-X) side
  const inCompound =
    x <= -12 && x >= -76 && z >= -225 && z <= -35;
  const compoundFactor = inCompound
    ? clamp(
        Math.max(
          (-70 - x) / 14,
          (x + 18) / 12,
          (-218 - z) / 18,
          (z + 44) / 16,
          0,
        ),
        0,
        1,
      )
    : 1;

  // Smooth blend outward from highway edge
  const edgeBlend = clamp(Math.max(distFromHighway, 0) / 38, 0, 1);
  const smoothEdge = edgeBlend * edgeBlend * (3 - 2 * edgeBlend);

  // Subtle hills beyond north/south highway ends
  const zEndDist = Math.max(
    0,
    HIGHWAY_MIN_Z - 14 - z,
    z - (HIGHWAY_MAX_Z + 14),
  );
  const endBlend = clamp(zEndDist / 50, 0, 1);

  const hillWave =
    smoothNoise(x * 0.016 + 3.1, z * 0.016 + 1.7) * 19.0 +
    smoothNoise(x * 0.042 - 1.3, z * 0.042 + 4.9) * 5.2 +
    smoothNoise(x * 0.09, z * 0.09) * 1.4;

  // Higher scenic ridge behind the industrial base (where the red radio tower sits)
  const ridgeDx = (x + 112) / 56;
  const ridgeDz = (z + 148) / 90;
  const ridge = Math.exp(-(ridgeDx * ridgeDx + ridgeDz * ridgeDz)) * 18.0;

  // Gentle east-side foothills pulled back so sunset glow floods down the highway
  const eastDx = (x - 118) / 62;
  const eastDz = (z + 140) / 170;
  const eastHill = x > 28 ? Math.exp(-(eastDx * eastDx + eastDz * eastDz)) * 12.0 : 0;

  const mask = Math.max(smoothEdge * compoundFactor, endBlend);
  return Math.max(0, (hillWave * 0.78 + ridge + eastHill) * mask);
}

/** Exact surface height + normal including yellow wedge stunt ramps */
export function sampleSurface(
  x: number,
  z: number,
  ramps: RampDef[] = STUNT_RAMPS,
): SurfaceSample {
  let baseHeight = groundHeightAt(x, z);
  let onRamp = false;
  let rampId: string | null = null;
  let nx = 0;
  let ny = 1;
  let nz = 0;

  // Check stunt ramps first
  for (let i = 0; i < ramps.length; i++) {
    const r = ramps[i];
    const halfW = r.width * 0.5;
    const halfL = r.length * 0.5;
    if (x >= r.x - halfW && x <= r.x + halfW && z >= r.z - halfL && z <= r.z + halfL) {
      // Progress 0 at low lip, 1 at high launch edge
      const t =
        r.direction === -1
          ? (r.z + halfL - z) / r.length
          : (z - (r.z - halfL)) / r.length;
      if (t >= 0 && t <= 1) {
        const rampBase = groundHeightAt(r.x, r.z);
        // Smooth concave curve at base lip for realistic tire transition
        const eased = 0.25 * t * t + 0.75 * t;
        const slope = (0.5 * t + 0.75) * (r.height / r.length);
        const h = rampBase + r.height * eased;
        if (h >= baseHeight) {
          baseHeight = h;
          onRamp = true;
          rampId = r.id;
          // Normal tilts opposite to ramp ascend direction
          const invLen = 1 / Math.sqrt(1 + slope * slope);
          nx = 0;
          ny = invLen;
          nz = r.direction === -1 ? slope * invLen : -slope * invLen;
        }
      }
    }
  }

  if (!onRamp) {
    // Finite difference terrain normal
    const eps = 1.0;
    const hx = groundHeightAt(x + eps, z) - groundHeightAt(x - eps, z);
    const hz = groundHeightAt(x, z + eps) - groundHeightAt(x, z - eps);
    const invLen = 1 / Math.sqrt(hx * hx + 4 * eps * eps + hz * hz);
    nx = -hx * invLen;
    ny = 2 * eps * invLen;
    nz = -hz * invLen;
  }

  let surfaceType: SurfaceSample['surfaceType'] = 'grass';
  if (onRamp) {
    surfaceType = 'ramp';
  } else if (
    Math.abs(x) <= HIGHWAY_HALF_WIDTH + 0.4 &&
    z >= HIGHWAY_MIN_Z &&
    z <= HIGHWAY_MAX_Z
  ) {
    surfaceType = 'highway';
  } else if (x <= -11.4 && x >= -68 && z >= -215 && z <= -40) {
    surfaceType = 'dirt';
  }

  return {
    height: baseHeight,
    normalX: nx,
    normalY: ny,
    normalZ: nz,
    onRamp,
    rampId,
    surfaceType,
  };
}

/** Create fresh initial physics state positioned on the right northbound lane facing the hero yellow ramp */
export function createInitialPhysicsState(
  bests?: Partial<Pick<PhysicsState, 'bestJumpMeters' | 'topSpeedKmh' | 'stuntScore' | 'jumpsLanded'>>,
): PhysicsState {
  return {
    x: 4.9,
    y: 0,
    z: 2.0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0, // facing -Z toward hero yellow stunt ramp
    pitch: 0,
    roll: 0,
    pitchVel: 0,
    rollVel: 0,
    steerAngle: 0,
    wheelSpin: 0,
    boost: 100,
    isBoosting: false,
    isReversing: false,
    isBraking: false,
    isDrifting: false,
    grounded: true,
    onRamp: false,
    activeRampId: null,
    surfaceType: 'highway',
    forwardSpeed: 0,
    speedKmh: 0,
    airTime: 0,
    takeoffX: 4.9,
    takeoffZ: 2.0,
    takeoffY: 0,
    peakHeight: 0,
    stuntScore: bests?.stuntScore ?? 0,
    combo: 0,
    comboTimer: 0,
    jumpsLanded: bests?.jumpsLanded ?? 0,
    bestJumpMeters: bests?.bestJumpMeters ?? 0,
    topSpeedKmh: bests?.topSpeedKmh ?? 0,
    lastLandingImpact: 0,
    lastStuntEvent: null,
    hitstopTimer: 0,
    lastBarrierHit: 0,
    resetCooldown: 0,
  };
}

export interface MotorOutput {
  driveForce: number; // N (+ forward, - reverse)
  brakeForce: number; // N (>= 0)
  isReversing: boolean;
  isBraking: boolean;
}

/**
 * Direct port of the Unity ArcadeCarController HandleMotor() logic:
 * Holding Rev brakes the car while moving forward, and drives backward once forwardSpeed <= 0.5.
 */
export function computeMotorOutput(
  gasInput: number,
  brakeInput: number,
  forwardSpeed: number,
  motorForce = 1800,
  brakeForce = 3000,
): MotorOutput {
  const gas = clamp(gasInput, 0, 1);
  const rev = clamp(brakeInput, 0, 1);

  if (rev > 0 && forwardSpeed <= 0.5) {
    return {
      driveForce: -rev * (motorForce * 0.6),
      brakeForce: 0,
      isReversing: true,
      isBraking: false,
    };
  }

  return {
    driveForce: gas * motorForce,
    brakeForce: rev * brakeForce,
    isReversing: false,
    isBraking: rev > 0 && forwardSpeed > 0.5,
  };
}

/** Compass heading in degrees [0, 360) aligned with the highway screenshot */
export function computeCompassHeading(yawRad: number): number {
  const degFromYaw = (-yawRad * 180) / Math.PI + COMPASS_NORTH_OFFSET_DEG;
  return ((degFromYaw % 360) + 360) % 360;
}

/** Score a completed jump into stunt points and label */
export function scoreStuntJump(
  distanceMeters: number,
  airSeconds: number,
  peakRise: number,
  currentCombo: number,
): StuntEvent | null {
  if (distanceMeters < 6 || airSeconds < 0.35) {
    return null;
  }
  const combo = Math.min(currentCombo + 1, 8);
  const basePoints = Math.round(distanceMeters * 14 + peakRise * 45 + airSeconds * 65);
  const points = basePoints * combo;
  let label = 'CLEAN AIR';
  if (distanceMeters >= 55) label = 'MEGA LAUNCH';
  else if (distanceMeters >= 35) label = 'BIG AIR';
  else if (distanceMeters >= 20) label = 'STUNT JUMP';

  return {
    id: Math.floor(distanceMeters * 100 + airSeconds * 1000),
    label,
    distanceMeters: Math.round(distanceMeters),
    airSeconds: Number(airSeconds.toFixed(1)),
    points,
    combo,
  };
}

/**
 * Pure simulation step for the arcade muscle car.
 * Frame dt should already be clamped to <= 0.05s by caller.
 */
export function stepCarPhysics(
  state: PhysicsState,
  input: InputState,
  dt: number,
  config: CarConfig = DEFAULT_CAR_CONFIG,
  ramps: RampDef[] = STUNT_RAMPS,
  barriers: AabbBarrier[] = HIGHWAY_BARRIERS,
  steeringSensitivity = 1.0,
): void {
  const clampedDt = clamp(dt, 0, 0.05);
  if (clampedDt <= 0) return;

  // Decay transient feedback timers
  state.lastLandingImpact = Math.max(0, state.lastLandingImpact - clampedDt * 2.5);
  state.lastBarrierHit = Math.max(0, state.lastBarrierHit - clampedDt * 3.0);
  state.resetCooldown = Math.max(0, state.resetCooldown - clampedDt);

  if (state.comboTimer > 0) {
    state.comboTimer -= clampedDt;
    if (state.comboTimer <= 0) {
      state.combo = 0;
    }
  }

  // Hitstop freeze preserves momentum briefly on heavy landing/impact
  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - clampedDt);
    return;
  }

  // Car forward & right unit vectors on XZ plane (yaw=0 -> forward is (0, 0, -1), right is (1, 0, 0))
  const fwdX = -Math.sin(state.yaw);
  const fwdZ = -Math.cos(state.yaw);
  const rightX = Math.cos(state.yaw);
  const rightZ = -Math.sin(state.yaw);

  // Decompose current horizontal velocity into forward and lateral components
  const forwardSpeed = state.vx * fwdX + state.vz * fwdZ;
  const lateralSpeed = state.vx * rightX + state.vz * rightZ;
  state.forwardSpeed = forwardSpeed;

  // Tuned motor / nitro / grip parameters
  const motorForce = 18000 * config.engineTune; // Scaled cleanly for crisp arcade acceleration
  const brakeForce = 30000;
  const nitroForce = 20500 * config.nitroTune;
  const maxSteerAngle = (28 * Math.PI) / 180;
  const maxSpeedMs = 66 * config.engineTune; // ~238 km/h top normal speed, higher with nitro

  // Steering response (slightly reduced at top speed for stability, scaled by user sensitivity)
  const steerSens = clamp(steeringSensitivity, 0.5, 1.8);
  const speedRatio = clamp(Math.abs(forwardSpeed) / 48, 0, 1);
  const effectiveSteer = clamp(input.steer * steerSens, -1.25, 1.25);
  const targetSteer = effectiveSteer * maxSteerAngle * (1 - 0.36 * speedRatio);
  state.steerAngle += (targetSteer - state.steerAngle) * (1 - Math.exp(-10 * steerSens * clampedDt));

  // Motor & Reverse logic (matches Unity ArcadeCarController)
  const motor = computeMotorOutput(input.gas, input.brake, forwardSpeed, motorForce, brakeForce);
  state.isReversing = motor.isReversing;
  state.isBraking = motor.isBraking;

  // Nitro boost state (requires boost > 0 and gas > 0, matching HandleNitro)
  const canBoost = input.nitro && state.boost > 0 && input.gas > 0.05;
  state.isBoosting = canBoost;

  let activeNitroForce = 0;
  if (canBoost) {
    activeNitroForce = nitroForce;
    state.boost = Math.max(0, state.boost - 25 * clampedDt);
  } else {
    // Recharge rate matching Unity script (+10/s, slight bonus when airborne!)
    const rechargeRate = state.grounded ? 10 : 18;
    state.boost = Math.min(100, state.boost + rechargeRate * clampedDt);
  }

  let nextFwdSpeed = forwardSpeed;
  let nextLatSpeed = lateralSpeed;
  const wasGrounded = state.grounded;
  const prevOnRamp = state.onRamp;
  const prevVy = state.vy;

  // Sample ground/ramp under current position
  const surf = sampleSurface(state.x, state.z, ramps);
  state.surfaceType = surf.surfaceType;

  // Determine vertical contact with ground/ramp
  const gravity = -24.5;
  const groundSnapMargin = state.grounded ? 0.55 : 0.12;
  const distAboveGround = state.y - surf.height;
  const isNowGrounded = distAboveGround <= groundSnapMargin && state.vy <= 4.5;

  if (isNowGrounded) {
    // Handle landing transition from airborne jump
    if (!wasGrounded) {
      const impact = clamp(Math.abs(prevVy) / 18, 0, 1);
      state.lastLandingImpact = Math.max(state.lastLandingImpact, impact);
      if (impact > 0.52) {
        state.hitstopTimer = 0.032; // subtle punch on big landing
      }

      const dx = state.x - state.takeoffX;
      const dz = state.z - state.takeoffZ;
      const distMeters = Math.hypot(dx, dz);
      const peakRise = Math.max(0, state.peakHeight - state.takeoffY);
      const stunt = scoreStuntJump(distMeters, state.airTime, peakRise, state.combo);
      if (stunt) {
        state.stuntScore += stunt.points;
        state.combo = stunt.combo;
        state.comboTimer = 6.5;
        state.jumpsLanded += 1;
        state.bestJumpMeters = Math.max(state.bestJumpMeters, stunt.distanceMeters);
        state.boost = Math.min(100, state.boost + 22); // reward clean landing with nitro refill
        state.lastStuntEvent = { ...stunt, id: Date.now() + state.jumpsLanded };
      }

      // Compression pitch kick on landing
      state.pitchVel -= impact * 2.2;
      state.airTime = 0;
    }

    state.grounded = true;
    state.onRamp = surf.onRamp;
    state.activeRampId = surf.rampId;
    state.y = surf.height;

    // Longitudinal acceleration on ground
    const surfaceGrip =
      surf.surfaceType === 'grass' ? 0.72 : surf.surfaceType === 'dirt' ? 0.86 : 1.0;
    const accel = ((motor.driveForce + activeNitroForce) / CAR_MASS) * surfaceGrip;
    nextFwdSpeed += accel * clampedDt;

    // Apply brake deceleration
    if (motor.brakeForce > 0) {
      const brakeDecel = (motor.brakeForce / CAR_MASS) * clampedDt;
      if (Math.abs(nextFwdSpeed) <= brakeDecel) nextFwdSpeed = 0;
      else nextFwdSpeed -= Math.sign(nextFwdSpeed) * brakeDecel;
    }

    // Rolling resistance + aerodynamic drag
    const dragFactor = surf.surfaceType === 'grass' ? 0.85 : surf.surfaceType === 'dirt' ? 0.52 : 0.24;
    nextFwdSpeed *= Math.exp(-dragFactor * clampedDt);
    if (Math.abs(input.gas) < 0.01 && Math.abs(input.brake) < 0.01 && Math.abs(nextFwdSpeed) < 0.25) {
      nextFwdSpeed = 0;
    }

    // Top speed cap (higher with nitro)
    const speedCap = canBoost ? maxSpeedMs * 1.24 : maxSpeedMs;
    nextFwdSpeed = clamp(nextFwdSpeed, -24, speedCap);

    // Steering angular velocity (bicycle model feel)
    const turnSpeed = clamp(Math.abs(nextFwdSpeed) / 7.5, 0, 1);
    const dirSign = nextFwdSpeed >= -0.05 ? 1 : -1;
    const yawRate = -state.steerAngle * 3.15 * turnSpeed * dirSign * config.gripTune;
    state.yaw += yawRate * clampedDt;

    // Lateral tire grip (with slight controlled drift feel when turning hard at speed)
    const latDamp = (8.8 * config.gripTune * surfaceGrip) * (state.isBraking ? 0.6 : 1.0);
    nextLatSpeed *= Math.exp(-latDamp * clampedDt);
    state.isDrifting = Math.abs(nextLatSpeed) > 3.8 && Math.abs(nextFwdSpeed) > 12;

    // Slope pitch alignment & ramp launch velocity
    const targetPitch = Math.atan2(
      -(surf.normalX * fwdX + surf.normalZ * fwdZ),
      surf.normalY,
    );
    const pitchSpring = 18;
    const pitchDamp = 6.5;
    state.pitchVel += ((targetPitch - state.pitch) * pitchSpring - state.pitchVel * pitchDamp) * clampedDt;
    state.pitch += state.pitchVel * clampedDt;

    // Slight body roll during cornering
    const targetRoll = clamp(
      -(state.steerAngle * nextFwdSpeed * 0.0085) +
        Math.atan2(surf.normalX * rightX + surf.normalZ * rightZ, surf.normalY) * 0.55,
      -0.22,
      0.22,
    );
    state.roll += (targetRoll - state.roll) * (1 - Math.exp(-8 * clampedDt));

    // Match vertical speed to surface slope so cresting a yellow ramp launches cleanly!
    const slopeVy =
      nextFwdSpeed * Math.tan(clamp(targetPitch, -0.45, 0.52));
    state.vy = slopeVy;
  } else {
    // Airborne physics
    if (wasGrounded) {
      state.grounded = false;
      state.takeoffX = state.x;
      state.takeoffY = state.y;
      state.takeoffZ = state.z;
      state.peakHeight = state.y;
      state.airTime = 0;

      // Boost launch kick slightly when leaving the high edge of a yellow stunt ramp
      if (prevOnRamp && Math.abs(forwardSpeed) > 12) {
        state.vy = Math.max(state.vy, Math.abs(forwardSpeed) * 0.36 + 3.2);
        if (canBoost) {
          state.vy += 2.2;
        }
      }
    }

    state.onRamp = false;
    state.activeRampId = null;
    state.isDrifting = false;
    state.airTime += clampedDt;
    state.vy += gravity * clampedDt;
    state.y += state.vy * clampedDt;
    if (state.y > state.peakHeight) {
      state.peakHeight = state.y;
    }

    // Minimal air drag + slight air nitro thrust for awesome long jumps!
    if (canBoost) {
      nextFwdSpeed += (nitroForce * 0.42 / CAR_MASS) * clampedDt;
    }
    nextFwdSpeed *= Math.exp(-0.08 * clampedDt);
    nextLatSpeed *= Math.exp(-0.25 * clampedDt);

    // Subtle mid-air nose leveling & gentle pitch with vertical velocity
    const airPitchTarget = clamp(state.vy * 0.018, -0.32, 0.38);
    state.pitch += (airPitchTarget - state.pitch) * (1 - Math.exp(-3.2 * clampedDt));
    state.roll *= Math.exp(-2.8 * clampedDt);

    // Slight yaw correction in air
    state.yaw += -input.steer * 0.25 * clampedDt;
  }

  // Recombine world horizontal velocity from updated yaw frame
  const nFwdX = -Math.sin(state.yaw);
  const nFwdZ = -Math.cos(state.yaw);
  const nRightX = Math.cos(state.yaw);
  const nRightZ = -Math.sin(state.yaw);

  state.vx = nFwdX * nextFwdSpeed + nRightX * nextLatSpeed;
  state.vz = nFwdZ * nextFwdSpeed + nRightZ * nextLatSpeed;

  // Advance horizontal position
  state.x += state.vx * clampedDt;
  state.z += state.vz * clampedDt;

  // Prevent falling through terrain surface
  const nextSurf = sampleSurface(state.x, state.z, ramps);
  if (state.grounded && !state.onRamp && prevOnRamp && state.y > nextSurf.height + 0.65) {
    // We just drove off the lip of a yellow stunt ramp — launch into air!
    state.grounded = false;
    state.onRamp = false;
    state.activeRampId = null;
    state.takeoffX = state.x;
    state.takeoffY = state.y;
    state.takeoffZ = state.z;
    state.peakHeight = state.y;
    state.airTime = 0;
    const launchSpeed = Math.max(Math.abs(nextFwdSpeed), 12);
    state.vy = Math.max(state.vy, launchSpeed * 0.38 + (canBoost ? 3.8 : 2.1));
  } else if (state.y < nextSurf.height) {
    state.y = nextSurf.height;
    if (state.vy < 0) state.vy = 0;
  }

  // Resolve horizontal collisions against concrete barriers & warehouses
  const carRadius = 1.45;
  for (let i = 0; i < barriers.length; i++) {
    const b = barriers[i];
    if (state.y > b.height + 0.3) continue; // Allow jumping OVER concrete barriers!

    const closestX = clamp(state.x, b.x - b.halfW, b.x + b.halfW);
    const closestZ = clamp(state.z, b.z - b.halfL, b.z + b.halfL);
    const dx = state.x - closestX;
    const dz = state.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < carRadius * carRadius) {
      const dist = Math.sqrt(distSq);
      let pushX = 0;
      let pushZ = 0;
      if (dist > 0.0001) {
        pushX = dx / dist;
        pushZ = dz / dist;
      } else {
        // Inside box fallback: push along nearest edge
        const toLeft = Math.abs(state.x - (b.x - b.halfW));
        const toRight = Math.abs(b.x + b.halfW - state.x);
        if (toLeft < toRight) pushX = -1;
        else pushX = 1;
      }
      const overlap = carRadius - dist;
      state.x += pushX * overlap;
      state.z += pushZ * overlap;

      const vn = state.vx * pushX + state.vz * pushZ;
      if (vn < 0) {
        const hitStrength = clamp(Math.abs(vn) / 24, 0, 1);
        state.lastBarrierHit = Math.max(state.lastBarrierHit, hitStrength);
        // Deflect velocity smoothly along barrier instead of dead-stopping
        state.vx -= 1.32 * vn * pushX;
        state.vz -= 1.32 * vn * pushZ;
        state.vx *= 0.88;
        state.vz *= 0.88;
      }
    }
  }

  // Soft outer valley perimeter containment
  if (state.x < -WORLD_BOUND_X) {
    state.x = -WORLD_BOUND_X;
    if (state.vx < 0) state.vx *= -0.35;
  } else if (state.x > WORLD_BOUND_X) {
    state.x = WORLD_BOUND_X;
    if (state.vx > 0) state.vx *= -0.35;
  }
  if (state.z < WORLD_MIN_Z) {
    state.z = WORLD_MIN_Z;
    if (state.vz < 0) state.vz *= -0.35;
  } else if (state.z > WORLD_MAX_Z) {
    state.z = WORLD_MAX_Z;
    if (state.vz > 0) state.vz *= -0.35;
  }

  // Update wheel spin & derived telemetry
  state.wheelSpin += (nextFwdSpeed / CAR_WHEEL_RADIUS) * clampedDt;
  state.forwardSpeed = nextFwdSpeed;
  const speedKmh = Math.hypot(state.vx, state.vz) * 3.6;
  state.speedKmh = speedKmh;
  if (speedKmh > state.topSpeedKmh) {
    state.topSpeedKmh = Math.round(speedKmh);
  }
}

/** Smooth reset back onto the nearest clear highway lane facing North (-Z) or South (+Z) */
export function resetCarToHighway(state: PhysicsState): void {
  const onSouthLane = state.x < 0;
  const safeZ = clamp(state.z, -20, 4);
  state.x = onSouthLane ? -4.9 : 4.9;
  state.z = onSouthLane ? -280 : safeZ;
  state.y = 0;
  state.vx = 0;
  state.vy = 0;
  state.vz = 0;
  state.yaw = onSouthLane ? Math.PI : 0;
  state.pitch = 0;
  state.roll = 0;
  state.pitchVel = 0;
  state.rollVel = 0;
  state.grounded = true;
  state.onRamp = false;
  state.activeRampId = null;
  state.forwardSpeed = 0;
  state.speedKmh = 0;
  state.airTime = 0;
  state.boost = Math.max(state.boost, 60);
  state.resetCooldown = 0.5;
}
