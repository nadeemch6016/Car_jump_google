import {
  CarConfig,
  DEFAULT_BESTS,
  DEFAULT_CAR_CONFIG,
  DEFAULT_GAME_SETTINGS,
  GameSettings,
  PersonalBests,
} from './types';
import { sanitizeControlLayout } from './controlsLayout';

const CONFIG_KEY = 'stuntracer_car_config_v1';
const BESTS_KEY = 'stuntracer_bests_v1';
const MUTE_KEY = 'stuntracer_muted_v1';
const SETTINGS_KEY = 'stuntracer_settings_v1';

export function loadCarConfig(): CarConfig {
  try {
    const raw = window.localStorage.getItem(CONFIG_KEY);
    if (!raw) return { ...DEFAULT_CAR_CONFIG };
    const parsed = JSON.parse(raw) as Partial<CarConfig>;
    const validModel =
      parsed.modelId === 'muscle' ||
      parsed.modelId === 'gt' ||
      parsed.modelId === 'buggy' ||
      parsed.modelId === 'hyper'
        ? parsed.modelId
        : DEFAULT_CAR_CONFIG.modelId;
    return { ...DEFAULT_CAR_CONFIG, ...parsed, modelId: validModel };
  } catch {
    return { ...DEFAULT_CAR_CONFIG };
  }
}

export function saveCarConfig(config: CarConfig): void {
  try {
    window.localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export function loadPersonalBests(): PersonalBests {
  try {
    const raw = window.localStorage.getItem(BESTS_KEY);
    if (!raw) return { ...DEFAULT_BESTS };
    const parsed = JSON.parse(raw) as Partial<PersonalBests>;
    return {
      bestJumpMeters: Number(parsed.bestJumpMeters) || 0,
      topSpeedKmh: Number(parsed.topSpeedKmh) || 0,
      totalStuntScore: Number(parsed.totalStuntScore) || 0,
      jumpsLanded: Number(parsed.jumpsLanded) || 0,
      bestDistanceMeters: Number(parsed.bestDistanceMeters) || 0,
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements.filter((v): v is string => typeof v === 'string')
        : [],
      clearedStages: Array.isArray(parsed.clearedStages)
        ? parsed.clearedStages.filter((v): v is string => typeof v === 'string')
        : [],
    };
  } catch {
    return { ...DEFAULT_BESTS };
  }
}

export function savePersonalBests(bests: PersonalBests): void {
  try {
    window.localStorage.setItem(BESTS_KEY, JSON.stringify(bests));
  } catch {
    // ignore storage errors
  }
}

export function loadMutedPref(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveMutedPref(muted: boolean): void {
  try {
    window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function loadGameSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_GAME_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const validPreset =
      parsed.qualityPreset === 'low' ||
      parsed.qualityPreset === 'medium' ||
      parsed.qualityPreset === 'high' ||
      parsed.qualityPreset === 'ultra'
        ? parsed.qualityPreset
        : DEFAULT_GAME_SETTINGS.qualityPreset;
    return {
      qualityPreset: validPreset,
      shadows: typeof parsed.shadows === 'boolean' ? parsed.shadows : DEFAULT_GAME_SETTINGS.shadows,
      resolutionScale:
        typeof parsed.resolutionScale === 'number'
          ? Math.max(0.5, Math.min(1.5, parsed.resolutionScale))
          : DEFAULT_GAME_SETTINGS.resolutionScale,
      drawDistance:
        typeof parsed.drawDistance === 'number'
          ? Math.max(0.5, Math.min(1.8, parsed.drawDistance))
          : DEFAULT_GAME_SETTINGS.drawDistance,
      steeringSensitivity:
        typeof parsed.steeringSensitivity === 'number'
          ? Math.max(0.5, Math.min(1.8, parsed.steeringSensitivity))
          : DEFAULT_GAME_SETTINGS.steeringSensitivity,
      pedalSize:
        typeof parsed.pedalSize === 'number'
          ? Math.max(0.75, Math.min(1.4, parsed.pedalSize))
          : DEFAULT_GAME_SETTINGS.pedalSize,
      pedalOpacity:
        typeof parsed.pedalOpacity === 'number'
          ? Math.max(0.25, Math.min(1.0, parsed.pedalOpacity))
          : DEFAULT_GAME_SETTINGS.pedalOpacity,
      swapSides:
        typeof parsed.swapSides === 'boolean' ? parsed.swapSides : DEFAULT_GAME_SETTINGS.swapSides,
      steeringMode:
        parsed.steeringMode === 'buttons' ||
        parsed.steeringMode === 'wheel' ||
        parsed.steeringMode === 'slider'
          ? parsed.steeringMode
          : DEFAULT_GAME_SETTINGS.steeringMode,
      controlLayout: sanitizeControlLayout(parsed.controlLayout),
      cameraHeight:
        typeof parsed.cameraHeight === 'number'
          ? Math.max(0.65, Math.min(1.6, parsed.cameraHeight))
          : DEFAULT_GAME_SETTINGS.cameraHeight,
      cameraShake:
        typeof parsed.cameraShake === 'boolean'
          ? parsed.cameraShake
          : DEFAULT_GAME_SETTINGS.cameraShake,
      masterVolume:
        typeof parsed.masterVolume === 'number'
          ? Math.max(0, Math.min(100, parsed.masterVolume))
          : DEFAULT_GAME_SETTINGS.masterVolume,
    };
  } catch {
    return { ...DEFAULT_GAME_SETTINGS };
  }
}

export function saveGameSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}
