import React, { useState } from 'react';
import {
  CAR_PAINTS,
  CarConfig,
  NITRO_COLORS,
  PersonalBests,
  RimStyle,
  StripeStyle,
} from '../game/types';

interface GarageOverlayProps {
  config: CarConfig;
  bests: PersonalBests;
  onChangeConfig: (cfg: CarConfig) => void;
  onDrive: () => void;
}

type GarageTab = 'paint' | 'wheels' | 'tuning';

const STRIPE_OPTIONS: Array<{ id: StripeStyle; label: string }> = [
  { id: 'twin', label: 'Twin' },
  { id: 'single', label: 'Center' },
  { id: 'none', label: 'Clean' },
];

const RIM_OPTIONS: Array<{ id: RimStyle; label: string }> = [
  { id: 'fiveSpoke', label: '5-Spoke' },
  { id: 'mesh', label: 'Mesh' },
  { id: 'deepDish', label: 'Deep Dish' },
];

export const GarageOverlay: React.FC<GarageOverlayProps> = ({
  config,
  bests,
  onChangeConfig,
  onDrive,
}) => {
  const [tab, setTab] = useState<GarageTab>('paint');

  const update = (patch: Partial<CarConfig>) => {
    onChangeConfig({ ...config, ...patch });
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 pointer-events-none">
      {/* Top Row: Garage Title & Drive Back Button */}
      <div className="flex items-start justify-between gap-4">
        <div
          className="px-4 py-2.5 rounded-lg border border-white/15"
          style={{ backgroundColor: 'rgba(22, 27, 34, 0.82)' }}
        >
          <h1 className="font-display text-2xl font-bold tracking-wider text-white">
            GARAGE
          </h1>
          <div className="text-xs font-medium text-white/75 tabular-nums flex items-center gap-2 mt-0.5">
            <span>Best Jump {Math.round(bests.bestJumpMeters)}m</span>
            <span aria-hidden="true">·</span>
            <span>Top {Math.round(bests.topSpeedKmh)} KM/H</span>
            <span aria-hidden="true">·</span>
            <span>{Math.round(bests.jumpsLanded)} Jumps</span>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onDrive();
          }}
          className="pointer-events-auto font-display text-base font-bold tracking-wider px-6 py-2.5 rounded-lg bg-[#f5b82e] hover:bg-[#ffc648] active:scale-[0.98] text-[#15181e] border-2 border-[#161a22] shadow-[0_6px_18px_rgba(0,0,0,0.42)] cursor-pointer whitespace-nowrap"
        >
          ◄ DRIVE
        </button>
      </div>

      {/* Bottom Dock: Compact Customization Controls (center viewport stays 100% open for turntable car) */}
      <div className="mx-auto w-full max-w-[760px] pointer-events-auto">
        <div
          className="rounded-xl border border-white/18 p-4 shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
          style={{ backgroundColor: 'rgba(22, 27, 34, 0.88)' }}
        >
          {/* Tabs */}
          <div className="flex items-center justify-between gap-4 border-b border-white/12 pb-3 mb-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-black/35">
              {(['paint', 'wheels', 'tuning'] as GarageTab[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`font-display text-xs sm:text-sm font-semibold tracking-wider px-4 py-1.5 rounded-md transition-colors cursor-pointer uppercase ${
                    tab === id
                      ? 'bg-[#00e5ff] text-[#0c141c]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {id}
                </button>
              ))}
            </div>
            <span className="hidden sm:inline text-xs text-white/60">
              Drag car to orbit view
            </span>
          </div>

          {tab === 'paint' && (
            <div className="flex flex-wrap items-center justify-between gap-5">
              <div>
                <div className="text-[11px] font-semibold tracking-widest text-white/65 mb-2">
                  BODY PAINT
                </div>
                <div className="flex items-center gap-2.5">
                  {CAR_PAINTS.map((p) => {
                    const active = config.paintId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => update({ paintId: p.id })}
                        aria-label={`Paint ${p.name}`}
                        title={p.name}
                        className="w-8 h-8 rounded-full transition-transform cursor-pointer"
                        style={{
                          backgroundColor: p.bodyHex,
                          border: active
                            ? '3px solid #00e5ff'
                            : '2px solid rgba(255,255,255,0.45)',
                          transform: active ? 'scale(1.14)' : 'scale(1)',
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold tracking-widest text-white/65 mb-2">
                  RACING STRIPES
                </div>
                <div className="flex items-center gap-1.5">
                  {STRIPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update({ stripeStyle: opt.id })}
                      className={`text-xs font-semibold px-3.5 py-1.5 rounded-md border transition-colors cursor-pointer ${
                        config.stripeStyle === opt.id
                          ? 'bg-white text-[#15181e] border-white'
                          : 'bg-white/5 text-white/80 border-white/20 hover:bg-white/15'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'wheels' && (
            <div className="flex flex-wrap items-center justify-between gap-5">
              <div>
                <div className="text-[11px] font-semibold tracking-widest text-white/65 mb-2">
                  WHEEL RIMS
                </div>
                <div className="flex items-center gap-2">
                  {RIM_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update({ rimStyle: opt.id })}
                      className={`text-xs font-semibold px-4 py-1.5 rounded-md border transition-colors cursor-pointer ${
                        config.rimStyle === opt.id
                          ? 'bg-white text-[#15181e] border-white'
                          : 'bg-white/5 text-white/80 border-white/20 hover:bg-white/15'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold tracking-widest text-white/65 mb-2">
                  NITRO FLAME
                </div>
                <div className="flex items-center gap-2.5">
                  {NITRO_COLORS.map((n) => {
                    const active = config.nitroColorId === n.id;
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => update({ nitroColorId: n.id })}
                        aria-label={`Nitro ${n.name}`}
                        title={n.name}
                        className="w-8 h-8 rounded-full transition-transform cursor-pointer"
                        style={{
                          background: `radial-gradient(circle, ${n.coreHex} 18%, ${n.glowHex} 75%)`,
                          border: active
                            ? '3px solid #ffffff'
                            : '2px solid rgba(255,255,255,0.4)',
                          transform: active ? 'scale(1.14)' : 'scale(1)',
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'tuning' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block">
                <div className="flex justify-between text-xs font-semibold text-white/85 mb-1.5 tabular-nums">
                  <span>ENGINE FORCE</span>
                  <span className="text-[#00e5ff]">
                    {Math.round(config.engineTune * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  className="garage-slider"
                  min={0.85}
                  max={1.25}
                  step={0.05}
                  value={config.engineTune}
                  onChange={(e) => update({ engineTune: Number(e.target.value) })}
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-xs font-semibold text-white/85 mb-1.5 tabular-nums">
                  <span>NITRO THRUST</span>
                  <span className="text-[#00e5ff]">
                    {Math.round(config.nitroTune * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  className="garage-slider"
                  min={0.85}
                  max={1.35}
                  step={0.05}
                  value={config.nitroTune}
                  onChange={(e) => update({ nitroTune: Number(e.target.value) })}
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-xs font-semibold text-white/85 mb-1.5 tabular-nums">
                  <span>TIRE GRIP</span>
                  <span className="text-[#00e5ff]">
                    {Math.round(config.gripTune * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  className="garage-slider"
                  min={0.85}
                  max={1.25}
                  step={0.05}
                  value={config.gripTune}
                  onChange={(e) => update({ gripTune: Number(e.target.value) })}
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
