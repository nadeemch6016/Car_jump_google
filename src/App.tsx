import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CarConfig,
  CarModelId,
  ControlLayoutMap,
  GamePhase,
  GameSettings,
  HudTelemetry,
  InputState,
  MapId,
  PersonalBests,
  StageClearSummary,
  SteeringMode,
} from './game/types';
import { ACHIEVEMENTS, getCarModelDef, getNextStageRef } from './game/gameCatalog';
import {
  loadCarConfig,
  loadGameSettings,
  loadMutedPref,
  loadPersonalBests,
  saveCarConfig,
  saveGameSettings,
  saveMutedPref,
  savePersonalBests,
} from './game/storage';
import { StuntRacerEngine } from './game/StuntRacerEngine';
import { TitleScreen } from './components/TitleScreen';
import { HudOverlay } from './components/HudOverlay';
import { GarageOverlay } from './components/GarageOverlay';
import { PauseModal } from './components/PauseModal';
import { SettingsModal } from './components/SettingsModal';
import { ControlsEditorOverlay } from './components/ControlsEditorOverlay';
import { StageClearModal } from './components/StageClearModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { shareStuntRacer } from './game/share';

const INITIAL_TELEMETRY: HudTelemetry = {
  speedKmh: 0,
  boost: 100,
  headingDeg: 38,
  isBoosting: false,
  isReversing: false,
  grounded: true,
  gearLabel: 'N',
  stuntScore: 0,
  combo: 0,
  bestJumpMeters: 0,
  topSpeedKmh: 0,
  jumpsLanded: 0,
  airTime: 0,
  distanceMeters: 0,
  targetDistanceM: 350,
  stageNumber: 1,
  stageTitle: 'Warm-Up Run',
  mapId: 'sunset',
  rank: 1,
  totalRacers: 2,
  achievementsUnlocked: 0,
  achievementsTotal: ACHIEVEMENTS.length,
  latestAchievementTitle: null,
  muted: false,
  cameraMode: 'chase',
  lastStuntEvent: null,
  playerX: 4.9,
  playerZ: 2.0,
  playerYaw: 0,
  rivals: [],
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StuntRacerEngine | null>(null);

  const [carConfig, setCarConfig] = useState<CarConfig>(() => loadCarConfig());
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [controlsEditorOpen, setControlsEditorOpen] = useState(false);
  const [reopenSettingsAfterEditor, setReopenSettingsAfterEditor] = useState(false);
  const [selectedMapId, setSelectedMapId] = useState<MapId>('sunset');
  const [selectedStage, setSelectedStage] = useState<1 | 2 | 3>(1);
  const [stageClear, setStageClear] = useState<StageClearSummary | null>(null);
  const [bests, setBests] = useState<PersonalBests>(() => loadPersonalBests());
  const [phase, setPhase] = useState<GamePhase>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('autostart') === '1' ? 'playing' : 'title';
    } catch {
      return 'title';
    }
  });
  const [telemetry, setTelemetry] = useState<HudTelemetry>(() => ({
    ...INITIAL_TELEMETRY,
    muted: loadMutedPref(),
    bestJumpMeters: loadPersonalBests().bestJumpMeters,
    topSpeedKmh: loadPersonalBests().topSpeedKmh,
    stuntScore: loadPersonalBests().totalStuntScore,
    jumpsLanded: loadPersonalBests().jumpsLanded,
  }));
  const [shareFeedback, setShareFeedback] = useState<'shared' | 'copied' | 'error' | null>(null);
  const shareTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const initialMuted = loadMutedPref();
    const initialCfg = loadCarConfig();
    const initialBests = loadPersonalBests();
    const initialSettings = loadGameSettings();
    const startPhase: GamePhase = (() => {
      try {
        return new URLSearchParams(window.location.search).get('autostart') === '1'
          ? 'playing'
          : 'title';
      } catch {
        return 'title';
      }
    })();

    const engine = new StuntRacerEngine(
      container,
      initialCfg,
      initialBests,
      initialMuted,
      startPhase,
      {
        onTelemetry: (data) => {
          setTelemetry(data);
        },
        onBestsUpdated: (nextBests) => {
          savePersonalBests(nextBests);
          setBests(nextBests);
        },
        onPhaseChange: (nextPhase) => {
          setPhase(nextPhase);
        },
        onStageClear: (summary) => {
          setStageClear(summary);
          engine.setPhase('paused');
        },
      },
      initialSettings,
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => {
    engineRef.current?.startGame();
  }, []);

  const handleOpenGarage = useCallback(() => {
    engineRef.current?.setPhase('garage');
  }, []);

  const handleDriveFromGarage = useCallback(() => {
    engineRef.current?.setPhase('playing');
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.setPhase('paused');
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.setPhase('playing');
  }, []);

  const handleTitle = useCallback(() => {
    setStageClear(null);
    engineRef.current?.setPhase('title');
  }, []);

  const handleSelectModel = useCallback((modelId: CarModelId) => {
    const def = getCarModelDef(modelId);
    setCarConfig((prev) => {
      const next: CarConfig = {
        ...prev,
        modelId,
        paintId: def.defaultPaintId,
        engineTune: def.engineTune,
        nitroTune: def.nitroTune,
        gripTune: def.gripTune,
      };
      saveCarConfig(next);
      engineRef.current?.updateCarConfig(next);
      return next;
    });
  }, []);

  const handleSelectMap = useCallback(
    (mapId: MapId) => {
      setSelectedMapId(mapId);
      setStageClear(null);
      engineRef.current?.setMapAndStage(mapId, selectedStage);
    },
    [selectedStage],
  );

  const handleSelectStage = useCallback(
    (stage: 1 | 2 | 3) => {
      setSelectedStage(stage);
      setStageClear(null);
      engineRef.current?.setMapAndStage(selectedMapId, stage);
    },
    [selectedMapId],
  );

  const handleNextStage = useCallback(() => {
    const next = getNextStageRef(selectedMapId, selectedStage);
    setSelectedMapId(next.mapId);
    setSelectedStage(next.stageNumber);
    setStageClear(null);
    engineRef.current?.setMapAndStage(next.mapId, next.stageNumber);
    engineRef.current?.restartStage();
  }, [selectedMapId, selectedStage]);

  const handleRetryStage = useCallback(() => {
    setStageClear(null);
    engineRef.current?.restartStage();
  }, []);

  const handleReset = useCallback(() => {
    engineRef.current?.resetCar();
  }, []);

  const handleToggleMute = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.toggleMute();
    setTelemetry((prev) => {
      const nextMuted = !prev.muted;
      saveMutedPref(nextMuted);
      return { ...prev, muted: nextMuted };
    });
  }, []);

  const handleCycleCamera = useCallback(() => {
    engineRef.current?.cycleCameraMode();
  }, []);

  const handleTouchInput = useCallback((partial: Partial<InputState>) => {
    engineRef.current?.setTouchInput(partial);
  }, []);

  const handleConfigChange = useCallback((nextCfg: CarConfig) => {
    setCarConfig(nextCfg);
    saveCarConfig(nextCfg);
    engineRef.current?.updateCarConfig(nextCfg);
  }, []);

  const handleSettingsChange = useCallback((nextSettings: GameSettings) => {
    setSettings(nextSettings);
    saveGameSettings(nextSettings);
    engineRef.current?.applySettings(nextSettings);
  }, []);

  const handleOpenSettings = useCallback(() => {
    setSettingsOpen(true);
  }, []);

  const handleCloseSettings = useCallback(() => {
    setSettingsOpen(false);
  }, []);

  const handleOpenControlsEditor = useCallback((returnToSettings: boolean) => {
    setReopenSettingsAfterEditor(returnToSettings);
    setSettingsOpen(false);
    setControlsEditorOpen(true);
  }, []);

  const handleSaveControlLayout = useCallback(
    (nextLayout: ControlLayoutMap | null, steeringMode: SteeringMode) => {
      setSettings((prev) => {
        const next: GameSettings = { ...prev, controlLayout: nextLayout, steeringMode };
        saveGameSettings(next);
        engineRef.current?.applySettings(next);
        return next;
      });
      setControlsEditorOpen(false);
      if (reopenSettingsAfterEditor) {
        setSettingsOpen(true);
        setReopenSettingsAfterEditor(false);
      }
    },
    [reopenSettingsAfterEditor],
  );

  const handleCancelControlsEditor = useCallback(() => {
    setControlsEditorOpen(false);
    if (reopenSettingsAfterEditor) {
      setSettingsOpen(true);
      setReopenSettingsAfterEditor(false);
    }
  }, [reopenSettingsAfterEditor]);

  const handleShare = useCallback(async () => {
    const outcome = await shareStuntRacer({
      bestJumpMeters: Math.max(bests.bestJumpMeters, telemetry.bestJumpMeters),
      topSpeedKmh: Math.max(bests.topSpeedKmh, telemetry.topSpeedKmh),
      stuntScore: Math.max(bests.totalStuntScore, telemetry.stuntScore),
    });
    if (outcome === 'cancelled') return;
    setShareFeedback(outcome);
    if (shareTimerRef.current !== null) {
      window.clearTimeout(shareTimerRef.current);
    }
    shareTimerRef.current = window.setTimeout(() => {
      setShareFeedback(null);
      shareTimerRef.current = null;
    }, 2200);
  }, [bests, telemetry.bestJumpMeters, telemetry.stuntScore, telemetry.topSpeedKmh]);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#181c22]">
      {/* Isolated WebGL canvas host — never unmounted on HUD state updates */}
      <div
        ref={mountRef}
        data-testid="game-canvas-host"
        className="absolute inset-0 w-full h-full"
      />

      {phase === 'title' && !controlsEditorOpen && (
        <TitleScreen
          bests={bests}
          selectedModelId={carConfig.modelId}
          selectedMapId={selectedMapId}
          selectedStage={selectedStage}
          shareFeedback={shareFeedback}
          onSelectModel={handleSelectModel}
          onSelectMap={handleSelectMap}
          onSelectStage={handleSelectStage}
          onStart={handleStart}
          onOpenGarage={handleOpenGarage}
          onOpenSettings={handleOpenSettings}
          onShare={handleShare}
        />
      )}

      {phase === 'playing' && !controlsEditorOpen && (
        <HudOverlay
          telemetry={telemetry}
          settings={settings}
          shareFeedback={shareFeedback}
          onOpenGarage={handleOpenGarage}
          onOpenSettings={handleOpenSettings}
          onCustomizeControls={() => handleOpenControlsEditor(false)}
          onPause={handlePause}
          onReset={handleReset}
          onToggleMute={handleToggleMute}
          onCycleCamera={handleCycleCamera}
          onShare={handleShare}
          onTouchInput={handleTouchInput}
        />
      )}

      {phase === 'garage' && (
        <GarageOverlay
          config={carConfig}
          bests={bests}
          onChangeConfig={handleConfigChange}
          onDrive={handleDriveFromGarage}
        />
      )}

      {phase === 'paused' && !controlsEditorOpen && !stageClear && (
        <PauseModal
          telemetry={telemetry}
          shareFeedback={shareFeedback}
          onResume={handleResume}
          onReset={handleReset}
          onOpenGarage={handleOpenGarage}
          onOpenSettings={handleOpenSettings}
          onCustomizeControls={() => handleOpenControlsEditor(false)}
          onShare={handleShare}
          onTitle={handleTitle}
        />
      )}

      {stageClear && (
        <StageClearModal
          summary={stageClear}
          onNextStage={handleNextStage}
          onRetry={handleRetryStage}
          onLobby={handleTitle}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onChange={handleSettingsChange}
          onCustomizeControls={() => handleOpenControlsEditor(true)}
          onClose={handleCloseSettings}
        />
      )}

      {controlsEditorOpen && (
        <ControlsEditorOverlay
          settings={settings}
          onSave={handleSaveControlLayout}
          onCancel={handleCancelControlsEditor}
        />
      )}

      <OfflineIndicator />
    </main>
  );
}
