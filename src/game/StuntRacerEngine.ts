import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  CameraMode,
  CarConfig,
  DEFAULT_GAME_SETTINGS,
  GamePhase,
  GameSettings,
  HudTelemetry,
  InputState,
  MapId,
  NITRO_COLORS,
  PersonalBests,
  PhysicsState,
  QUALITY_PRESET_CONFIGS,
  StageClearSummary,
} from './types';
import {
  ACHIEVEMENTS,
  computeAiTargetSpeed,
  getMapThemeDef,
  getStageDef,
  MapThemeDef,
  StageDef,
} from './gameCatalog';
import { buildAiRivalCar, AiRivalVisual } from './vehicleVariants';
import {
  computeCompassHeading,
  createInitialPhysicsState,
  groundHeightAt,
  resetCarToHighway,
  sampleSurface,
  STUNT_RAMPS,
  stepCarPhysics,
} from './physics';
import { createProceduralTextures, ProceduralTexturePack } from './textures';
import {
  buildMuscleCar,
  buildSunsetSkyDome,
  buildWorldEnvironment,
  MuscleCarRig,
} from './models';
import { StuntAudioEngine } from './audio';

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  r: number;
  g: number;
  b: number;
}

const PARTICLE_COUNT = 220;

export interface EngineCallbacks {
  onTelemetry: (data: HudTelemetry) => void;
  onBestsUpdated: (bests: PersonalBests) => void;
  onPhaseChange: (phase: GamePhase) => void;
  onStageClear?: (summary: StageClearSummary) => void;
}

interface AiRivalState {
  visual: AiRivalVisual;
  x: number;
  y: number;
  z: number;
  laneX: number;
  speedMps: number;
  skillOffset: number;
  distanceM: number;
  wheelSpin: number;
  boostTimer: number;
}

const AI_RIVAL_COLORS = ['#1d4ed8', '#eab308', '#10b981'];

/** Pre-allocated scratch math helpers (zero GC inside render loop) */
const _camDesired = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _carPos = new THREE.Vector3();
const _colorTmp = new THREE.Color();

export class StuntRacerEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private textures: ProceduralTexturePack;
  private car: MuscleCarRig;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private skyMesh: THREE.Mesh;
  private towerBeacon: THREE.Mesh;
  private setTreeCount: (count: number) => void;
  private applyMapThemeFn: (theme: MapThemeDef) => void;
  private disposeWorldFn: () => void;
  private audio: StuntAudioEngine;
  private settings: GameSettings;

  // Map / Stage / AI Rival / Achievement state
  private mapId: MapId = 'sunset';
  private stageNumber: 1 | 2 | 3 = 1;
  private activeStage: StageDef = getStageDef('sunset', 1);
  private aiGroup = new THREE.Group();
  private aiRivals: AiRivalState[] = [];
  private runDistanceM = 0;
  private stageCleared = false;
  private unlockedAchievements = new Set<string>();
  private clearedStages = new Set<string>();
  private lastBestDistanceSaved = 0;
  private latestAchievementTitle: string | null = null;
  private achievementToastTimer = 0;

  // Pooled particle buffer
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;
  private particlePosArr: Float32Array;
  private particleColArr: Float32Array;
  private particleGeo: THREE.BufferGeometry;
  private particleMat: THREE.PointsMaterial;
  private particlePoints: THREE.Points;

  // Simulation state
  private phase: GamePhase = 'title';
  private cameraMode: CameraMode = 'chase';
  private carConfig: CarConfig;
  private physics: PhysicsState;
  private keys = new Set<string>();
  private touchInput: InputState = { gas: 0, brake: 0, steer: 0, nitro: false };
  private cameraPos = new THREE.Vector3(8.5, 4.2, -26.5);
  private cameraLook = new THREE.Vector3(3.0, 2.2, -45.0);
  private trauma = 0;
  private elapsed = 0;
  private lastTime = 0;
  private telemetryTimer = 0;
  private frameId = 0;
  private disposed = false;
  private lastStuntIdSeen = -1;
  private lastBestJumpSaved = 0;
  private lastTopSpeedSaved = 0;
  private lastJumpsSaved = 0;
  private lastScoreSaved = 0;
  private nitroVisualAmount = 0;

  // Garage turntable orbit state
  private garageAngle = 0.65;
  private garagePitch = 0.24;
  private isDraggingGarage = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragAngleStart = 0;
  private dragPitchStart = 0;

  // Resize observer
  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    initialConfig: CarConfig,
    initialBests: PersonalBests,
    initialMuted: boolean,
    initialPhase: GamePhase,
    callbacks: EngineCallbacks,
    initialSettings: GameSettings = DEFAULT_GAME_SETTINGS,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.carConfig = { ...initialConfig };
    this.settings = { ...initialSettings };
    this.phase = initialPhase;
    this.audio = new StuntAudioEngine(initialMuted, this.settings.masterVolume);

    this.physics = createInitialPhysicsState({
      bestJumpMeters: initialBests.bestJumpMeters,
      topSpeedKmh: initialBests.topSpeedKmh,
      stuntScore: initialBests.totalStuntScore,
      jumpsLanded: initialBests.jumpsLanded,
    });
    this.lastBestJumpSaved = initialBests.bestJumpMeters;
    this.lastTopSpeedSaved = initialBests.topSpeedKmh;
    this.lastJumpsSaved = initialBests.jumpsLanded;
    this.lastScoreSaved = initialBests.totalStuntScore;
    this.lastBestDistanceSaved = initialBests.bestDistanceMeters ?? 0;
    this.unlockedAchievements = new Set(initialBests.unlockedAchievements ?? []);
    this.clearedStages = new Set(initialBests.clearedStages ?? []);

    // Detect software WebGL (SwiftShader / llvmpipe / WARP) from GPU string
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    const baseDpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(Math.max(0.5, baseDpr * this.settings.resolutionScale));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.settings.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Scene + warm amber-violet sunset haze matching sky horizon
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#b67855');
    this.scene.fog = new THREE.FogExp2('#a87259', 0.0020);

    // Environment reflection map on ALL devices for rich metallic car paint
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Camera
    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.25, 1100);

    // Sunset lighting rig: balanced warmth with anti-glare intensity for mobile GPUs
    const sunDir = new THREE.Vector3(0.14, 0.16, -0.97).normalize();
    this.skyMesh = buildSunsetSkyDome(sunDir);
    this.scene.add(this.skyMesh);

    const hemi = new THREE.HemisphereLight(0x637aa3, 0x4f4030, 0.72);
    hemi.position.set(0, 80, 0);
    this.scene.add(hemi);
    this.hemiLight = hemi;

    const sunLight = new THREE.DirectionalLight(0xff9e44, 1.38);
    sunLight.position.copy(sunDir).multiplyScalar(140);
    sunLight.castShadow = !this.isSoftwareGl;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 20;
    sunLight.shadow.camera.far = 260;
    sunLight.shadow.camera.left = -45;
    sunLight.shadow.camera.right = 45;
    sunLight.shadow.camera.top = 45;
    sunLight.shadow.camera.bottom = -45;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    this.scene.add(sunLight);
    this.scene.add(sunLight.target);
    this.sunLight = sunLight;

    // Subtle cool twilight rim fill from behind-left for clean paint definition
    const rimLight = new THREE.DirectionalLight(0x7094c2, 0.44);
    rimLight.position.set(-45, 22, 55);
    this.scene.add(rimLight);

    // Procedural textures & world
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    const presetCfg = QUALITY_PRESET_CONFIGS[this.settings.qualityPreset];
    const world = buildWorldEnvironment(this.textures, presetCfg.treeCount);
    this.scene.add(world.group);
    this.towerBeacon = world.towerBeacon;
    this.setTreeCount = world.setTreeCount;
    this.applyMapThemeFn = world.applyMapTheme;
    this.disposeWorldFn = world.dispose;

    // AI Rival Racers group
    this.scene.add(this.aiGroup);

    // Hero Car (supports 4 selectable models!)
    this.car = buildMuscleCar(this.carConfig, this.textures);
    this.scene.add(this.car.root);

    // Apply initial map theme & spawn stage rivals
    this.applyMapThemeVisuals(this.mapId);
    this.spawnAiRivalsForStage(this.activeStage);

    // Pooled particle system (nitro sparks, exhaust smoke, landing dust)
    this.particlePosArr = new Float32Array(PARTICLE_COUNT * 3);
    this.particleColArr = new Float32Array(PARTICLE_COUNT * 3);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        r: 1,
        g: 1,
        b: 1,
      });
      this.particlePosArr[i * 3 + 1] = -999;
    }
    this.particleGeo = new THREE.BufferGeometry();
    this.particleGeo.setAttribute('position', new THREE.BufferAttribute(this.particlePosArr, 3));
    this.particleGeo.setAttribute('color', new THREE.BufferAttribute(this.particleColArr, 3));
    this.particleMat = new THREE.PointsMaterial({
      size: 0.52,
      map: this.textures.particleSoft,
      vertexColors: true,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.particlePoints = new THREE.Points(this.particleGeo, this.particleMat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);

    // Post-processing Bloom on real GPUs ONLY + mandatory OutputPass for ACESFilmic tone mapping!
    if (!this.isSoftwareGl) {
      const composer = new EffectComposer(this.renderer);
      composer.addPass(new RenderPass(this.scene, this.camera));
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.16, // restrained selective glow (nitro & taillights ONLY — never blows out sky/car!)
        0.24,
        1.5,
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
      this.composer = composer;
      this.bloomPass = bloomPass;
    }

    // Apply initial pose & graphics distance/fog settings depending on starting phase
    this.applySettings(this.settings);
    this.syncBodyStateAttribute();
    if (this.phase === 'title') {
      this.poseHeroTitleShot();
    } else {
      this.snapChaseCamera();
    }

    // Pre-warm shaders once on real GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Push initial telemetry snapshot
    this.emitTelemetry();

    // Start main render loop
    this.lastTime = performance.now();
    this.loop();
  }

  private syncBodyStateAttribute(): void {
    document.body.dataset.state = this.phase;
  }

  /** Pose the muscle car cresting the bright yellow hero stunt ramp for the live Title Screen */
  private poseHeroTitleShot(): void {
    const heroRamp = STUNT_RAMPS[0];
    const carZ = heroRamp.z - heroRamp.length * 0.34;
    const surf = sampleSurface(heroRamp.x, carZ);
    this.physics.x = heroRamp.x;
    this.physics.y = surf.height;
    this.physics.z = carZ;
    this.physics.yaw = -0.04;
    this.physics.pitch = 0.25;
    this.physics.roll = 0;
    this.physics.speedKmh = 142;
    this.physics.boost = 74;
    this.physics.isBoosting = true;
    this.nitroVisualAmount = 1.0;

    this.cameraPos.set(heroRamp.x - 1.4, surf.height + 2.35, carZ + 6.4);
    this.cameraLook.set(heroRamp.x + 1.2, surf.height + 0.9, carZ - 26.0);
    this.camera.position.copy(this.cameraPos);
    this.camera.lookAt(this.cameraLook);
  }

  private snapChaseCamera(): void {
    const fwdX = -Math.sin(this.physics.yaw);
    const fwdZ = -Math.cos(this.physics.yaw);
    const aspect = this.camera.aspect || 1;
    const isPortrait = aspect < 1;
    const portraitBack = isPortrait ? (1 - aspect) * 7.8 : 0;
    const portraitHeight = isPortrait ? (1 - aspect) * 2.2 : 0;
    const back = 6.4 + portraitBack;
    const heightLift = 2.55 * this.settings.cameraHeight + portraitHeight;
    this.cameraPos.set(
      this.physics.x - fwdX * back,
      this.physics.y + heightLift,
      this.physics.z - fwdZ * back,
    );
    this.cameraLook.set(
      this.physics.x + fwdX * 14,
      this.physics.y + (isPortrait ? 0.85 : 1.15),
      this.physics.z + fwdZ * 14,
    );
    this.camera.position.copy(this.cameraPos);
    this.camera.lookAt(this.cameraLook);
  }

  public startGame(): void {
    this.audio.unlock();
    this.audio.playUiClick();
    this.keys.clear();
    this.clearTouchInput();

    if (this.phase === 'title') {
      // Launch right on the flat northbound lane facing the hero yellow stunt ramp
      this.physics = createInitialPhysicsState({
        bestJumpMeters: this.lastBestJumpSaved,
        topSpeedKmh: this.lastTopSpeedSaved,
        stuntScore: this.lastScoreSaved,
        jumpsLanded: this.lastJumpsSaved,
      });
      this.runDistanceM = 0;
      this.stageCleared = false;
      this.nitroVisualAmount = 0;
      this.spawnAiRivalsForStage(this.activeStage);
      this.snapChaseCamera();
    } else if (this.phase === 'garage') {
      this.snapChaseCamera();
    }

    this.phase = 'playing';
    this.syncBodyStateAttribute();
    this.callbacks.onPhaseChange('playing');
    this.emitTelemetry();
  }

  public setMapAndStage(mapId: MapId, stageNumber: 1 | 2 | 3): void {
    this.mapId = mapId;
    this.stageNumber = stageNumber;
    this.activeStage = getStageDef(mapId, stageNumber);
    this.applyMapThemeVisuals(mapId);
    this.runDistanceM = 0;
    this.stageCleared = false;
    this.spawnAiRivalsForStage(this.activeStage);
    this.emitTelemetry();
  }

  public restartStage(): void {
    this.audio.unlock();
    this.audio.playUiClick();
    this.keys.clear();
    this.clearTouchInput();
    this.physics = createInitialPhysicsState({
      bestJumpMeters: this.lastBestJumpSaved,
      topSpeedKmh: this.lastTopSpeedSaved,
      stuntScore: this.lastScoreSaved,
      jumpsLanded: this.lastJumpsSaved,
    });
    this.runDistanceM = 0;
    this.stageCleared = false;
    this.nitroVisualAmount = 0;
    this.spawnAiRivalsForStage(this.activeStage);
    this.snapChaseCamera();
    this.phase = 'playing';
    this.syncBodyStateAttribute();
    this.callbacks.onPhaseChange('playing');
    this.emitTelemetry();
  }

  private applyMapThemeVisuals(mapId: MapId): void {
    const theme = getMapThemeDef(mapId);
    this.scene.background = new THREE.Color(theme.fogHex);
    const dScale = Math.max(0.5, Math.min(1.8, this.settings.drawDistance));
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(theme.fogHex);
      this.scene.fog.density = theme.fogDensity / dScale;
    }
    this.sunLight.color.set(theme.sunColorHex);
    this.sunLight.intensity = theme.sunIntensity;
    this.hemiLight.color.set(theme.hemiSkyHex);
    this.hemiLight.groundColor.set(theme.hemiGroundHex);
    this.hemiLight.intensity = theme.hemiIntensity;
    const mat = this.skyMesh.material as THREE.ShaderMaterial;
    if (mat?.uniforms) {
      mat.uniforms.uZenithColor.value.set(theme.zenithHex);
      mat.uniforms.uMidColor.value.set(theme.midHex);
      mat.uniforms.uHorizonColor.value.set(theme.horizonHex);
      mat.uniforms.uSunGlowColor.value.set(theme.sunGlowHex);
    }
    this.applyMapThemeFn(theme);
  }

  private spawnAiRivalsForStage(stage: StageDef): void {
    while (this.aiGroup.children.length > 0) {
      this.aiGroup.remove(this.aiGroup.children[0]);
    }
    this.aiRivals = [];
    const laneChoices = [2.4, 7.2, 4.9];
    for (let i = 0; i < stage.aiCount; i++) {
      const color = AI_RIVAL_COLORS[i % AI_RIVAL_COLORS.length];
      const visual = buildAiRivalCar(color);
      const laneX = laneChoices[i % laneChoices.length];
      const startZ = -10 - i * 11;
      const startY = sampleSurface(laneX, startZ).height;
      visual.root.position.set(laneX, startY, startZ);
      this.aiGroup.add(visual.root);
      this.aiRivals.push({
        visual,
        x: laneX,
        y: startY,
        z: startZ,
        laneX,
        speedMps: stage.aiBaseSpeedMps * 0.55,
        skillOffset: (i - (stage.aiCount - 1) * 0.5) * 3.2,
        distanceM: Math.max(0, 10 + i * 11),
        wheelSpin: 0,
        boostTimer: 0,
      });
    }
  }

  private updateAiRivals(dt: number): void {
    for (let i = 0; i < this.aiRivals.length; i++) {
      const ai = this.aiRivals[i];
      const targetSpeed = computeAiTargetSpeed(
        this.activeStage.aiBaseSpeedMps,
        ai.distanceM,
        this.runDistanceM,
        ai.skillOffset,
      );
      ai.speedMps += (targetSpeed - ai.speedMps) * (1 - Math.exp(-2.6 * dt));
      ai.z -= ai.speedMps * dt;
      ai.distanceM += ai.speedMps * dt;

      // Wrap smoothly along highway loop so AI cars never fall off the map edge
      if (ai.z < -315) {
        ai.z = 55;
      }

      // Gentle lane weave toward target lane
      const desiredLane = ai.laneX + Math.sin(this.elapsed * 0.45 + i * 2.1) * 0.9;
      ai.x += (desiredLane - ai.x) * (1 - Math.exp(-3.0 * dt));

      const surf = sampleSurface(ai.x, ai.z);
      ai.y += (surf.height - ai.y) * (1 - Math.exp(-12 * dt));
      ai.wheelSpin -= (ai.speedMps / 0.36) * dt;

      ai.visual.root.position.set(ai.x, ai.y, ai.z);
      const pitch = Math.atan2(surf.normalZ, Math.max(0.1, surf.normalY));
      ai.visual.root.rotation.set(-pitch * 0.65, 0, 0);
      for (const w of ai.visual.wheels) {
        w.rotation.x = ai.wheelSpin;
      }
      const boosting = ai.speedMps > this.activeStage.aiBaseSpeedMps + 2.5;
      for (const f of ai.visual.flames) {
        f.visible = boosting;
        if (boosting) {
          const s = 0.85 + Math.sin(this.elapsed * 42 + i) * 0.2;
          f.scale.set(1, 1, s);
        }
      }
    }
  }

  private getPlayerRank(): number {
    let aheadCount = 0;
    for (const ai of this.aiRivals) {
      if (ai.distanceM > this.runDistanceM) aheadCount++;
    }
    return 1 + aheadCount;
  }

  private persistBestsSnapshot(): void {
    this.callbacks.onBestsUpdated({
      bestJumpMeters: this.lastBestJumpSaved,
      topSpeedKmh: this.lastTopSpeedSaved,
      totalStuntScore: this.lastScoreSaved,
      jumpsLanded: this.lastJumpsSaved,
      bestDistanceMeters: this.lastBestDistanceSaved,
      unlockedAchievements: Array.from(this.unlockedAchievements),
      clearedStages: Array.from(this.clearedStages),
    });
  }

  private tryUnlockAchievement(id: string): boolean {
    if (this.unlockedAchievements.has(id)) return false;
    this.unlockedAchievements.add(id);
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (def) {
      this.latestAchievementTitle = def.title;
      this.achievementToastTimer = 3.0;
    }
    this.audio.playStuntChime(2);
    this.persistBestsSnapshot();
    return true;
  }

  public setPhase(next: GamePhase): void {
    this.audio.unlock();
    this.audio.playUiClick();
    this.keys.clear();
    this.clearTouchInput();
    if (next === 'title') {
      this.poseHeroTitleShot();
    } else if (next === 'garage') {
      // Place car cleanly on flat sunlit asphalt lane and snap camera instantly to 3/4 showcase angle
      this.physics.x = 4.9;
      this.physics.y = 0;
      this.physics.z = 2.0;
      this.physics.vx = 0;
      this.physics.vy = 0;
      this.physics.vz = 0;
      this.physics.yaw = 0.22;
      this.physics.pitch = 0;
      this.physics.roll = 0;
      this.physics.speedKmh = 0;
      this.physics.isBoosting = false;
      this.garageAngle = 0.72;
      this.garagePitch = 0.24;
      const aspect = this.camera.aspect || 1;
      const dist = aspect < 1 ? 8.2 + (1 - aspect) * 4.5 : 7.3;
      this.cameraLook.set(this.physics.x, this.physics.y + 0.42, this.physics.z);
      this.cameraPos.set(
        this.cameraLook.x + Math.sin(this.garageAngle) * Math.cos(this.garagePitch) * dist,
        this.cameraLook.y + Math.sin(this.garagePitch) * dist + 0.65,
        this.cameraLook.z + Math.cos(this.garageAngle) * Math.cos(this.garagePitch) * dist,
      );
      this.camera.position.copy(this.cameraPos);
      this.camera.lookAt(this.cameraLook);
      this.camera.fov = aspect < 1 ? 52 : 46;
      this.camera.updateProjectionMatrix();
      this.syncCarMesh(0.016);
    } else if (next === 'playing' && this.phase !== 'paused') {
      this.snapChaseCamera();
    }
    this.phase = next;
    this.syncBodyStateAttribute();
    this.callbacks.onPhaseChange(next);
    this.emitTelemetry();
  }

  public resetCar(): void {
    this.audio.unlock();
    this.audio.playUiClick();
    resetCarToHighway(this.physics);
    this.snapChaseCamera();
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.syncBodyStateAttribute();
      this.callbacks.onPhaseChange('playing');
    }
    this.emitTelemetry();
  }

  public updateCarConfig(cfg: CarConfig): void {
    this.carConfig = { ...cfg };
    this.car.applyConfig(this.carConfig);
  }

  public applySettings(next: GameSettings): void {
    const prevPreset = this.settings.qualityPreset;
    this.settings = { ...next };

    // Pixel ratio / resolution scale
    const baseDpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(Math.max(0.5, baseDpr * next.resolutionScale));
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w, h);
    }

    // Dynamic sun shadows
    const wantShadows = !this.isSoftwareGl && next.shadows;
    if (this.renderer.shadowMap.enabled !== wantShadows || this.sunLight.castShadow !== wantShadows) {
      this.renderer.shadowMap.enabled = wantShadows;
      this.sunLight.castShadow = wantShadows;
      this.scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mat = (obj as THREE.Mesh).material;
          if (Array.isArray(mat)) mat.forEach((m) => { m.needsUpdate = true; });
          else if (mat) mat.needsUpdate = true;
        }
      });
    }

    // Draw distance & active map atmospheric fog density (audit fix: preserves map theme density!)
    const dScale = Math.max(0.5, Math.min(1.8, next.drawDistance));
    this.camera.far = Math.round(1100 * dScale);
    this.camera.updateProjectionMatrix();
    if (this.scene.fog instanceof THREE.FogExp2) {
      const theme = getMapThemeDef(this.mapId);
      this.scene.fog.density = theme.fogDensity / dScale;
    }

    // Rebuild pine forest vegetation density when preset changes
    const targetTrees = QUALITY_PRESET_CONFIGS[next.qualityPreset].treeCount;
    if (prevPreset !== next.qualityPreset) {
      this.setTreeCount(targetTrees);
    }

    // Audio master volume
    this.audio.setMasterVolume(next.masterVolume);
  }

  public setMuted(muted: boolean): void {
    this.audio.setMuted(muted);
    this.emitTelemetry();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.setMuted(!this.audio.isMuted());
  }

  public cycleCameraMode(): void {
    this.audio.unlock();
    this.audio.playUiClick();
    const order: CameraMode[] = ['chase', 'low', 'far'];
    const idx = order.indexOf(this.cameraMode);
    this.cameraMode = order[(idx + 1) % order.length];
    this.emitTelemetry();
  }

  public setTouchInput(partial: Partial<InputState>): void {
    this.audio.unlock();
    if (partial.gas !== undefined) this.touchInput.gas = partial.gas;
    if (partial.brake !== undefined) this.touchInput.brake = partial.brake;
    if (partial.steer !== undefined) this.touchInput.steer = partial.steer;
    if (partial.nitro !== undefined) this.touchInput.nitro = partial.nitro;
  }

  private clearTouchInput(): void {
    this.touchInput.gas = 0;
    this.touchInput.brake = 0;
    this.touchInput.steer = 0;
    this.touchInput.nitro = false;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    // Unlock Web Audio on first user keystroke
    this.audio.unlock();

    if (this.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        this.startGame();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.phase === 'playing') {
        this.setPhase('paused');
      } else if (this.phase === 'paused') {
        this.setPhase('playing');
      } else if (this.phase === 'garage') {
        this.setPhase('playing');
      }
      return;
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (code === 'KeyC' && this.phase === 'playing') {
      this.cycleCameraMode();
      return;
    }

    if (code === 'KeyR' && this.phase === 'playing') {
      this.resetCar();
      return;
    }

    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.clearTouchInput();
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.keys.clear();
      this.clearTouchInput();
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    if (this.phase === 'garage') {
      this.isDraggingGarage = true;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.dragAngleStart = this.garageAngle;
      this.dragPitchStart = this.garagePitch;
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.isDraggingGarage || this.phase !== 'garage') return;
    const dx = e.clientX - this.dragStartX;
    const dy = e.clientY - this.dragStartY;
    this.garageAngle = this.dragAngleStart - dx * 0.008;
    this.garagePitch = Math.max(0.08, Math.min(0.62, this.dragPitchStart + dy * 0.004));
  };

  private handlePointerUp = (): void => {
    this.isDraggingGarage = false;
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleResize(): void {
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w, h);
    }
  }

  private collectInput(): InputState {
    const gasKey = this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0;
    const brakeKey = this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0;
    const leftKey = this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0;
    const rightKey = this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0;
    const nitroKey =
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this.keys.has('Space') ||
      this.keys.has('KeyN');

    const steerKey = rightKey - leftKey;
    return {
      gas: Math.max(gasKey, this.touchInput.gas),
      brake: Math.max(brakeKey, this.touchInput.brake),
      steer: this.touchInput.steer !== 0 ? this.touchInput.steer : steerKey,
      nitro: nitroKey || this.touchInput.nitro,
    };
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    maxLife: number,
    r: number,
    g: number,
    b: number,
  ): void {
    const slot = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % PARTICLE_COUNT;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.life = 0;
    slot.maxLife = maxLife;
    slot.r = r;
    slot.g = g;
    slot.b = b;
  }

  private emitExhaustParticles(dt: number, isBoosting: boolean, isMoving: boolean): void {
    if (!isBoosting && !isMoving) return;

    const fwdX = -Math.sin(this.physics.yaw);
    const fwdZ = -Math.cos(this.physics.yaw);
    const rightX = Math.cos(this.physics.yaw);
    const rightZ = -Math.sin(this.physics.yaw);
    const nitroColor =
      NITRO_COLORS.find((n) => n.id === this.carConfig.nitroColorId) ?? NITRO_COLORS[0];
    _colorTmp.set(nitroColor.glowHex);

    if (isBoosting) {
      const count = dt > 0.03 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? -0.54 : 0.54;
        const px = this.physics.x - fwdX * 2.5 + rightX * side;
        const py = this.physics.y + 0.48;
        const pz = this.physics.z - fwdZ * 2.5 + rightZ * side;
        const speedBack = 14 + Math.random() * 8;
        this.spawnParticle(
          px,
          py,
          pz,
          -fwdX * speedBack + (Math.random() - 0.5) * 1.8,
          0.4 + Math.random() * 1.2,
          -fwdZ * speedBack + (Math.random() - 0.5) * 1.8,
          0.26 + Math.random() * 0.2,
          _colorTmp.r,
          _colorTmp.g,
          _colorTmp.b,
        );
      }
    }

    // Tire exhaust / ramp dust puffs
    if (this.physics.grounded && Math.abs(this.physics.forwardSpeed) > 10 && Math.random() < 0.6) {
      const side = Math.random() < 0.5 ? -0.95 : 0.95;
      const px = this.physics.x - fwdX * 1.45 + rightX * side;
      const py = this.physics.y + 0.18;
      const pz = this.physics.z - fwdZ * 1.45 + rightZ * side;
      const isDirt = this.physics.surfaceType === 'dirt' || this.physics.surfaceType === 'grass';
      this.spawnParticle(
        px,
        py,
        pz,
        (Math.random() - 0.5) * 1.4,
        0.8 + Math.random() * 1.2,
        (Math.random() - 0.5) * 1.4,
        0.55 + Math.random() * 0.35,
        isDirt ? 0.56 : 0.48,
        isDirt ? 0.46 : 0.44,
        isDirt ? 0.32 : 0.38,
      );
    }
  }

  private updateParticles(dt: number): void {
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = this.particles[i];
      if (!p.active) {
        this.particlePosArr[i * 3 + 1] = -999;
        continue;
      }
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this.particlePosArr[i * 3 + 1] = -999;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vx *= 0.94;
      p.vz *= 0.94;

      const fade = 1 - p.life / p.maxLife;
      this.particlePosArr[i * 3] = p.x;
      this.particlePosArr[i * 3 + 1] = p.y;
      this.particlePosArr[i * 3 + 2] = p.z;
      this.particleColArr[i * 3] = p.r * fade;
      this.particleColArr[i * 3 + 1] = p.g * fade;
      this.particleColArr[i * 3 + 2] = p.b * fade;
    }
    this.particleGeo.attributes.position.needsUpdate = true;
    this.particleGeo.attributes.color.needsUpdate = true;
  }

  private syncCarMesh(dt: number): void {
    this.car.root.position.set(this.physics.x, this.physics.y, this.physics.z);
    this.car.root.rotation.order = 'YXZ';
    this.car.root.rotation.set(this.physics.pitch, this.physics.yaw, this.physics.roll);

    // Steering pivots & wheel spin
    this.car.frontLeftPivot.rotation.y = this.physics.steerAngle;
    this.car.frontRightPivot.rotation.y = this.physics.steerAngle;
    for (let i = 0; i < this.car.wheelMeshes.length; i++) {
      this.car.wheelMeshes[i].rotation.x = this.physics.wheelSpin;
    }

    // Contact shadow softens & sticks underneath ground height while airborne
    const gY = groundHeightAt(this.physics.x, this.physics.z);
    const heightAbove = Math.max(0, this.physics.y - gY);
    const shadowMat = this.car.contactShadow.material as THREE.MeshBasicMaterial;
    shadowMat.opacity = Math.max(0.14, 0.56 - heightAbove * 0.06);
    this.car.contactShadow.position.y = this.physics.grounded ? 0.04 : -(heightAbove - 0.06);

    // Smooth nitro flame glow ramp
    const targetNitro = this.physics.isBoosting
      ? 1.0
      : this.phase === 'garage'
        ? 0.48
        : 0.0;
    this.nitroVisualAmount += (targetNitro - this.nitroVisualAmount) * (1 - Math.exp(-12 * dt));
    this.car.setNitroIntensity(this.nitroVisualAmount, this.elapsed);
    this.car.setBraking(this.physics.isBraking || this.physics.isReversing);

    // Follow sun shadow frustum smoothly around car for crisp shadows everywhere
    this.sunLight.target.position.set(this.physics.x, this.physics.y, this.physics.z);
    this.sunLight.position.set(
      this.physics.x + 20,
      this.physics.y + 23,
      this.physics.z - 136,
    );
  }

  private emitTelemetry(): void {
    const p = this.physics;
    const gear =
      p.isReversing
        ? 'R'
        : p.speedKmh < 5
          ? 'N'
          : p.speedKmh < 48
            ? '1'
            : p.speedKmh < 96
              ? '2'
              : p.speedKmh < 148
                ? '3'
                : p.speedKmh < 200
                  ? '4'
                  : '5';

    this.callbacks.onTelemetry({
      speedKmh: Math.round(p.speedKmh),
      boost: p.boost,
      headingDeg: computeCompassHeading(p.yaw),
      isBoosting: p.isBoosting,
      isReversing: p.isReversing,
      grounded: p.grounded,
      gearLabel: gear,
      stuntScore: p.stuntScore,
      combo: p.combo,
      bestJumpMeters: p.bestJumpMeters,
      topSpeedKmh: p.topSpeedKmh,
      jumpsLanded: p.jumpsLanded,
      airTime: p.airTime,
      distanceMeters: this.runDistanceM,
      targetDistanceM: this.activeStage.targetDistanceM,
      stageNumber: this.stageNumber,
      stageTitle: this.activeStage.title,
      mapId: this.mapId,
      rank: this.getPlayerRank(),
      totalRacers: 1 + this.aiRivals.length,
      achievementsUnlocked: this.unlockedAchievements.size,
      achievementsTotal: ACHIEVEMENTS.length,
      latestAchievementTitle: this.achievementToastTimer > 0 ? this.latestAchievementTitle : null,
      muted: this.audio.isMuted(),
      cameraMode: this.cameraMode,
      lastStuntEvent: p.lastStuntEvent,
      playerX: p.x,
      playerZ: p.z,
      playerYaw: p.yaw,
      rivals: this.aiRivals.map((ai, i) => ({
        x: ai.x,
        z: ai.z,
        color: AI_RIVAL_COLORS[i % AI_RIVAL_COLORS.length],
      })),
    });
  }

  private tick(rawDt: number): void {
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    // Blink red warning beacon on top of radio tower
    const beaconMat = this.towerBeacon.material as THREE.MeshStandardMaterial;
    beaconMat.emissiveIntensity = Math.sin(this.elapsed * 3.1) > 0.3 ? 3.5 : 0.4;

    if (this.phase === 'title') {
      // Gentle atmospheric breathing camera framing the full red muscle car cresting the yellow ramp
      const heroRamp = STUNT_RAMPS[0];
      const baseZ = heroRamp.z - heroRamp.length * 0.24;
      const swayX = Math.sin(this.elapsed * 0.32) * 0.85;
      const swayY = Math.cos(this.elapsed * 0.25) * 0.16;
      this.cameraPos.set(heroRamp.x - 2.6 + swayX, this.physics.y + 2.15 + swayY, baseZ + 8.6);
      this.cameraLook.set(heroRamp.x - 1.6, this.physics.y + 1.05, baseZ - 20.0);
      this.camera.position.copy(this.cameraPos);
      this.camera.lookAt(this.cameraLook);
      this.camera.fov += (54 - this.camera.fov) * (1 - Math.exp(-4 * dt));
      this.camera.updateProjectionMatrix();

      this.emitExhaustParticles(dt, true, false);
      this.updateParticles(dt);
      this.syncCarMesh(dt);
      this.audio.updateContinuous({
        active: false,
        speedKmh: 0,
        gas: 0,
        boosting: false,
        drifting: false,
        grounded: true,
      });
    } else if (this.phase === 'garage') {
      if (!this.isDraggingGarage) {
        this.garageAngle += dt * 0.24;
      }
      const aspect = this.camera.aspect || 1;
      const dist = aspect < 1 ? 8.2 + (1 - aspect) * 4.5 : 7.3;
      _carPos.set(this.physics.x, this.physics.y + 0.42, this.physics.z);
      _camDesired.set(
        _carPos.x + Math.sin(this.garageAngle) * Math.cos(this.garagePitch) * dist,
        _carPos.y + Math.sin(this.garagePitch) * dist + 0.65,
        _carPos.z + Math.cos(this.garageAngle) * Math.cos(this.garagePitch) * dist,
      );
      this.cameraPos.lerp(_camDesired, 1 - Math.exp(-8 * dt));
      this.cameraLook.lerp(_carPos, 1 - Math.exp(-10 * dt));
      this.camera.position.copy(this.cameraPos);
      this.camera.lookAt(this.cameraLook);
      const targetGarageFov = aspect < 1 ? 52 : 46;
      this.camera.fov += (targetGarageFov - this.camera.fov) * (1 - Math.exp(-5 * dt));
      this.camera.updateProjectionMatrix();

      this.emitExhaustParticles(dt, true, false);
      this.updateParticles(dt);
      this.syncCarMesh(dt);
      this.audio.updateContinuous({
        active: false,
        speedKmh: 0,
        gas: 0,
        boosting: false,
        drifting: false,
        grounded: true,
      });
    } else if (this.phase === 'playing') {
      const input = this.collectInput();
      const prevLanding = this.physics.lastLandingImpact;
      const prevBarrier = this.physics.lastBarrierHit;

      stepCarPhysics(
        this.physics,
        input,
        dt,
        this.carConfig,
        undefined,
        undefined,
        this.settings.steeringSensitivity,
      );

      // Trigger one-shot audio & camera trauma on heavy landing / barrier bump / stunt chime
      if (this.physics.lastLandingImpact > prevLanding + 0.15) {
        this.trauma = Math.min(1, this.trauma + this.physics.lastLandingImpact * 0.65);
        this.audio.playLandingImpact(this.physics.lastLandingImpact);
        // Burst landing dust
        for (let i = 0; i < 14; i++) {
          this.spawnParticle(
            this.physics.x + (Math.random() - 0.5) * 2.4,
            this.physics.y + 0.2,
            this.physics.z + (Math.random() - 0.5) * 3.2,
            (Math.random() - 0.5) * 7,
            1.2 + Math.random() * 2.8,
            (Math.random() - 0.5) * 7,
            0.55 + Math.random() * 0.35,
            0.7,
            0.58,
            0.42,
          );
        }
      }
      if (this.physics.lastBarrierHit > prevBarrier + 0.12) {
        this.trauma = Math.min(1, this.trauma + this.physics.lastBarrierHit * 0.5);
        this.audio.playBarrierBump(this.physics.lastBarrierHit);
      }
      if (
        this.physics.lastStuntEvent &&
        this.physics.lastStuntEvent.id !== this.lastStuntIdSeen
      ) {
        this.lastStuntIdSeen = this.physics.lastStuntEvent.id;
        this.audio.playStuntChime(this.physics.lastStuntEvent.combo);
      }

      // Track distance covered & live AI rival progression
      this.runDistanceM += Math.abs(this.physics.forwardSpeed) * dt;
      this.updateAiRivals(dt);

      if (this.achievementToastTimer > 0) {
        this.achievementToastTimer = Math.max(0, this.achievementToastTimer - dt);
        if (this.achievementToastTimer === 0) {
          this.latestAchievementTitle = null;
        }
      }

      // Achievement milestone checks
      if (this.runDistanceM >= 100) this.tryUnlockAchievement('first_run');
      if (this.physics.speedKmh >= 150) this.tryUnlockAchievement('speed_150');
      if (this.physics.bestJumpMeters >= 35) this.tryUnlockAchievement('air_35');
      if (this.physics.stuntScore >= 500) this.tryUnlockAchievement('nitro_pro');

      // Stage Clear check when distance target reached
      if (!this.stageCleared && this.runDistanceM >= this.activeStage.targetDistanceM) {
        this.stageCleared = true;
        const rank = this.getPlayerRank();
        const wonRace = rank === 1;
        const newlyUnlocked: string[] = [];
        this.clearedStages.add(this.activeStage.id);
        if (this.tryUnlockAchievement('stage_clear')) newlyUnlocked.push('Stage Clear');
        if (wonRace && this.tryUnlockAchievement('beat_ai')) newlyUnlocked.push('Rival Crusher');
        if (this.clearedStages.size >= 3 && this.tryUnlockAchievement('three_stages')) {
          newlyUnlocked.push('Tour Champ');
        }
        this.lastBestDistanceSaved = Math.max(this.lastBestDistanceSaved, this.runDistanceM);
        this.persistBestsSnapshot();
        this.callbacks.onStageClear?.({
          stageId: this.activeStage.id,
          stageTitle: this.activeStage.title,
          mapId: this.mapId,
          stageNumber: this.stageNumber,
          distanceMeters: this.runDistanceM,
          stuntScore: this.physics.stuntScore,
          rank,
          totalRacers: 1 + this.aiRivals.length,
          wonRace,
          newlyUnlocked,
        });
      }

      // Persist new personal bests when beaten
      if (
        this.physics.bestJumpMeters > this.lastBestJumpSaved ||
        this.physics.topSpeedKmh > this.lastTopSpeedSaved ||
        this.physics.jumpsLanded > this.lastJumpsSaved ||
        this.physics.stuntScore > this.lastScoreSaved ||
        this.runDistanceM > this.lastBestDistanceSaved + 10
      ) {
        this.lastBestJumpSaved = this.physics.bestJumpMeters;
        this.lastTopSpeedSaved = this.physics.topSpeedKmh;
        this.lastJumpsSaved = this.physics.jumpsLanded;
        this.lastScoreSaved = this.physics.stuntScore;
        this.lastBestDistanceSaved = Math.max(this.lastBestDistanceSaved, this.runDistanceM);
        this.persistBestsSnapshot();
      }

      // Dynamic Cinemachine-style chase camera with pullback during nitro & decaying shake
      const fwdX = -Math.sin(this.physics.yaw);
      const fwdZ = -Math.cos(this.physics.yaw);
      const rightX = Math.cos(this.physics.yaw);
      const rightZ = -Math.sin(this.physics.yaw);

      const aspect = this.camera.aspect || 1;
      const isPortrait = aspect < 1;
      const portraitBack = isPortrait ? (1 - aspect) * 7.8 : 0;
      const portraitHeight = isPortrait ? (1 - aspect) * 2.2 : 0;
      const modeDist = this.cameraMode === 'low' ? 5.2 : this.cameraMode === 'far' ? 8.2 : 6.1;
      const modeHeight = (this.cameraMode === 'low' ? 1.85 : this.cameraMode === 'far' ? 3.5 : 2.55) * this.settings.cameraHeight;
      const nitroPull = this.physics.isBoosting ? 1.25 : 0;
      const speedPull = Math.min(1.1, this.physics.speedKmh / 240);
      const totalBack = modeDist + nitroPull + speedPull + portraitBack;

      // Subtle lateral offset slightly behind left/right based on steer for dynamic weight
      const steerOffset = input.steer * 0.45;
      _camDesired.set(
        this.physics.x - fwdX * totalBack + rightX * steerOffset,
        this.physics.y + modeHeight + portraitHeight + (this.physics.grounded ? 0 : 0.45),
        this.physics.z - fwdZ * totalBack + rightZ * steerOffset,
      );
      _camLookTarget.set(
        this.physics.x + fwdX * 12,
        this.physics.y + (isPortrait ? 0.85 : 1.15) + this.physics.pitch * 3.0,
        this.physics.z + fwdZ * 12,
      );

      const camFollowDamp = 1 - Math.exp(-7.5 * dt);
      this.cameraPos.lerp(_camDesired, camFollowDamp);
      this.cameraLook.lerp(_camLookTarget, 1 - Math.exp(-11 * dt));

      // Keep camera above terrain
      const camGround = groundHeightAt(this.cameraPos.x, this.cameraPos.z) + 1.1;
      if (this.cameraPos.y < camGround) this.cameraPos.y = camGround;

      this.trauma = Math.max(0, this.trauma - dt * 1.85);
      const shake = this.settings.cameraShake
        ? this.trauma * this.trauma * 0.35 + (this.physics.isBoosting ? 0.025 : 0)
        : 0;
      this.camera.position.set(
        this.cameraPos.x + (Math.random() - 0.5) * shake,
        this.cameraPos.y + (Math.random() - 0.5) * shake,
        this.cameraPos.z + (Math.random() - 0.5) * shake,
      );
      this.camera.lookAt(this.cameraLook);

      // Dynamic FOV widening with speed + nitro boost + portrait aspect!
      const baseFov = isPortrait ? 68 : 58;
      const targetFov =
        baseFov + Math.min(12, this.physics.speedKmh * 0.055) + (this.physics.isBoosting ? 7 : 0);
      this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-5.5 * dt));
      this.camera.updateProjectionMatrix();

      this.emitExhaustParticles(
        dt,
        this.physics.isBoosting,
        Math.abs(this.physics.forwardSpeed) > 8,
      );
      this.updateParticles(dt);
      this.syncCarMesh(dt);

      const latSpeed = this.physics.vx * rightX + this.physics.vz * rightZ;
      this.audio.updateContinuous({
        active: true,
        speedKmh: this.physics.speedKmh,
        gas: input.gas,
        boosting: this.physics.isBoosting,
        drifting:
          this.physics.isDrifting ||
          (this.physics.isBraking && this.physics.speedKmh > 55 && Math.abs(this.physics.steerAngle) > 0.08),
        grounded: this.physics.grounded,
        steerAngleRad: this.physics.steerAngle,
        lateralSpeedMps: latSpeed,
      });

      this.telemetryTimer += dt;
      if (this.telemetryTimer >= 0.085) {
        this.telemetryTimer = 0;
        this.emitTelemetry();
      }
    } else {
      // Paused: keep world frozen and audio muted
      this.audio.updateContinuous({
        active: false,
        speedKmh: 0,
        gas: 0,
        boosting: false,
        drifting: false,
        grounded: true,
      });
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private loop = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.max(0, (now - this.lastTime) / 1000);
    this.lastTime = now;

    this.tick(rawDt);

    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.loop);
    } else {
      this.frameId = requestAnimationFrame(this.loop);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.audio.dispose();
    this.disposeWorldFn();
    this.textures.dispose();
    this.particleGeo.dispose();
    this.particleMat.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
