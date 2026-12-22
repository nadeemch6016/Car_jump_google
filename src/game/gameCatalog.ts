import { CarModelId, MapId } from './types';

export interface CarModelDef {
  id: CarModelId;
  name: string;
  tagline: string;
  defaultPaintId: string;
  engineTune: number;
  nitroTune: number;
  gripTune: number;
  speedStat: number; // 0..100 visual bar
  nitroStat: number;
  gripStat: number;
}

export interface MapThemeDef {
  id: MapId;
  name: string;
  subtitle: string;
  accentHex: string;
  zenithHex: string;
  midHex: string;
  horizonHex: string;
  sunGlowHex: string;
  fogHex: string;
  fogDensity: number;
  sunColorHex: string;
  sunIntensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  terrainTintHex: string;
  foliageTintHex: string;
  rampTintHex: string;
  swatchGradient: string;
}

export interface StageDef {
  id: string;
  mapId: MapId;
  stageNumber: 1 | 2 | 3;
  title: string;
  targetDistanceM: number;
  targetScore: number;
  aiCount: number;
  aiBaseSpeedMps: number;
  aiTip: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
}

export const CAR_MODELS: CarModelDef[] = [
  {
    id: 'muscle',
    name: 'Apex Muscle',
    tagline: 'Balanced V8 Fastback',
    defaultPaintId: 'crimson',
    engineTune: 1.0,
    nitroTune: 1.0,
    gripTune: 1.0,
    speedStat: 78,
    nitroStat: 76,
    gripStat: 74,
  },
  {
    id: 'gt',
    name: 'Drift GT',
    tagline: 'Agile Wide-Body Coupe',
    defaultPaintId: 'cobalt',
    engineTune: 1.06,
    nitroTune: 0.96,
    gripTune: 1.22,
    speedStat: 84,
    nitroStat: 72,
    gripStat: 94,
  },
  {
    id: 'buggy',
    name: 'Dune Buggy',
    tagline: 'Lifted Stunt Rail',
    defaultPaintId: 'stuntYellow',
    engineTune: 0.95,
    nitroTune: 1.18,
    gripTune: 1.1,
    speedStat: 70,
    nitroStat: 88,
    gripStat: 86,
  },
  {
    id: 'hyper',
    name: 'Hyper Wedge',
    tagline: 'Twin-Aero Supercar',
    defaultPaintId: 'obsidian',
    engineTune: 1.22,
    nitroTune: 1.28,
    gripTune: 1.08,
    speedStat: 96,
    nitroStat: 95,
    gripStat: 84,
  },
];

export const MAP_THEMES: MapThemeDef[] = [
  {
    id: 'sunset',
    name: 'Sunset Valley',
    subtitle: 'Golden Highway',
    accentHex: '#f5b82e',
    zenithHex: '#1f3254',
    midHex: '#6b4f6e',
    horizonHex: '#e88a38',
    sunGlowHex: '#ffaf52',
    fogHex: '#a87259',
    fogDensity: 0.002,
    sunColorHex: '#ff9e44',
    sunIntensity: 1.38,
    hemiSkyHex: '#637aa3',
    hemiGroundHex: '#4f4030',
    hemiIntensity: 0.72,
    terrainTintHex: '#ffffff',
    foliageTintHex: '#2c4020',
    rampTintHex: '#ffd86b',
    swatchGradient: 'linear-gradient(135deg, #1f3254 0%, #9b595f 48%, #f5a042 100%)',
  },
  {
    id: 'canyon',
    name: 'Desert Canyon',
    subtitle: 'Red-Rock Dunes',
    accentHex: '#fb923c',
    zenithHex: '#2c425c',
    midHex: '#a15a3f',
    horizonHex: '#f29f58',
    sunGlowHex: '#ffcf78',
    fogHex: '#c98856',
    fogDensity: 0.0022,
    sunColorHex: '#ffbe6b',
    sunIntensity: 1.48,
    hemiSkyHex: '#89a3bd',
    hemiGroundHex: '#7a4b2c',
    hemiIntensity: 0.78,
    terrainTintHex: '#e6a66e',
    foliageTintHex: '#6f6537',
    rampTintHex: '#ffbf5e',
    swatchGradient: 'linear-gradient(135deg, #4b5563 0%, #b45309 55%, #fcd34d 100%)',
  },
  {
    id: 'cyber',
    name: 'Cyber Night',
    subtitle: 'Neon Expressway',
    accentHex: '#38bdf8',
    zenithHex: '#0b1026',
    midHex: '#2c1f57',
    horizonHex: '#0e7490',
    sunGlowHex: '#38bdf8',
    fogHex: '#182447',
    fogDensity: 0.0024,
    sunColorHex: '#8ed8ff',
    sunIntensity: 1.15,
    hemiSkyHex: '#3e5ba8',
    hemiGroundHex: '#1a1f36',
    hemiIntensity: 0.76,
    terrainTintHex: '#596b8f',
    foliageTintHex: '#1d364a',
    rampTintHex: '#7ef3ff',
    swatchGradient: 'linear-gradient(135deg, #0b1026 0%, #4c1d95 55%, #06b6d4 100%)',
  },
];

export const STAGES: StageDef[] = [
  // Sunset Valley
  {
    id: 'sunset-1',
    mapId: 'sunset',
    stageNumber: 1,
    title: 'Warm-Up Run',
    targetDistanceM: 350,
    targetScore: 200,
    aiCount: 1,
    aiBaseSpeedMps: 27,
    aiTip: 'Draft behind the AI rival, then tap Nitro on the yellow ramp!',
  },
  {
    id: 'sunset-2',
    mapId: 'sunset',
    stageNumber: 2,
    title: 'Highway Duel',
    targetDistanceM: 550,
    targetScore: 600,
    aiCount: 2,
    aiBaseSpeedMps: 33,
    aiTip: 'Chain clean jumps to build combo multipliers faster than the pack.',
  },
  {
    id: 'sunset-3',
    mapId: 'sunset',
    stageNumber: 3,
    title: 'Sunset Boss',
    targetDistanceM: 750,
    targetScore: 1100,
    aiCount: 3,
    aiBaseSpeedMps: 39,
    aiTip: 'Apex rivals boost on straights — save Nitro for the final 150m!',
  },
  // Desert Canyon
  {
    id: 'canyon-1',
    mapId: 'canyon',
    stageNumber: 1,
    title: 'Dune Sprint',
    targetDistanceM: 400,
    targetScore: 300,
    aiCount: 2,
    aiBaseSpeedMps: 30,
    aiTip: 'Dune Buggy softens heavy canyon landings for faster recovery.',
  },
  {
    id: 'canyon-2',
    mapId: 'canyon',
    stageNumber: 2,
    title: 'Dust Storm',
    targetDistanceM: 600,
    targetScore: 750,
    aiCount: 2,
    aiBaseSpeedMps: 36,
    aiTip: 'Stay inside the painted lanes to keep peak grip & top speed.',
  },
  {
    id: 'canyon-3',
    mapId: 'canyon',
    stageNumber: 3,
    title: 'Canyon King',
    targetDistanceM: 820,
    targetScore: 1300,
    aiCount: 3,
    aiBaseSpeedMps: 42,
    aiTip: 'Hyper Wedge shines here — launch straight and keep Nitro topped up.',
  },
  // Cyber Night
  {
    id: 'cyber-1',
    mapId: 'cyber',
    stageNumber: 1,
    title: 'Neon Entry',
    targetDistanceM: 420,
    targetScore: 350,
    aiCount: 2,
    aiBaseSpeedMps: 32,
    aiTip: 'Drift GT holds tight lines around rival racers in the dark.',
  },
  {
    id: 'cyber-2',
    mapId: 'cyber',
    stageNumber: 2,
    title: 'Pulse Rush',
    targetDistanceM: 650,
    targetScore: 900,
    aiCount: 3,
    aiBaseSpeedMps: 38,
    aiTip: 'Hit the left and right lane ramps to out-jump aggressive AI units.',
  },
  {
    id: 'cyber-3',
    mapId: 'cyber',
    stageNumber: 3,
    title: 'Overdrive',
    targetDistanceM: 900,
    targetScore: 1600,
    aiCount: 3,
    aiBaseSpeedMps: 44,
    aiTip: 'Max speed + chained air combos unlock the Cyber Overdrive crown!',
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_run', title: 'First Gear', desc: 'Cover 100m on any map' },
  { id: 'speed_150', title: 'Speed Demon', desc: 'Hit 150 KM/H' },
  { id: 'air_35', title: 'Sky High', desc: 'Land a 35m+ stunt jump' },
  { id: 'nitro_pro', title: 'Boost Master', desc: 'Score 500+ stunt points' },
  { id: 'stage_clear', title: 'Stage Clear', desc: 'Finish any stage goal' },
  { id: 'beat_ai', title: 'Rival Crusher', desc: 'Finish 1st against AI rivals' },
  { id: 'three_stages', title: 'Tour Champ', desc: 'Clear 3 different stages' },
];

export function getCarModelDef(id: CarModelId): CarModelDef {
  return CAR_MODELS.find((m) => m.id === id) ?? CAR_MODELS[0];
}

export function getMapThemeDef(id: MapId): MapThemeDef {
  return MAP_THEMES.find((m) => m.id === id) ?? MAP_THEMES[0];
}

export function getStageDef(mapId: MapId, stageNumber: 1 | 2 | 3): StageDef {
  return (
    STAGES.find((s) => s.mapId === mapId && s.stageNumber === stageNumber) ?? STAGES[0]
  );
}

export function getNextStageRef(
  mapId: MapId,
  stageNumber: 1 | 2 | 3,
): { mapId: MapId; stageNumber: 1 | 2 | 3 } {
  if (stageNumber < 3) {
    return { mapId, stageNumber: (stageNumber + 1) as 1 | 2 | 3 };
  }
  const idx = MAP_THEMES.findIndex((m) => m.id === mapId);
  const nextMap = MAP_THEMES[(idx + 1) % MAP_THEMES.length];
  return { mapId: nextMap.id, stageNumber: 1 };
}

/** Adaptive AI speed calculation (subtle rubber-banding keeps races fun and tense) */
export function computeAiTargetSpeed(
  baseSpeedMps: number,
  rivalDistanceM: number,
  playerDistanceM: number,
  skillOffset: number,
): number {
  const gap = playerDistanceM - rivalDistanceM; // positive = player ahead
  const catchup = Math.max(-7, Math.min(11, gap * 0.14));
  return Math.max(16, Math.min(58, baseSpeedMps + skillOffset + catchup));
}

export function formatDistanceLabel(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(2)} km`;
  }
  return `${Math.round(Math.max(0, meters))}m`;
}
