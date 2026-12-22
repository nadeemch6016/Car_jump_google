export type GamePhase = 'title' | 'playing' | 'paused' | 'garage';

export type CameraMode = 'chase' | 'low' | 'far';

export type StripeStyle = 'twin' | 'single' | 'none';

export type RimStyle = 'fiveSpoke' | 'mesh' | 'deepDish';

export type QualityPreset = 'low' | 'medium' | 'high' | 'ultra';

export type CarModelId = 'muscle' | 'gt' | 'buggy' | 'hyper';

export type MapId = 'sunset' | 'canyon' | 'cyber';

export type SteeringMode = 'buttons' | 'wheel' | 'slider';

export type ControlButtonId = 'left' | 'right' | 'steer' | 'gas' | 'rev' | 'nitro';

export interface ControlButtonLayout {
  /** Normalized horizontal center (0.04 .. 0.96 of viewport width) */
  x: number;
  /** Normalized vertical center (0.14 .. 0.95 of viewport height) */
  y: number;
  /** Per-button scale multiplier (0.65 .. 1.65) */
  scale: number;
  /** Per-button opacity (0.20 .. 1.0) */
  opacity: number;
}

export type ControlLayoutMap = Record<ControlButtonId, ControlButtonLayout>;

export interface GameSettings {
  qualityPreset: QualityPreset;
  shadows: boolean;
  resolutionScale: number; // 0.5 .. 1.5
  drawDistance: number;    // 0.5 .. 1.8
  steeringSensitivity: number; // 0.5 .. 1.8
  pedalSize: number;       // 0.75 .. 1.4
  pedalOpacity: number;    // 0.25 .. 1.0
  swapSides: boolean;
  steeringMode: SteeringMode;
  /** Custom per-button PUBG-style layout; null uses default corner clusters */
  controlLayout: ControlLayoutMap | null;
  cameraHeight: number;    // 0.65 .. 1.6
  cameraShake: boolean;
  masterVolume: number;    // 0 .. 100
}

export interface CarPaintOption {
  id: string;
  name: string;
  bodyHex: string;
  stripeHex: string;
}

export interface NitroColorOption {
  id: string;
  name: string;
  coreHex: string;
  glowHex: string;
}

export interface CarConfig {
  modelId: CarModelId;
  paintId: string;
  stripeStyle: StripeStyle;
  rimStyle: RimStyle;
  nitroColorId: string;
  engineTune: number; // 0.85 .. 1.25
  nitroTune: number;  // 0.85 .. 1.35
  gripTune: number;   // 0.85 .. 1.25
}

export interface PersonalBests {
  bestJumpMeters: number;
  topSpeedKmh: number;
  totalStuntScore: number;
  jumpsLanded: number;
  bestDistanceMeters: number;
  unlockedAchievements: string[];
  clearedStages: string[];
}

export interface StageClearSummary {
  stageId: string;
  stageTitle: string;
  mapId: MapId;
  stageNumber: 1 | 2 | 3;
  distanceMeters: number;
  stuntScore: number;
  rank: number;
  totalRacers: number;
  wonRace: boolean;
  newlyUnlocked: string[];
}

export interface InputState {
  gas: number;     // 0..1
  brake: number;   // 0..1 (brake forward / reverse when stopped)
  steer: number;   // -1 (left) .. +1 (right)
  nitro: boolean;
}

export interface RampDef {
  id: string;
  x: number;
  z: number;
  width: number;
  length: number;
  height: number;
  /** Direction the ramp ascends: -1 = toward -Z (North), +1 = toward +Z (South) */
  direction: -1 | 1;
  /** Surface type for visual/audio feedback */
  surface: 'highway' | 'valley';
}

export interface AabbBarrier {
  x: number;
  z: number;
  halfW: number;
  halfL: number;
  height: number;
}

export interface WorldLandmark {
  id: string;
  label: string;
  shortTag: string;
  x: number;
  z: number;
  kind: 'bridge' | 'tower' | 'water' | 'warehouse' | 'turnaround';
  colorHex: string;
}

export interface SurfaceSample {
  height: number;
  normalX: number;
  normalY: number;
  normalZ: number;
  onRamp: boolean;
  rampId: string | null;
  surfaceType: 'highway' | 'ramp' | 'dirt' | 'grass';
}

export interface StuntEvent {
  id: number;
  label: string;
  distanceMeters: number;
  airSeconds: number;
  points: number;
  combo: number;
}

export interface PhysicsState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Yaw in radians; 0 faces -Z, positive turns left (counter-clockwise) */
  yaw: number;
  pitch: number;
  roll: number;
  pitchVel: number;
  rollVel: number;
  steerAngle: number; // current front wheel angle in radians
  wheelSpin: number;  // cumulative rotation angle in radians
  boost: number;      // 0..100
  isBoosting: boolean;
  isReversing: boolean;
  isBraking: boolean;
  isDrifting: boolean;
  grounded: boolean;
  onRamp: boolean;
  activeRampId: string | null;
  surfaceType: 'highway' | 'ramp' | 'dirt' | 'grass';
  forwardSpeed: number; // m/s signed
  speedKmh: number;
  // Stunt tracking
  airTime: number;
  takeoffX: number;
  takeoffZ: number;
  takeoffY: number;
  peakHeight: number;
  stuntScore: number;
  combo: number;
  comboTimer: number;
  jumpsLanded: number;
  bestJumpMeters: number;
  topSpeedKmh: number;
  lastLandingImpact: number; // 0..1 normalized for audio/shake/particles
  lastStuntEvent: StuntEvent | null;
  hitstopTimer: number;
  lastBarrierHit: number; // 0..1
  resetCooldown: number;
}

export interface HudTelemetry {
  speedKmh: number;
  boost: number;
  headingDeg: number;
  isBoosting: boolean;
  isReversing: boolean;
  grounded: boolean;
  gearLabel: string;
  stuntScore: number;
  combo: number;
  bestJumpMeters: number;
  topSpeedKmh: number;
  jumpsLanded: number;
  airTime: number;
  distanceMeters: number;
  targetDistanceM: number;
  stageNumber: 1 | 2 | 3;
  stageTitle: string;
  mapId: MapId;
  rank: number;
  totalRacers: number;
  achievementsUnlocked: number;
  achievementsTotal: number;
  latestAchievementTitle: string | null;
  muted: boolean;
  cameraMode: CameraMode;
  lastStuntEvent: StuntEvent | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  rivals: Array<{ x: number; z: number; color: string }>;
}

export const CAR_PAINTS: CarPaintOption[] = [
  { id: 'crimson', name: 'Crimson Red', bodyHex: '#9e1319', stripeHex: '#12151a' },
  { id: 'stuntYellow', name: 'Stunt Yellow', bodyHex: '#e5a41e', stripeHex: '#12151a' },
  { id: 'sunset', name: 'Amber Flare', bodyHex: '#d4541a', stripeHex: '#15181e' },
  { id: 'cobalt', name: 'Cobalt Blue', bodyHex: '#1c4a9c', stripeHex: '#eceff4' },
  { id: 'obsidian', name: 'Stealth Slate', bodyHex: '#20262e', stripeHex: '#f5b82e' },
  { id: 'emerald', name: 'Ridge Green', bodyHex: '#195f44', stripeHex: '#f3f4f6' },
];

export const NITRO_COLORS: NitroColorOption[] = [
  { id: 'cyan', name: 'Cyan Core', coreHex: '#d8fbff', glowHex: '#00e5ff' },
  { id: 'plasma', name: 'Cobalt Arc', coreHex: '#e0e7ff', glowHex: '#3b82f6' },
  { id: 'amber', name: 'Solar Flame', coreHex: '#fef3c7', glowHex: '#ff9e44' },
  { id: 'emerald', name: 'Ion Green', coreHex: '#d1fae5', glowHex: '#10b981' },
];

export const DEFAULT_CAR_CONFIG: CarConfig = {
  modelId: 'muscle',
  paintId: 'crimson',
  stripeStyle: 'twin',
  rimStyle: 'fiveSpoke',
  nitroColorId: 'cyan',
  engineTune: 1.0,
  nitroTune: 1.0,
  gripTune: 1.0,
};

export const DEFAULT_BESTS: PersonalBests = {
  bestJumpMeters: 0,
  topSpeedKmh: 0,
  totalStuntScore: 0,
  jumpsLanded: 0,
  bestDistanceMeters: 0,
  unlockedAchievements: [],
  clearedStages: [],
};

export const QUALITY_PRESET_CONFIGS: Record<
  QualityPreset,
  { resolutionScale: number; shadows: boolean; drawDistance: number; treeCount: number }
> = {
  low: { resolutionScale: 0.7, shadows: false, drawDistance: 0.7, treeCount: 110 },
  medium: { resolutionScale: 0.85, shadows: true, drawDistance: 0.9, treeCount: 210 },
  high: { resolutionScale: 1.0, shadows: true, drawDistance: 1.0, treeCount: 310 },
  ultra: { resolutionScale: 1.25, shadows: true, drawDistance: 1.35, treeCount: 460 },
};

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  qualityPreset: 'high',
  shadows: true,
  resolutionScale: 1.0,
  drawDistance: 1.0,
  steeringSensitivity: 1.0,
  pedalSize: 1.0,
  pedalOpacity: 0.92,
  swapSides: false,
  steeringMode: 'buttons',
  controlLayout: null,
  cameraHeight: 1.0,
  cameraShake: true,
  masterVolume: 80,
};
