import React from 'react';
import { Bot, Check, Play, Settings, Share2, Trophy } from 'lucide-react';
import { CarModelId, MapId, PersonalBests } from '../game/types';
import {
  ACHIEVEMENTS,
  CAR_MODELS,
  MAP_THEMES,
  getStageDef,
} from '../game/gameCatalog';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  bests: PersonalBests;
  selectedModelId: CarModelId;
  selectedMapId: MapId;
  selectedStage: 1 | 2 | 3;
  shareFeedback: 'shared' | 'copied' | 'error' | null;
  onSelectModel: (modelId: CarModelId) => void;
  onSelectMap: (mapId: MapId) => void;
  onSelectStage: (stage: 1 | 2 | 3) => void;
  onStart: () => void;
  onOpenGarage: () => void;
  onOpenSettings: () => void;
  onShare: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  bests,
  selectedModelId,
  selectedMapId,
  selectedStage,
  shareFeedback,
  onSelectModel,
  onSelectMap,
  onSelectStage,
  onStart,
  onOpenGarage,
  onOpenSettings,
  onShare,
}) => {
  const stageDef = getStageDef(selectedMapId, selectedStage);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-6 pointer-events-none">
      {/* Top Bar: Emblem lockup left + compact utility buttons right */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 pointer-events-auto">
        <div className="flex items-center gap-3">
          <svg
            viewBox="0 0 560 112"
            className="w-[155px] sm:w-[205px] lg:w-[280px] h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.48)]"
            role="img"
            aria-label="StuntRacer"
          >
            <defs>
              <linearGradient id="srMetal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fff4dc" />
                <stop offset="55%" stopColor="#f5be4f" />
                <stop offset="100%" stopColor="#d97724" />
              </linearGradient>
              <linearGradient id="srAccent" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#00e5ff" />
                <stop offset="100%" stopColor="#0ea5e9" />
              </linearGradient>
            </defs>
            <path
              d="M8 82 L68 58 L68 82 Z"
              fill="#f5b82e"
              stroke="#161b22"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M24 58 L88 22 L106 22 L42 58 Z"
              fill="url(#srAccent)"
              opacity="0.92"
            />
            <rect x="78" y="84" width="448" height="5" rx="2.5" fill="url(#srAccent)" />
            <text
              x="80"
              y="74"
              fontFamily="'Chakra Petch', system-ui, sans-serif"
              fontWeight="700"
              fontStyle="italic"
              fontSize="58"
              letterSpacing="1.5"
              fill="url(#srMetal)"
              stroke="#12161d"
              strokeWidth="5"
              style={{ paintOrder: 'stroke fill' }}
            >
              STUNTRACER
            </text>
          </svg>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#141a24]/88 border border-white/15 text-xs font-semibold text-white tabular-nums">
            <Trophy className="w-3.5 h-3.5 text-[#f5b82e]" />
            <span>
              {bests.unlockedAchievements.length}/{ACHIEVEMENTS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenGarage();
            }}
            className="font-display text-xs sm:text-sm font-semibold tracking-wider px-3 py-2 rounded-lg bg-[#1c222b]/88 hover:bg-[#252d39] text-white border border-white/25 transition-colors cursor-pointer whitespace-nowrap"
          >
            GARAGE
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onShare();
            }}
            aria-label="Share game"
            className="font-display text-xs sm:text-sm font-semibold tracking-wider px-2.5 sm:px-3 py-2 rounded-lg bg-[#1c222b]/88 hover:bg-[#252d39] text-white border border-white/25 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {shareFeedback === 'copied' || shareFeedback === 'shared' ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#4bf0ff]" />
                <span className="hidden sm:inline">COPIED</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">SHARE</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            aria-label="Open settings"
            data-testid="title-settings-btn"
            className="font-display text-xs sm:text-sm font-semibold tracking-wider px-2.5 sm:px-3 py-2 rounded-lg bg-[#1c222b]/88 hover:bg-[#252d39] text-white border border-white/25 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">SETTINGS</span>
          </button>
          <PWAInstallButton variant="title" />
        </div>
      </div>

      {/* Bottom Choose Car · Choose Map · Stage · GO Dock (leaves center 3D car & sunset wide open!) */}
      <div
        className="pointer-events-auto w-full max-w-5xl mx-auto rounded-2xl border border-white/20 p-2 sm:p-3 shadow-[0_12px_36px_rgba(0,0,0,0.62)]"
        style={{ backgroundColor: 'rgba(15, 20, 29, 0.90)' }}
      >
        <div className="flex flex-col md:flex-row md:items-center gap-2 sm:gap-3">
          {/* 4 Selectable Car Models */}
          <div className="flex-1 min-w-0">
            <div className="text-[10px] font-display font-bold tracking-[0.16em] text-[#f5b82e] mb-1">
              1 · CHOOSE CAR
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {CAR_MODELS.map((car) => {
                const active = selectedModelId === car.id;
                return (
                  <button
                    key={car.id}
                    type="button"
                    data-testid={`select-car-${car.id}`}
                    onClick={() => onSelectModel(car.id)}
                    className="rounded-lg px-2 py-1.5 text-left border transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? 'rgba(245, 184, 46, 0.20)' : 'rgba(255,255,255,0.05)',
                      borderColor: active ? '#f5b82e' : 'rgba(255,255,255,0.14)',
                    }}
                  >
                    <div className="font-display text-[11px] sm:text-xs font-bold text-white leading-tight truncate">
                      {car.name}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[9px] text-white/65 tabular-nums">
                      <span>SPD {car.speedStat}</span>
                      <span>·</span>
                      <span>N2O {car.nitroStat}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 Maps + Stage selector */}
          <div className="md:w-[290px] lg:w-[330px] shrink-0">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-display font-bold tracking-[0.16em] text-[#7ef3ff]">
                2 · MAP &amp; STAGE
              </span>
              <span className="text-[10px] text-white/75 flex items-center gap-1">
                <Bot className="w-3 h-3 text-[#7ef3ff]" />
                {stageDef.aiCount} AI · {stageDef.targetDistanceM}m
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="grid grid-cols-3 gap-1.5 flex-1">
                {MAP_THEMES.map((map) => {
                  const active = selectedMapId === map.id;
                  return (
                    <button
                      key={map.id}
                      type="button"
                      data-testid={`select-map-${map.id}`}
                      onClick={() => onSelectMap(map.id)}
                      className="rounded-lg px-2 py-1.5 border text-left transition-all cursor-pointer overflow-hidden"
                      style={{
                        backgroundImage: map.swatchGradient,
                        borderColor: active ? '#ffffff' : 'rgba(255,255,255,0.22)',
                        boxShadow: active ? '0 0 12px rgba(75,240,255,0.55)' : 'none',
                      }}
                    >
                      <div className="font-display text-[10px] sm:text-[11px] font-bold text-white drop-shadow leading-tight truncate">
                        {map.name.split(' ')[0]}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {([1, 2, 3] as const).map((s) => {
                  const active = selectedStage === s;
                  const stageId = `${selectedMapId}-${s}`;
                  const cleared = bests.clearedStages.includes(stageId);
                  return (
                    <button
                      key={s}
                      type="button"
                      data-testid={`select-stage-${s}`}
                      onClick={() => onSelectStage(s)}
                      className="w-8 h-8 rounded-lg font-display text-xs font-bold border transition-colors cursor-pointer relative"
                      style={{
                        backgroundColor: active
                          ? '#00e5ff'
                          : cleared
                            ? 'rgba(245,184,46,0.22)'
                            : 'rgba(255,255,255,0.08)',
                        borderColor: active
                          ? '#7ef3ff'
                          : cleared
                            ? '#f5b82e'
                            : 'rgba(255,255,255,0.2)',
                        color: active ? '#0b121b' : '#ffffff',
                      }}
                    >
                      S{s}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Primary GO CTA */}
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="font-display text-lg sm:text-xl font-bold tracking-wider px-6 sm:px-8 py-2.5 sm:py-3.5 rounded-xl bg-[#f5b82e] hover:bg-[#ffc648] active:scale-[0.98] text-[#15181e] shadow-[0_6px_22px_rgba(245,184,46,0.40)] border-2 border-[#161a22] flex items-center justify-center gap-2 transition-transform cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-5 h-5 fill-current" />
            GO
          </button>
        </div>

        {/* Subtle AI stage coach line (hidden on short landscape phones to keep 3D car unobstructed) */}
        <div className="hidden [@media(min-height:480px)]:flex items-center justify-between gap-3 mt-2 pt-1.5 border-t border-white/10 text-[11px] text-white/65">
          <span>
            <strong className="text-[#7ef3ff] font-semibold">AI Coach:</strong> {stageDef.aiTip}
          </span>
          <span className="tabular-nums whitespace-nowrap">
            Best Jump {Math.round(bests.bestJumpMeters)}m · Top {Math.round(bests.topSpeedKmh)} KM/H
          </span>
        </div>
      </div>
    </div>
  );
};
