import React from 'react';
import { Check, Move, Settings, Share2 } from 'lucide-react';
import { HudTelemetry } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface PauseModalProps {
  telemetry: HudTelemetry;
  shareFeedback: 'shared' | 'copied' | 'error' | null;
  onResume: () => void;
  onReset: () => void;
  onOpenGarage: () => void;
  onOpenSettings: () => void;
  onCustomizeControls: () => void;
  onShare: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  telemetry,
  shareFeedback,
  onResume,
  onReset,
  onOpenGarage,
  onOpenSettings,
  onCustomizeControls,
  onShare,
  onTitle,
}) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(12, 16, 22, 0.58)' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Game paused"
        className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-white/20 p-4 sm:p-5 shadow-[0_14px_40px_rgba(0,0,0,0.6)]"
        style={{ backgroundColor: 'rgba(20, 26, 34, 0.96)' }}
      >
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-wider text-white text-center leading-none">
          PAUSED
        </h2>

        <div className="mt-3 sm:mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-black/30 py-2 px-2 border border-white/10">
            <div className="font-display text-lg sm:text-xl font-bold text-[#f5b82e] tabular-nums leading-tight">
              {Math.round(telemetry.bestJumpMeters)}m
            </div>
            <div className="text-[10px] font-semibold tracking-wider text-white/65">
              BEST JUMP
            </div>
          </div>
          <div className="rounded-lg bg-black/30 py-2 px-2 border border-white/10">
            <div className="font-display text-lg sm:text-xl font-bold text-[#00e5ff] tabular-nums leading-tight">
              {Math.round(telemetry.topSpeedKmh)}
            </div>
            <div className="text-[10px] font-semibold tracking-wider text-white/65">
              TOP KM/H
            </div>
          </div>
          <div className="rounded-lg bg-black/30 py-2 px-2 border border-white/10">
            <div className="font-display text-lg sm:text-xl font-bold text-white tabular-nums leading-tight">
              {Math.round(telemetry.stuntScore)}
            </div>
            <div className="text-[10px] font-semibold tracking-wider text-white/65">
              STUNT PTS
            </div>
          </div>
        </div>

        <div className="mt-3.5 sm:mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="font-display text-base font-bold tracking-wider py-2.5 rounded-lg bg-[#f5b82e] hover:bg-[#ffc648] text-[#15181e] transition-colors cursor-pointer"
          >
            RESUME
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onReset}
              className="font-display text-xs sm:text-sm font-semibold tracking-wider py-2 rounded-lg bg-white/10 hover:bg-white/18 text-white border border-white/15 transition-colors cursor-pointer"
            >
              RESET CAR
            </button>
            <button
              type="button"
              onClick={onOpenGarage}
              className="font-display text-xs sm:text-sm font-semibold tracking-wider py-2 rounded-lg bg-white/10 hover:bg-white/18 text-white border border-white/15 transition-colors cursor-pointer"
            >
              GARAGE
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="font-display text-xs sm:text-sm font-semibold tracking-wider py-2 rounded-lg bg-white/10 hover:bg-white/18 text-white border border-white/15 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              SETTINGS
            </button>
            <button
              type="button"
              onClick={onCustomizeControls}
              data-testid="pause-customize-controls-btn"
              className="font-display text-xs sm:text-sm font-semibold tracking-wider py-2 rounded-lg bg-white/10 hover:bg-white/18 text-white border border-white/15 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Move className="w-3.5 h-3.5 text-[#4bf0ff]" />
              CONTROLS
            </button>
          </div>

          <button
            type="button"
            onClick={onShare}
            className="font-display text-xs sm:text-sm font-semibold tracking-wider py-2 rounded-lg bg-[#00e5ff]/15 hover:bg-[#00e5ff]/25 text-[#7ef3ff] border border-[#00e5ff]/40 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {shareFeedback === 'copied' || shareFeedback === 'shared' ? (
              <>
                <Check className="w-4 h-4" />
                {shareFeedback === 'copied' ? 'COPIED LINK & SCORE' : 'SHARED'}
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                SHARE SCORE
              </>
            )}
          </button>
          <PWAInstallButton variant="modal" />
          <button
            type="button"
            onClick={onTitle}
            className="font-display text-xs sm:text-sm font-semibold tracking-wider py-1.5 rounded-lg text-white/75 hover:text-white transition-colors cursor-pointer"
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
};
