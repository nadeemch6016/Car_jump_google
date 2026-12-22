import { ControlButtonId, ControlButtonLayout, ControlLayoutMap } from './types';

export type ControlLayoutPreset = 'default' | 'claw' | 'swapped';

export const CONTROL_BUTTON_IDS: ControlButtonId[] = [
  'left',
  'right',
  'steer',
  'gas',
  'rev',
  'nitro',
];

export const CONTROL_BUTTON_META: Record<
  ControlButtonId,
  { title: string; shortLabel: string; hint: string }
> = {
  left: { title: 'STEER LEFT', shortLabel: 'LEFT', hint: 'Turn left' },
  right: { title: 'STEER RIGHT', shortLabel: 'RIGHT', hint: 'Turn right' },
  steer: { title: 'STEER', shortLabel: 'STEER', hint: 'Drag left / right to steer' },
  gas: { title: 'GAS', shortLabel: 'GAS', hint: 'Accelerate forward' },
  rev: { title: 'REV / BRAKE', shortLabel: 'REV / BRAKE', hint: 'Brake & reverse' },
  nitro: { title: 'NITRO', shortLabel: 'NITRO', hint: 'Fire exhaust boost' },
};

/**
 * Safe viewport clamping bounds so no draggable control or its label chip
 * can ever hide behind the fixed compact top bar (~48-56px tall).
 */
export const LAYOUT_BOUNDS = {
  minX: 0.06,
  maxX: 0.94,
  minY: 0.24,
  maxY: 0.92,
  minScale: 0.65,
  maxScale: 1.65,
  minOpacity: 0.2,
  maxOpacity: 1.0,
} as const;

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function snapNormalized(val: number, step = 0.02): number {
  return Math.round(val / step) * step;
}

export function clampControlButton(
  item: Partial<ControlButtonLayout>,
  fallback: ControlButtonLayout,
): ControlButtonLayout {
  const x = typeof item.x === 'number' && Number.isFinite(item.x) ? item.x : fallback.x;
  const y = typeof item.y === 'number' && Number.isFinite(item.y) ? item.y : fallback.y;
  const scale =
    typeof item.scale === 'number' && Number.isFinite(item.scale) ? item.scale : fallback.scale;
  const opacity =
    typeof item.opacity === 'number' && Number.isFinite(item.opacity)
      ? item.opacity
      : fallback.opacity;

  return {
    x: clamp(x, LAYOUT_BOUNDS.minX, LAYOUT_BOUNDS.maxX),
    y: clamp(y, LAYOUT_BOUNDS.minY, LAYOUT_BOUNDS.maxY),
    scale: clamp(scale, LAYOUT_BOUNDS.minScale, LAYOUT_BOUNDS.maxScale),
    opacity: clamp(opacity, LAYOUT_BOUNDS.minOpacity, LAYOUT_BOUNDS.maxOpacity),
  };
}

export function cloneControlLayout(layout: ControlLayoutMap): ControlLayoutMap {
  return {
    left: { ...layout.left },
    right: { ...layout.right },
    steer: { ...layout.steer },
    gas: { ...layout.gas },
    rev: { ...layout.rev },
    nitro: { ...layout.nitro },
  };
}

export function getDefaultControlLayout(
  width: number,
  height: number,
  swapSides = false,
): ControlLayoutMap {
  const isNarrow = width < 640;
  const baseOpacity = 0.92;

  const base: ControlLayoutMap = isNarrow
    ? {
        left: { x: 0.13, y: 0.87, scale: 1.0, opacity: baseOpacity },
        right: { x: 0.34, y: 0.87, scale: 1.0, opacity: baseOpacity },
        steer: { x: 0.24, y: 0.84, scale: 1.0, opacity: baseOpacity },
        nitro: { x: 0.56, y: 0.87, scale: 0.96, opacity: baseOpacity },
        rev: { x: 0.74, y: 0.86, scale: 1.0, opacity: baseOpacity },
        gas: { x: 0.89, y: 0.83, scale: 1.0, opacity: baseOpacity },
      }
    : {
        left: { x: 0.08, y: 0.82, scale: 1.0, opacity: baseOpacity },
        right: { x: 0.19, y: 0.82, scale: 1.0, opacity: baseOpacity },
        steer: { x: 0.16, y: 0.80, scale: 1.0, opacity: baseOpacity },
        nitro: { x: 0.71, y: 0.82, scale: 1.0, opacity: baseOpacity },
        rev: { x: 0.82, y: 0.82, scale: 1.0, opacity: baseOpacity },
        gas: { x: 0.93, y: 0.77, scale: 1.0, opacity: baseOpacity },
      };

  return swapSides ? mirrorLayoutHorizontally(base) : base;
}

export function mirrorLayoutHorizontally(layout: ControlLayoutMap): ControlLayoutMap {
  return {
    left: clampControlButton({ ...layout.left, x: 1 - layout.right.x }, layout.left),
    right: clampControlButton({ ...layout.right, x: 1 - layout.left.x }, layout.right),
    steer: clampControlButton({ ...layout.steer, x: 1 - layout.steer.x }, layout.steer),
    gas: clampControlButton({ ...layout.gas, x: 1 - layout.gas.x }, layout.gas),
    rev: clampControlButton({ ...layout.rev, x: 1 - layout.rev.x }, layout.rev),
    nitro: clampControlButton({ ...layout.nitro, x: 1 - layout.nitro.x }, layout.nitro),
  };
}

/**
 * Generates PUBG-inspired layout presets:
 * - default: balanced corner layout
 * - claw: 4-finger layout placing Nitro & Rev/Brake higher for index fingers
 * - swapped: mirrored left/right corner layout
 */
export function applyControlPreset(
  preset: ControlLayoutPreset,
  width: number,
  height: number,
): ControlLayoutMap {
  if (preset === 'default') {
    return getDefaultControlLayout(width, height, false);
  }
  if (preset === 'swapped') {
    return getDefaultControlLayout(width, height, true);
  }

  const isNarrow = width < 640;
  if (isNarrow) {
    return {
      left: { x: 0.13, y: 0.86, scale: 1.06, opacity: 0.9 },
      right: { x: 0.34, y: 0.86, scale: 1.06, opacity: 0.9 },
      steer: { x: 0.23, y: 0.83, scale: 1.04, opacity: 0.9 },
      nitro: { x: 0.16, y: 0.34, scale: 1.04, opacity: 0.9 },
      rev: { x: 0.84, y: 0.36, scale: 1.02, opacity: 0.9 },
      gas: { x: 0.86, y: 0.81, scale: 1.12, opacity: 0.92 },
    };
  }

  return {
    left: { x: 0.09, y: 0.84, scale: 1.06, opacity: 0.9 },
    right: { x: 0.18, y: 0.84, scale: 1.06, opacity: 0.9 },
    steer: { x: 0.15, y: 0.79, scale: 1.06, opacity: 0.9 },
    nitro: { x: 0.11, y: 0.36, scale: 1.08, opacity: 0.9 },
    rev: { x: 0.89, y: 0.36, scale: 1.02, opacity: 0.9 },
    gas: { x: 0.9, y: 0.79, scale: 1.12, opacity: 0.92 },
  };
}

export function sanitizeControlLayout(raw: unknown): ControlLayoutMap | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, Partial<ControlButtonLayout>>;
  const fallback = getDefaultControlLayout(1280, 720, false);

  let validCount = 0;
  const result = {} as ControlLayoutMap;
  for (const id of CONTROL_BUTTON_IDS) {
    const entry = obj[id];
    if (entry && typeof entry === 'object') {
      validCount++;
      result[id] = clampControlButton(entry, fallback[id]);
    } else {
      result[id] = { ...fallback[id] };
    }
  }
  return validCount > 0 ? result : null;
}

export function moveButtonByNormalizedDelta(
  item: ControlButtonLayout,
  dx: number,
  dy: number,
  snapToGrid = false,
): ControlButtonLayout {
  let nx = clamp(item.x + dx, LAYOUT_BOUNDS.minX, LAYOUT_BOUNDS.maxX);
  let ny = clamp(item.y + dy, LAYOUT_BOUNDS.minY, LAYOUT_BOUNDS.maxY);
  if (snapToGrid) {
    nx = clamp(snapNormalized(nx, 0.02), LAYOUT_BOUNDS.minX, LAYOUT_BOUNDS.maxX);
    ny = clamp(snapNormalized(ny, 0.02), LAYOUT_BOUNDS.minY, LAYOUT_BOUNDS.maxY);
  }
  return { ...item, x: nx, y: ny };
}
