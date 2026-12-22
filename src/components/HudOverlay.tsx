import React, { useEffect, useState } from 'react';
import { Award, Flag, Move, Pause, Settings, Trophy, Volume2, VolumeX } from 'lucide-react';
import { GameSettings, HudTelemetry, InputState, StuntEvent } from '../game/types';
import { formatDistanceLabel } from '../game/gameCatalog';
import { SteeringSlider, SteeringWheel } from './SteeringControls';
import { MinimapCanvas } from './MinimapCanvas';

interface HudOverlayProps {
  telemetry: HudTelemetry;
  settings: GameSettings;
  shareFeedback: 'shared' | 'copied' | 'error' | null;
  onOpenGarage: () => void;
  onOpenSettings: () => void;
  onCustomizeControls: () => void;
  onPause: () => void;
  onReset: () => void;
  onToggleMute: () => void;
  onCycleCamera: () => void;
  onShare: () => void;
  onTouchInput: (partial: Partial<InputState>) => void;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  telemetry,
  settings,
  shareFeedback,
  onOpenSettings,
  onCustomizeControls,
  onPause,
  onToggleMute,
  onTouchInput,
}) => {
  const [activeStunt, setActiveStunt] = useState<StuntEvent | null>(null);
  const [nitroHeld, setNitroHeld] = useState(false);
  const [gasHeld, setGasHeld] = useState(false);
  const [revHeld, setRevHeld] = useState(false);
  const [leftHeld, setLeftHeld] = useState(false);
  const [rightHeld, setRightHeld] = useState(false);

  // Transient stunt popup auto-clears after 2.4s
  useEffect(() => {
    if (!telemetry.lastStuntEvent) return;
    setActiveStunt(telemetry.lastStuntEvent);
    const t = window.setTimeout(() => setActiveStunt(null), 2400);
    return () => window.clearTimeout(t);
  }, [telemetry.lastStuntEvent?.id]);

  const boostPct = Math.max(0, Math.min(100, telemetry.boost));
  const stageProgressPct = Math.max(
    0,
    Math.min(100, (telemetry.distanceMeters / Math.max(1, telemetry.targetDistanceM)) * 100),
  );

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
      {/* FIXED COMPACT TOP BAR: Speed + Boost | Distance + Stage/AI Rank | Achievements | Settings + Pause */}
      <header
        className="w-full px-2 sm:px-4 pt-1.5 sm:pt-2.5 flex flex-col items-center gap-1.5"
        data-testid="hud-top-bar"
      >
        <div
          className="pointer-events-auto w-full max-w-6xl rounded-xl border border-white/18 px-2.5 sm:px-4 py-1.5 sm:py-2 flex items-center justify-between gap-2 sm:gap-4 shadow-[0_6px_20px_rgba(0,0,0,0.45)]"
          style={{ backgroundColor: 'rgba(14, 19, 27, 0.88)' }}
        >
          {/* Left: Speed + Gear + compact Boost bar */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
            <div className="flex items-baseline gap-1 leading-none">
              <span
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight tabular-nums"
                style={{ color: telemetry.isBoosting ? '#7ef3ff' : '#f4cf58' }}
                data-testid="hud-speed"
              >
                {Math.round(telemetry.speedKmh)}
              </span>
              <span className="font-display text-[10px] sm:text-xs font-bold text-white/85">
                KM/H
              </span>
              <span className="hidden xs:inline font-display text-[10px] font-semibold text-white/55 tabular-nums ml-0.5">
                G{telemetry.gearLabel}
              </span>
            </div>

            <div className="w-12 sm:w-20 flex flex-col gap-0.5">
              <div className="h-2 sm:h-2.5 w-full rounded-full bg-black/60 border border-white/20 overflow-hidden p-[1px]">
                <div
                  className="h-full rounded-full origin-left transition-transform duration-75"
                  style={{
                    width: '100%',
                    transform: `scaleX(${boostPct / 100})`,
                    background: telemetry.isBoosting
                      ? 'linear-gradient(90deg, #00e5ff 0%, #c8fbff 100%)'
                      : 'linear-gradient(90deg, #0ea5b8 0%, #39f0ff 100%)',
                    boxShadow: telemetry.isBoosting ? '0 0 8px rgba(0,229,255,0.85)' : 'none',
                  }}
                  data-testid="hud-boost"
                />
              </div>
              <span className="text-[9px] font-display font-bold tracking-widest text-[#7ef3ff]/85 leading-none">
                NITRO
              </span>
            </div>
          </div>

          {/* Center: Distance Covered + Stage Progress + Rank vs AI */}
          <div className="flex-1 max-w-[260px] flex flex-col items-center min-w-0 px-1">
            <div className="w-full flex items-center justify-between gap-1 text-[10px] sm:text-xs font-semibold text-white/90 tabular-nums leading-none">
              <span className="flex items-center gap-1 whitespace-nowrap" data-testid="hud-distance">
                <Flag className="w-3 h-3 text-[#f5b82e] shrink-0" />
                {formatDistanceLabel(telemetry.distanceMeters)}
                <span className="hidden sm:inline text-white/50">
                  / {formatDistanceLabel(telemetry.targetDistanceM)}
                </span>
              </span>
              <span
                className="font-display font-bold px-1.5 py-0.5 rounded bg-white/10 text-[9px] sm:text-[10px] tracking-wider whitespace-nowrap"
                style={{ color: telemetry.rank === 1 ? '#f4cf58' : '#7ef3ff' }}
                data-testid="hud-rank"
              >
                S{telemetry.stageNumber} · P{telemetry.rank}/{telemetry.totalRacers}
              </span>
            </div>
            <div className="mt-1 w-full h-1.5 rounded-full bg-white/12 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-150"
                style={{
                  width: `${stageProgressPct}%`,
                  background: 'linear-gradient(90deg, #f5b82e 0%, #7ef3ff 100%)',
                }}
              />
            </div>
          </div>

          {/* Right: Achievement + Score + Settings + Pause (compact & fixed!) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div
              className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/35 border border-white/12 tabular-nums"
              data-testid="hud-achievement"
              title="Achievements unlocked"
            >
              <Trophy className="w-3.5 h-3.5 text-[#f5b82e] shrink-0" />
              <span className="font-display text-xs sm:text-sm font-bold text-white leading-none">
                {telemetry.achievementsUnlocked}/{telemetry.achievementsTotal}
              </span>
              <span className="hidden md:inline text-[11px] font-semibold text-white/60 border-l border-white/15 pl-1.5">
                {Math.round(telemetry.stuntScore)} PTS
              </span>
            </div>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={telemetry.muted ? 'Unmute audio' : 'Mute audio'}
              title={telemetry.muted ? 'Unmute [M]' : 'Mute [M]'}
              data-testid="hud-mute-btn"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center bg-white/8 hover:bg-white/18 border transition-colors cursor-pointer"
              style={{
                color: telemetry.muted ? '#fb7185' : '#7ef3ff',
                borderColor: telemetry.muted ? 'rgba(251, 113, 133, 0.45)' : 'rgba(255, 255, 255, 0.2)',
              }}
            >
              {telemetry.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onCustomizeControls();
              }}
              aria-label="Drag controls layout"
              title="Arrange Controls"
              data-testid="hud-drag-controls-btn"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-[#f4cf58] hover:text-white bg-white/8 hover:bg-white/18 border border-[#f5b82e]/35 transition-colors cursor-pointer"
            >
              <Move className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSettings();
              }}
              aria-label="Open settings"
              title="Settings"
              data-testid="hud-settings-btn"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-white/90 hover:text-white bg-white/8 hover:bg-white/18 border border-white/20 transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pause game"
              title="Pause [Esc]"
              data-testid="hud-pause-btn"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-white/90 hover:text-white bg-white/8 hover:bg-white/18 border border-white/20 transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Transient notification pills directly below top bar (never blocks the car!) */}
        <div className="flex flex-wrap items-center justify-center gap-2 pointer-events-none">
          {telemetry.latestAchievementTitle && (
            <div
              role="status"
              className="px-3 py-1 rounded-full border border-[#f5b82e]/70 bg-[#141a24]/92 flex items-center gap-1.5 shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
            >
              <Award className="w-3.5 h-3.5 text-[#f5b82e]" />
              <span className="font-display text-xs font-bold tracking-wider text-[#f4cf58]">
                ACHIEVEMENT: {telemetry.latestAchievementTitle.toUpperCase()}
              </span>
            </div>
          )}

          {activeStunt && (
            <div className="px-3 py-1 rounded-full border border-[#4bf0ff]/60 bg-[#141a24]/90 text-center shadow-[0_6px_16px_rgba(0,0,0,0.4)]">
              <span className="font-display text-xs font-bold tracking-wider text-[#f5b82e] mr-2">
                {activeStunt.label}
                {activeStunt.combo > 1 ? ` ×${activeStunt.combo}` : ''}
              </span>
              <span className="text-[11px] font-semibold text-white tabular-nums">
                {activeStunt.distanceMeters}m · +{activeStunt.points} PTS
              </span>
            </div>
          )}

          {shareFeedback && (
            <div
              role="status"
              className="px-3 py-1 rounded-full text-[11px] font-semibold text-white border border-[#4bf0ff]/45 bg-[#141a24]/92"
            >
              {shareFeedback === 'copied'
                ? 'Link & score copied!'
                : shareFeedback === 'shared'
                  ? 'Shared!'
                  : 'Could not share'}
            </div>
          )}
        </div>
      </header>

      {/* Lightweight 2D Canvas Minimap (bottom-left quadrant, cleanly above touch steering!) */}
      <MinimapCanvas
        playerX={telemetry.playerX}
        playerZ={telemetry.playerZ}
        playerYaw={telemetry.playerYaw}
        rivals={telemetry.rivals}
        className="fixed left-2.5 sm:left-4 bottom-[104px] sm:bottom-[120px] lg:bottom-[116px] z-10"
      />

      {/* Bottom Perimeter Touch/Click Controls (supports PUBG-style custom positions & Buttons/Wheel/Slider!) */}
      {settings.controlLayout ? (
        <div className="pointer-events-none">
          {settings.steeringMode === 'buttons' ? (
            <>
              {/* Steer Left */}
              <button
                type="button"
                tabIndex={-1}
                aria-label="Steer left"
                data-testid="hud-btn-left"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  setLeftHeld(true);
                  onTouchInput({ steer: -1 });
                }}
                onPointerUp={() => {
                  setLeftHeld(false);
                  onTouchInput({ steer: rightHeld ? 1 : 0 });
                }}
                onPointerCancel={() => {
                  setLeftHeld(false);
                  onTouchInput({ steer: rightHeld ? 1 : 0 });
                }}
                className="pointer-events-auto w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full flex items-center justify-center border-2 transition-transform cursor-pointer select-none"
                style={{
                  position: 'fixed',
                  left: `${settings.controlLayout.left.x * 100}%`,
                  top: `${settings.controlLayout.left.y * 100}%`,
                  opacity: settings.controlLayout.left.opacity,
                  touchAction: 'none',
                  backgroundColor: leftHeld ? 'rgba(0, 229, 255, 0.28)' : 'rgba(28, 33, 40, 0.68)',
                  borderColor: leftHeld ? '#00e5ff' : 'rgba(255, 255, 255, 0.62)',
                  transform: `translate(-50%, -50%) scale(${settings.controlLayout.left.scale * (leftHeld ? 0.94 : 1)})`,
                }}
              >
                <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white">
                  <path d="M16 4L6 12l10 8V4z" />
                </svg>
              </button>

              {/* Steer Right */}
              <button
                type="button"
                tabIndex={-1}
                aria-label="Steer right"
                data-testid="hud-btn-right"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  setRightHeld(true);
                  onTouchInput({ steer: 1 });
                }}
                onPointerUp={() => {
                  setRightHeld(false);
                  onTouchInput({ steer: leftHeld ? -1 : 0 });
                }}
                onPointerCancel={() => {
                  setRightHeld(false);
                  onTouchInput({ steer: leftHeld ? -1 : 0 });
                }}
                className="pointer-events-auto w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full flex items-center justify-center border-2 transition-transform cursor-pointer select-none"
                style={{
                  position: 'fixed',
                  left: `${settings.controlLayout.right.x * 100}%`,
                  top: `${settings.controlLayout.right.y * 100}%`,
                  opacity: settings.controlLayout.right.opacity,
                  touchAction: 'none',
                  backgroundColor: rightHeld ? 'rgba(0, 229, 255, 0.28)' : 'rgba(28, 33, 40, 0.68)',
                  borderColor: rightHeld ? '#00e5ff' : 'rgba(255, 255, 255, 0.62)',
                  transform: `translate(-50%, -50%) scale(${settings.controlLayout.right.scale * (rightHeld ? 0.94 : 1)})`,
                }}
              >
                <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white">
                  <path d="M8 4l10 8-10 8V4z" />
                </svg>
              </button>
            </>
          ) : (
            <div
              className="pointer-events-auto"
              style={{
                position: 'fixed',
                left: `${settings.controlLayout.steer.x * 100}%`,
                top: `${settings.controlLayout.steer.y * 100}%`,
                opacity: settings.controlLayout.steer.opacity,
                transform: `translate(-50%, -50%) scale(${settings.controlLayout.steer.scale})`,
              }}
            >
              {settings.steeringMode === 'wheel' ? (
                <SteeringWheel onSteer={(v) => onTouchInput({ steer: v })} />
              ) : (
                <SteeringSlider onSteer={(v) => onTouchInput({ steer: v })} />
              )}
            </div>
          )}

          {/* Nitro */}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Nitro boost"
            data-testid="hud-btn-nitro"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              setNitroHeld(true);
              onTouchInput({ nitro: true });
            }}
            onPointerUp={() => {
              setNitroHeld(false);
              onTouchInput({ nitro: false });
            }}
            onPointerCancel={() => {
              setNitroHeld(false);
              onTouchInput({ nitro: false });
            }}
            className="pointer-events-auto font-display text-xs sm:text-sm font-bold tracking-wider w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full flex items-center justify-center text-white border-[2.5px] transition-transform cursor-pointer select-none"
            style={{
              position: 'fixed',
              left: `${settings.controlLayout.nitro.x * 100}%`,
              top: `${settings.controlLayout.nitro.y * 100}%`,
              opacity: settings.controlLayout.nitro.opacity,
              touchAction: 'none',
              backgroundColor:
                nitroHeld || telemetry.isBoosting
                  ? 'rgba(0, 229, 255, 0.34)'
                  : 'rgba(18, 42, 54, 0.72)',
              borderColor: '#4bf0ff',
              boxShadow:
                nitroHeld || telemetry.isBoosting
                  ? '0 0 22px rgba(0, 229, 255, 0.85), inset 0 0 12px rgba(0, 229, 255, 0.5)'
                  : '0 0 12px rgba(0, 229, 255, 0.45)',
              transform: `translate(-50%, -50%) scale(${settings.controlLayout.nitro.scale * (nitroHeld ? 0.94 : 1)})`,
            }}
          >
            NITRO
          </button>

          {/* Rev / Brake */}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Brake and reverse"
            data-testid="hud-btn-rev"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              setRevHeld(true);
              onTouchInput({ brake: 1 });
            }}
            onPointerUp={() => {
              setRevHeld(false);
              onTouchInput({ brake: 0 });
            }}
            onPointerCancel={() => {
              setRevHeld(false);
              onTouchInput({ brake: 0 });
            }}
            className="pointer-events-auto font-display text-xs sm:text-sm font-bold tracking-wider w-14 h-[78px] sm:w-[60px] sm:h-[92px] rounded-xl flex items-center justify-center text-white border-2 transition-transform cursor-pointer select-none"
            style={{
              position: 'fixed',
              left: `${settings.controlLayout.rev.x * 100}%`,
              top: `${settings.controlLayout.rev.y * 100}%`,
              opacity: settings.controlLayout.rev.opacity,
              touchAction: 'none',
              backgroundColor: revHeld ? 'rgba(245, 184, 46, 0.32)' : 'rgba(30, 34, 40, 0.72)',
              borderColor: revHeld ? '#f5b82e' : 'rgba(255, 255, 255, 0.58)',
              transform: `translate(-50%, -50%) scale(${settings.controlLayout.rev.scale * (revHeld ? 0.95 : 1)})`,
            }}
          >
            REV
          </button>

          {/* Gas (Front) */}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Accelerate gas pedal"
            data-testid="hud-btn-gas"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              setGasHeld(true);
              onTouchInput({ gas: 1 });
            }}
            onPointerUp={() => {
              setGasHeld(false);
              onTouchInput({ gas: 0 });
            }}
            onPointerCancel={() => {
              setGasHeld(false);
              onTouchInput({ gas: 0 });
            }}
            className="pointer-events-auto font-display text-sm sm:text-base font-bold tracking-wider w-14 h-[108px] sm:w-[64px] sm:h-[126px] rounded-xl flex items-center justify-center text-white border-2 transition-transform cursor-pointer select-none"
            style={{
              position: 'fixed',
              left: `${settings.controlLayout.gas.x * 100}%`,
              top: `${settings.controlLayout.gas.y * 100}%`,
              opacity: settings.controlLayout.gas.opacity,
              touchAction: 'none',
              backgroundColor: gasHeld ? 'rgba(0, 229, 255, 0.30)' : 'rgba(28, 38, 48, 0.74)',
              borderColor: gasHeld ? '#7ef3ff' : 'rgba(130, 232, 245, 0.72)',
              boxShadow: gasHeld
                ? '0 0 20px rgba(0, 229, 255, 0.6)'
                : '0 0 10px rgba(0, 229, 255, 0.25)',
              transform: `translate(-50%, -50%) scale(${settings.controlLayout.gas.scale * (gasHeld ? 0.96 : 1)})`,
            }}
          >
            GAS
          </button>
        </div>
      ) : (
        <div
          className={`p-3 sm:p-5 flex items-end justify-between gap-4 ${settings.swapSides ? 'flex-row-reverse' : ''}`}
        >
          {/* Steering Control Cluster (Buttons | Wheel | Slider) */}
          <div
            className="flex items-center gap-3 pointer-events-auto"
            style={{
              opacity: settings.pedalOpacity,
              transform: `scale(${settings.pedalSize})`,
              transformOrigin: settings.swapSides ? 'bottom right' : 'bottom left',
            }}
          >
            {settings.steeringMode === 'wheel' ? (
              <SteeringWheel onSteer={(v) => onTouchInput({ steer: v })} />
            ) : settings.steeringMode === 'slider' ? (
              <SteeringSlider onSteer={(v) => onTouchInput({ steer: v })} />
            ) : (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Steer left"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    setLeftHeld(true);
                    onTouchInput({ steer: -1 });
                  }}
                  onPointerUp={() => {
                    setLeftHeld(false);
                    onTouchInput({ steer: rightHeld ? 1 : 0 });
                  }}
                  onPointerCancel={() => {
                    setLeftHeld(false);
                    onTouchInput({ steer: rightHeld ? 1 : 0 });
                  }}
                  className="w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full flex items-center justify-center border-2 transition-transform cursor-pointer select-none"
                  style={{
                    touchAction: 'none',
                    backgroundColor: leftHeld ? 'rgba(0, 229, 255, 0.28)' : 'rgba(28, 33, 40, 0.68)',
                    borderColor: leftHeld ? '#00e5ff' : 'rgba(255, 255, 255, 0.62)',
                    transform: leftHeld ? 'scale(0.94)' : 'scale(1)',
                  }}
                >
                  <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white">
                    <path d="M16 4L6 12l10 8V4z" />
                  </svg>
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Steer right"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    setRightHeld(true);
                    onTouchInput({ steer: 1 });
                  }}
                  onPointerUp={() => {
                    setRightHeld(false);
                    onTouchInput({ steer: leftHeld ? -1 : 0 });
                  }}
                  onPointerCancel={() => {
                    setRightHeld(false);
                    onTouchInput({ steer: leftHeld ? -1 : 0 });
                  }}
                  className="w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full flex items-center justify-center border-2 transition-transform cursor-pointer select-none"
                  style={{
                    touchAction: 'none',
                    backgroundColor: rightHeld ? 'rgba(0, 229, 255, 0.28)' : 'rgba(28, 33, 40, 0.68)',
                    borderColor: rightHeld ? '#00e5ff' : 'rgba(255, 255, 255, 0.62)',
                    transform: rightHeld ? 'scale(0.94)' : 'scale(1)',
                  }}
                >
                  <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white">
                    <path d="M8 4l10 8-10 8V4z" />
                  </svg>
                </button>
              </>
            )}
          </div>

          {/* Pedals Cluster: Glowing NITRO button + REV pedal + GAS pedal */}
          <div
            className="flex items-end gap-3 sm:gap-4 pointer-events-auto"
            style={{
              opacity: settings.pedalOpacity,
              transform: `scale(${settings.pedalSize})`,
              transformOrigin: settings.swapSides ? 'bottom left' : 'bottom right',
            }}
          >
            <button
              type="button"
              tabIndex={-1}
              aria-label="Nitro boost"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                setNitroHeld(true);
                onTouchInput({ nitro: true });
              }}
              onPointerUp={() => {
                setNitroHeld(false);
                onTouchInput({ nitro: false });
              }}
              onPointerCancel={() => {
                setNitroHeld(false);
                onTouchInput({ nitro: false });
              }}
              className="font-display text-xs sm:text-sm font-bold tracking-wider w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-full flex items-center justify-center text-white border-[2.5px] transition-transform cursor-pointer select-none"
              style={{
                touchAction: 'none',
                backgroundColor:
                  nitroHeld || telemetry.isBoosting
                    ? 'rgba(0, 229, 255, 0.34)'
                    : 'rgba(18, 42, 54, 0.72)',
                borderColor: '#4bf0ff',
                boxShadow:
                  nitroHeld || telemetry.isBoosting
                    ? '0 0 22px rgba(0, 229, 255, 0.85), inset 0 0 12px rgba(0, 229, 255, 0.5)'
                    : '0 0 12px rgba(0, 229, 255, 0.45)',
                transform: nitroHeld ? 'scale(0.94)' : 'scale(1)',
              }}
            >
              NITRO
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Brake and reverse"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                setRevHeld(true);
                onTouchInput({ brake: 1 });
              }}
              onPointerUp={() => {
                setRevHeld(false);
                onTouchInput({ brake: 0 });
              }}
              onPointerCancel={() => {
                setRevHeld(false);
                onTouchInput({ brake: 0 });
              }}
              className="font-display text-xs sm:text-sm font-bold tracking-wider w-14 h-[78px] sm:w-[60px] sm:h-[92px] rounded-xl flex items-center justify-center text-white border-2 transition-transform cursor-pointer select-none"
              style={{
                touchAction: 'none',
                backgroundColor: revHeld ? 'rgba(245, 184, 46, 0.32)' : 'rgba(30, 34, 40, 0.72)',
                borderColor: revHeld ? '#f5b82e' : 'rgba(255, 255, 255, 0.58)',
                transform: revHeld ? 'scale(0.95)' : 'scale(1)',
              }}
            >
              REV
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Accelerate gas pedal"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture?.(e.pointerId);
                setGasHeld(true);
                onTouchInput({ gas: 1 });
              }}
              onPointerUp={() => {
                setGasHeld(false);
                onTouchInput({ gas: 0 });
              }}
              onPointerCancel={() => {
                setGasHeld(false);
                onTouchInput({ gas: 0 });
              }}
              className="font-display text-sm sm:text-base font-bold tracking-wider w-14 h-[108px] sm:w-[64px] sm:h-[126px] rounded-xl flex items-center justify-center text-white border-2 transition-transform cursor-pointer select-none"
              style={{
                touchAction: 'none',
                backgroundColor: gasHeld ? 'rgba(0, 229, 255, 0.30)' : 'rgba(28, 38, 48, 0.74)',
                borderColor: gasHeld ? '#7ef3ff' : 'rgba(130, 232, 245, 0.72)',
                boxShadow: gasHeld
                  ? '0 0 20px rgba(0, 229, 255, 0.6)'
                  : '0 0 10px rgba(0, 229, 255, 0.25)',
                transform: gasHeld ? 'scale(0.96)' : 'scale(1)',
              }}
            >
              GAS
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
