import React from 'react';
import { Move, RotateCcw, X } from 'lucide-react';
import {
  DEFAULT_GAME_SETTINGS,
  GameSettings,
  QUALITY_PRESET_CONFIGS,
  QualityPreset,
} from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onCustomizeControls: () => void;
  onClose: () => void;
}

const PRESETS: Array<{ id: QualityPreset; label: string }> = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'ultra', label: 'Ultra' },
];

interface ToggleProps {
  checked: boolean;
  onToggle: () => void;
  ariaLabel: string;
  testId?: string;
}

const ToggleSwitch: React.FC<ToggleProps> = ({
  checked,
  onToggle,
  ariaLabel,
  testId,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    data-testid={testId}
    onClick={onToggle}
    className="relative w-12 h-7 rounded-full border transition-colors shrink-0 cursor-pointer"
    style={{
      backgroundColor: checked ? '#0ea5b8' : 'rgba(255, 255, 255, 0.14)',
      borderColor: checked ? '#4bf0ff' : 'rgba(255, 255, 255, 0.25)',
    }}
  >
    <span
      className="absolute top-0.5 left-0.5 w-5.5 h-5.5 rounded-full bg-white shadow transition-transform"
      style={{
        transform: checked ? 'translateX(20px)' : 'translateX(0)',
      }}
    />
  </button>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onCustomizeControls,
  onClose,
}) => {
  const applyPreset = (preset: QualityPreset) => {
    const cfg = QUALITY_PRESET_CONFIGS[preset];
    onChange({
      ...settings,
      qualityPreset: preset,
      shadows: cfg.shadows,
      resolutionScale: cfg.resolutionScale,
      drawDistance: cfg.drawDistance,
    });
  };

  const update = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: 'rgba(10, 14, 20, 0.70)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl border border-white/20 shadow-[0_18px_52px_rgba(0,0,0,0.65)] overflow-hidden"
        style={{ backgroundColor: 'rgba(20, 25, 33, 0.98)' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-5 pt-5 pb-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wider text-white leading-none">
              SETTINGS
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-white/65 tracking-wide">
              Graphics · on-screen controls · camera · audio
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* GRAPHICS */}
          <section className="space-y-3.5">
            <h3 className="font-display text-xs font-bold tracking-[0.18em] text-[#f5b82e]">
              GRAPHICS
            </h3>

            {/* Quality preset */}
            <div className="rounded-xl bg-black/25 border border-white/10 p-3.5">
              <div className="font-semibold text-sm text-white">Quality preset</div>
              <div className="text-xs text-white/60 mt-0.5">
                Changes pixel ratio, shadows, draw distance and tree density
              </div>
              <div className="mt-3 grid grid-cols-4 gap-1.5">
                {PRESETS.map((p) => {
                  const active = settings.qualityPreset === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      data-testid={`preset-${p.id}`}
                      onClick={() => applyPreset(p.id)}
                      className="font-display text-xs sm:text-sm font-bold tracking-wider py-2 rounded-lg border transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? '#f5b82e' : 'rgba(255, 255, 255, 0.06)',
                        borderColor: active ? '#ffd873' : 'rgba(255, 255, 255, 0.14)',
                        color: active ? '#15181e' : 'rgba(255, 255, 255, 0.88)',
                      }}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Shadows */}
            <div className="flex items-center justify-between gap-4 rounded-xl bg-black/25 border border-white/10 px-3.5 py-3">
              <div>
                <div className="font-semibold text-sm text-white">Shadows</div>
                <div className="text-xs text-white/60 mt-0.5">
                  Dynamic sun shadows (off on Low)
                </div>
              </div>
              <ToggleSwitch
                checked={settings.shadows}
                ariaLabel="Toggle shadows"
                onToggle={() => update('shadows', !settings.shadows)}
              />
            </div>

            {/* Resolution scale */}
            <div className="rounded-xl bg-black/25 border border-white/10 px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm text-white">Resolution scale</div>
                  <div className="text-xs text-white/60 mt-0.5">
                    Lower = faster on weak GPUs
                  </div>
                </div>
                <span className="font-display text-sm font-bold text-[#7ef3ff] tabular-nums">
                  {Math.round(settings.resolutionScale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.5}
                step={0.05}
                value={settings.resolutionScale}
                onChange={(e) => update('resolutionScale', parseFloat(e.target.value))}
                aria-label="Resolution scale"
                className="garage-slider w-full mt-2.5"
              />
            </div>

            {/* Draw distance */}
            <div className="rounded-xl bg-black/25 border border-white/10 px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm text-white">Draw distance</div>
                  <div className="text-xs text-white/60 mt-0.5">
                    Fog and view range
                  </div>
                </div>
                <span className="font-display text-sm font-bold text-[#7ef3ff] tabular-nums">
                  {settings.drawDistance.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.8}
                step={0.1}
                value={settings.drawDistance}
                onChange={(e) => update('drawDistance', parseFloat(e.target.value))}
                aria-label="Draw distance"
                className="garage-slider w-full mt-2.5"
              />
            </div>
          </section>

          {/* ON-SCREEN CONTROLS */}
          <section className="space-y-3.5">
            <h3 className="font-display text-xs font-bold tracking-[0.18em] text-[#f5b82e]">
              ON-SCREEN CONTROLS
            </h3>

            {/* Customize layout (PUBG-style movable buttons) */}
            <div className="rounded-xl bg-[#00e5ff]/10 border border-[#4bf0ff]/35 px-3.5 py-3 flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-sm text-white flex items-center gap-2">
                  Customize button layout
                  {settings.controlLayout && (
                    <span className="text-[10px] font-display font-bold tracking-wider px-1.5 py-0.5 rounded bg-[#4bf0ff]/20 text-[#7ef3ff]">
                      CUSTOM
                    </span>
                  )}
                </div>
                <div className="text-xs text-white/65 mt-0.5">
                  Drag, resize &amp; arrange Gas, Rev, Left, Right &amp; Nitro freely
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {settings.controlLayout && (
                  <button
                    type="button"
                    onClick={() => update('controlLayout', null)}
                    className="font-display text-[11px] font-bold tracking-wider px-2.5 py-2 rounded-lg bg-white/8 hover:bg-white/15 text-white/80 hover:text-white border border-white/15 cursor-pointer"
                  >
                    RESET
                  </button>
                )}
                <button
                  type="button"
                  onClick={onCustomizeControls}
                  data-testid="settings-customize-controls-btn"
                  className="font-display text-xs font-bold tracking-wider px-3.5 py-2 rounded-lg bg-[#f5b82e] hover:bg-[#ffc648] text-[#15181e] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Move className="w-3.5 h-3.5" />
                  EDIT
                </button>
              </div>
            </div>

            {/* Steering sensitivity */}
            <div className="rounded-xl bg-black/25 border border-white/10 px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm text-white">Steering sensitivity</div>
                  <div className="text-xs text-white/60 mt-0.5">
                    How fast the car reacts to the pads and keys
                  </div>
                </div>
                <span className="font-display text-sm font-bold text-[#7ef3ff] tabular-nums">
                  {settings.steeringSensitivity.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.8}
                step={0.05}
                value={settings.steeringSensitivity}
                onChange={(e) => update('steeringSensitivity', parseFloat(e.target.value))}
                aria-label="Steering sensitivity"
                className="garage-slider w-full mt-2.5"
              />
            </div>

            {/* Pedal size */}
            <div className="rounded-xl bg-black/25 border border-white/10 px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold text-sm text-white">Pedal size</div>
                <span className="font-display text-sm font-bold text-[#7ef3ff] tabular-nums">
                  {Math.round(settings.pedalSize * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.4}
                step={0.05}
                value={settings.pedalSize}
                onChange={(e) => update('pedalSize', parseFloat(e.target.value))}
                aria-label="Pedal size"
                className="garage-slider w-full mt-2.5"
              />
            </div>

            {/* Pedal opacity */}
            <div className="rounded-xl bg-black/25 border border-white/10 px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold text-sm text-white">Pedal opacity</div>
                <span className="font-display text-sm font-bold text-[#7ef3ff] tabular-nums">
                  {Math.round(settings.pedalOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.25}
                max={1.0}
                step={0.01}
                value={settings.pedalOpacity}
                onChange={(e) => update('pedalOpacity', parseFloat(e.target.value))}
                aria-label="Pedal opacity"
                className="garage-slider w-full mt-2.5"
              />
            </div>

            {/* Swap sides */}
            <div className="flex items-center justify-between gap-4 rounded-xl bg-black/25 border border-white/10 px-3.5 py-3">
              <div>
                <div className="font-semibold text-sm text-white">Swap sides</div>
                <div className="text-xs text-white/60 mt-0.5">
                  Steering on the right, pedals on the left
                </div>
              </div>
              <ToggleSwitch
                checked={settings.swapSides}
                ariaLabel="Swap control sides"
                testId="toggle-swap-sides"
                onToggle={() => update('swapSides', !settings.swapSides)}
              />
            </div>
          </section>

          {/* CAMERA & AUDIO */}
          <section className="space-y-3.5">
            <h3 className="font-display text-xs font-bold tracking-[0.18em] text-[#f5b82e]">
              CAMERA &amp; AUDIO
            </h3>

            {/* Camera height */}
            <div className="rounded-xl bg-black/25 border border-white/10 px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm text-white">Camera height</div>
                  <div className="text-xs text-white/60 mt-0.5">
                    Chase-cam lift
                  </div>
                </div>
                <span className="font-display text-sm font-bold text-[#7ef3ff] tabular-nums">
                  {settings.cameraHeight.toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={0.65}
                max={1.6}
                step={0.05}
                value={settings.cameraHeight}
                onChange={(e) => update('cameraHeight', parseFloat(e.target.value))}
                aria-label="Camera height"
                className="garage-slider w-full mt-2.5"
              />
            </div>

            {/* Camera shake */}
            <div className="flex items-center justify-between gap-4 rounded-xl bg-black/25 border border-white/10 px-3.5 py-3">
              <div>
                <div className="font-semibold text-sm text-white">Camera shake</div>
                <div className="text-xs text-white/60 mt-0.5">
                  Impact and landing shake
                </div>
              </div>
              <ToggleSwitch
                checked={settings.cameraShake}
                ariaLabel="Toggle camera shake"
                onToggle={() => update('cameraShake', !settings.cameraShake)}
              />
            </div>

            {/* Master volume */}
            <div className="rounded-xl bg-black/25 border border-white/10 px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold text-sm text-white">Master volume</div>
                <span className="font-display text-sm font-bold text-[#7ef3ff] tabular-nums">
                  {Math.round(settings.masterVolume)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={settings.masterVolume}
                onChange={(e) => update('masterVolume', parseInt(e.target.value, 10))}
                aria-label="Master volume"
                className="garage-slider w-full mt-2.5"
              />
            </div>
          </section>

          <p className="text-[11px] leading-relaxed text-white/55 text-center pt-1">
            Settings are saved on this device. Quality changes rebuild the map with the matching vegetation density.
          </p>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-white/10 bg-black/20">
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_GAME_SETTINGS })}
            className="font-display text-xs font-semibold tracking-wider px-3.5 py-2 rounded-lg text-white/75 hover:text-white bg-white/5 hover:bg-white/12 border border-white/15 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            RESET DEFAULTS
          </button>
          <button
            type="button"
            onClick={onClose}
            className="font-display text-sm font-bold tracking-wider px-6 py-2 rounded-lg bg-[#f5b82e] hover:bg-[#ffc648] text-[#15181e] transition-colors cursor-pointer"
          >
            DONE
          </button>
        </div>
      </div>
    </div>
  );
};
