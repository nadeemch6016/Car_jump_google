import React from 'react';
import { Award, ChevronRight, Flag, RotateCcw, Trophy } from 'lucide-react';
import { StageClearSummary } from '../game/types';
import { formatDistanceLabel, getMapThemeDef } from '../game/gameCatalog';

interface StageClearModalProps {
  summary: StageClearSummary;
  onNextStage: () => void;
  onRetry: () => void;
  onLobby: () => void;
}

export const StageClearModal: React.FC<StageClearModalProps> = ({
  summary,
  onNextStage,
  onRetry,
  onLobby,
}) => {
  const mapTheme = getMapThemeDef(summary.mapId);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(10, 14, 20, 0.72)' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Stage Complete"
        data-testid="stage-clear-modal"
        className="w-full max-w-md rounded-2xl border border-[#f5b82e]/50 p-5 sm:p-6 shadow-[0_18px_52px_rgba(0,0,0,0.68)] text-center"
        style={{ backgroundColor: 'rgba(18, 24, 34, 0.98)' }}
      >
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f5b82e]/18 border border-[#f5b82e]/50 text-[#f4cf58] font-display text-xs font-bold tracking-widest">
          <Flag className="w-3.5 h-3.5" />
          {mapTheme.name.toUpperCase()} · STAGE {summary.stageNumber}
        </div>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-wider text-white">
          {summary.wonRace ? 'VICTORY!' : 'STAGE CLEAR'}
        </h2>
        <p className="text-xs sm:text-sm text-white/65 mt-0.5">{summary.stageTitle}</p>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-black/30 border border-white/10 py-2.5 px-2">
            <div className="font-display text-xl font-bold text-[#f4cf58] tabular-nums">
              P{summary.rank}/{summary.totalRacers}
            </div>
            <div className="text-[10px] font-semibold tracking-wider text-white/60 mt-0.5">
              VS AI
            </div>
          </div>
          <div className="rounded-xl bg-black/30 border border-white/10 py-2.5 px-2">
            <div className="font-display text-xl font-bold text-[#7ef3ff] tabular-nums">
              {formatDistanceLabel(summary.distanceMeters)}
            </div>
            <div className="text-[10px] font-semibold tracking-wider text-white/60 mt-0.5">
              DISTANCE
            </div>
          </div>
          <div className="rounded-xl bg-black/30 border border-white/10 py-2.5 px-2">
            <div className="font-display text-xl font-bold text-white tabular-nums">
              {Math.round(summary.stuntScore)}
            </div>
            <div className="text-[10px] font-semibold tracking-wider text-white/60 mt-0.5">
              STUNT PTS
            </div>
          </div>
        </div>

        {summary.newlyUnlocked.length > 0 && (
          <div className="mt-3 rounded-xl bg-[#f5b82e]/12 border border-[#f5b82e]/35 px-3 py-2 flex items-center justify-center gap-2 text-xs font-semibold text-[#f4cf58]">
            <Award className="w-4 h-4 shrink-0" />
            <span>Unlocked: {summary.newlyUnlocked.join(', ')}</span>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onNextStage}
            data-testid="next-stage-btn"
            className="font-display text-base font-bold tracking-wider py-2.5 rounded-xl bg-[#f5b82e] hover:bg-[#ffc648] text-[#15181e] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            NEXT STAGE
            <ChevronRight className="w-4 h-4" />
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRetry}
              className="font-display text-xs sm:text-sm font-semibold tracking-wider py-2.5 rounded-xl bg-white/10 hover:bg-white/18 text-white border border-white/15 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              RETRY
            </button>
            <button
              type="button"
              onClick={onLobby}
              className="font-display text-xs sm:text-sm font-semibold tracking-wider py-2.5 rounded-xl bg-white/10 hover:bg-white/18 text-white border border-white/15 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-[#7ef3ff]" />
              MAPS / CARS
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
