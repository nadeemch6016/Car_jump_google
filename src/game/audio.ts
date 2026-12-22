export interface AudioMixInput {
  active: boolean;
  speedKmh: number;
  gas: number;
  boosting: boolean;
  drifting: boolean;
  grounded: boolean;
  steerAngleRad?: number;
  lateralSpeedMps?: number;
}

export interface AudioMixOutput {
  gear: number;
  rpmNorm: number;
  engineFreq: number;
  engineFilterHz: number;
  engineGain: number;
  nitroGain: number;
  nitroFilterHz: number;
  tireGain: number;
  windGain: number;
  windFilterHz: number;
}

/** Pure audio synthesis parameter solver (easy to unit test without AudioContext) */
export function computeAudioMix(params: AudioMixInput): AudioMixOutput {
  if (!params.active) {
    return {
      gear: 1,
      rpmNorm: 0,
      engineFreq: 42,
      engineFilterHz: 170,
      engineGain: 0,
      nitroGain: 0,
      nitroFilterHz: 600,
      tireGain: 0,
      windGain: 0,
      windFilterHz: 320,
    };
  }

  const speed = Math.max(0, Math.min(params.speedKmh, 290));
  const gear = speed < 48 ? 1 : speed < 96 ? 2 : speed < 148 ? 3 : speed < 200 ? 4 : 5;
  const gearBases = [0, 0, 44, 92, 144, 195];
  const gearSpans = [1, 52, 56, 62, 62, 95];
  const rpmNorm = Math.max(0, Math.min(1, (speed - gearBases[gear]) / gearSpans[gear]));
  const throttleLift = Math.max(0, Math.min(1, params.gas)) * 0.25 + (params.boosting ? 0.28 : 0);

  const engineFreq = 42 + rpmNorm * 68 + throttleLift * 24;
  const engineFilterHz = 170 + rpmNorm * 400 + params.gas * 220 + (params.boosting ? 360 : 0);
  const engineGain = 0.14 + params.gas * 0.16 + (params.boosting ? 0.08 : 0);

  // Tire screech triggers only when grounded AND exceeding steering/lateral drift threshold
  const steerAbs = Math.abs(params.steerAngleRad ?? 0);
  const latAbs = Math.abs(params.lateralSpeedMps ?? 0);
  const lateralDrift = steerAbs > 0.14 && latAbs > 2.6 && speed > 36;
  const shouldScreech = params.grounded && (params.drifting || lateralDrift);
  const driftStrength = Math.max(
    params.drifting ? 0.65 : 0,
    Math.min(1, (latAbs - 2.2) / 6.0 + steerAbs * 0.8),
  );
  const tireGain = shouldScreech ? Math.min(0.18, driftStrength * Math.min(1, speed / 90) * 0.18) : 0;

  // High-speed aerodynamic wind rush smoothly fades in above ~55 km/h (amplified during nitro/air)
  const windNorm = Math.max(0, Math.min(1, (speed - 55) / 170));
  const windGain = windNorm * windNorm * 0.14 + (params.boosting ? 0.04 : 0) + (!params.grounded && speed > 45 ? 0.035 : 0);
  const windFilterHz = 320 + windNorm * 950 + (params.boosting ? 260 : 0);

  return {
    gear,
    rpmNorm,
    engineFreq,
    engineFilterHz,
    engineGain,
    nitroGain: params.boosting ? 0.24 : 0,
    nitroFilterHz: params.boosting ? 1120 + rpmNorm * 450 : 600,
    tireGain,
    windGain,
    windFilterHz,
  };
}

/** Procedural Web Audio engine synthesizer: V8 rumble, gear shift blip, nitro jet, tire screech, wind rush, barrier & landing impacts */
export class StuntAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineSub: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private nitroSrc: AudioBufferSourceNode | null = null;
  private nitroGain: GainNode | null = null;
  private nitroFilter: BiquadFilterNode | null = null;
  private tireSrc: AudioBufferSourceNode | null = null;
  private tireGain: GainNode | null = null;
  private windSrc: AudioBufferSourceNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private lastGear = 1;
  private muted = false;
  private masterVolume = 0.8;
  private started = false;

  constructor(initialMuted = false, initialVolumePct = 80) {
    this.muted = initialMuted;
    this.masterVolume = Math.max(0, Math.min(1, initialVolumePct / 100));
  }

  private targetGain(): number {
    return this.muted ? 0 : 0.52 * this.masterVolume;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isUnlocked(): boolean {
    return this.started && !!this.ctx && this.ctx.state === 'running';
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.targetGain(), this.ctx.currentTime, 0.04);
    }
  }

  public setMasterVolume(volumePct: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volumePct / 100));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.targetGain(), this.ctx.currentTime, 0.04);
    }
  }

  public unlock(): void {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.targetGain();
      master.connect(ctx.destination);
      this.masterGain = master;

      // Shared white noise buffer for nitro jet, tires, wind, and impacts
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;

      // V8 muscle car engine loop
      const engFilter = ctx.createBiquadFilter();
      engFilter.type = 'lowpass';
      engFilter.frequency.value = 180;
      engFilter.Q.value = 2.6;

      const engGain = ctx.createGain();
      engGain.gain.value = 0;
      engFilter.connect(engGain);
      engGain.connect(master);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.value = 46;
      const g1 = ctx.createGain();
      g1.gain.value = 0.28;
      osc1.connect(g1);
      g1.connect(engFilter);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sawtooth';
      osc2.frequency.value = 91;
      const g2 = ctx.createGain();
      g2.gain.value = 0.16;
      osc2.connect(g2);
      g2.connect(engFilter);

      const sub = ctx.createOscillator();
      sub.type = 'triangle';
      sub.frequency.value = 28;
      const gSub = ctx.createGain();
      gSub.gain.value = 0.34;
      sub.connect(gSub);
      gSub.connect(engFilter);

      osc1.start();
      osc2.start();
      sub.start();

      this.engineOsc1 = osc1;
      this.engineOsc2 = osc2;
      this.engineSub = sub;
      this.engineFilter = engFilter;
      this.engineGain = engGain;

      // Nitro jet loop
      const nitroSrc = ctx.createBufferSource();
      nitroSrc.buffer = buf;
      nitroSrc.loop = true;
      const nitroFilter = ctx.createBiquadFilter();
      nitroFilter.type = 'bandpass';
      nitroFilter.frequency.value = 920;
      nitroFilter.Q.value = 1.4;
      const nitroGain = ctx.createGain();
      nitroGain.gain.value = 0;
      nitroSrc.connect(nitroFilter);
      nitroFilter.connect(nitroGain);
      nitroGain.connect(master);
      nitroSrc.start();

      this.nitroSrc = nitroSrc;
      this.nitroFilter = nitroFilter;
      this.nitroGain = nitroGain;

      // Tire screech loop
      const tireSrc = ctx.createBufferSource();
      tireSrc.buffer = buf;
      tireSrc.loop = true;
      const tireFilter = ctx.createBiquadFilter();
      tireFilter.type = 'bandpass';
      tireFilter.frequency.value = 1650;
      tireFilter.Q.value = 5.5;
      const tireGain = ctx.createGain();
      tireGain.gain.value = 0;
      tireSrc.connect(tireFilter);
      tireFilter.connect(tireGain);
      tireGain.connect(master);
      tireSrc.start();

      this.tireSrc = tireSrc;
      this.tireGain = tireGain;

      // High-speed aerodynamic wind rush loop
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = buf;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 340;
      windFilter.Q.value = 0.7;
      const windGain = ctx.createGain();
      windGain.gain.value = 0;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      windSrc.start();

      this.windSrc = windSrc;
      this.windFilter = windFilter;
      this.windGain = windGain;

      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      this.started = true;
    } catch {
      // gracefully ignore audio initialization errors
    }
  }

  public updateContinuous(params: AudioMixInput): void {
    if (
      !this.started ||
      !this.ctx ||
      !this.engineOsc1 ||
      !this.engineOsc2 ||
      !this.engineSub ||
      !this.engineFilter ||
      !this.engineGain ||
      !this.nitroGain ||
      !this.nitroFilter ||
      !this.tireGain ||
      !this.windGain ||
      !this.windFilter
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    const mix = computeAudioMix(params);

    if (!params.active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.nitroGain.gain.setTargetAtTime(0, now, 0.06);
      this.tireGain.gain.setTargetAtTime(0, now, 0.06);
      this.windGain.gain.setTargetAtTime(0, now, 0.12);
      return;
    }

    // Subtle simulated gear-shift dip/blip on upshift
    if (mix.gear > this.lastGear && params.speedKmh > 35) {
      this.engineGain.gain.cancelScheduledValues(now);
      this.engineGain.gain.setValueAtTime(mix.engineGain * 0.45, now);
      this.engineGain.gain.setTargetAtTime(mix.engineGain, now + 0.035, 0.05);
    } else {
      this.engineGain.gain.setTargetAtTime(mix.engineGain, now, 0.06);
    }
    this.lastGear = mix.gear;

    this.engineOsc1.frequency.setTargetAtTime(mix.engineFreq, now, 0.05);
    this.engineOsc2.frequency.setTargetAtTime(mix.engineFreq * 1.98, now, 0.05);
    this.engineSub.frequency.setTargetAtTime(mix.engineFreq * 0.52, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(mix.engineFilterHz, now, 0.06);

    // Nitro jet roar
    this.nitroGain.gain.setTargetAtTime(mix.nitroGain, now, 0.05);
    this.nitroFilter.frequency.setTargetAtTime(mix.nitroFilterHz, now, 0.06);

    // Tire screech on drifts / high lateral slip
    this.tireGain.gain.setTargetAtTime(mix.tireGain, now, 0.05);

    // Aerodynamic wind rush fading in at high speeds
    this.windGain.gain.setTargetAtTime(mix.windGain, now, 0.12);
    this.windFilter.frequency.setTargetAtTime(mix.windFilterHz, now, 0.12);
  }

  public playLandingImpact(intensity: number): void {
    if (!this.isUnlocked() || !this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const vol = Math.max(0.08, Math.min(0.55, intensity * 0.52));

    // Deep suspension thud
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95 + intensity * 35, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);

    // Subtle crunch noise burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 420 + intensity * 480;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.35, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(filt);
    filt.connect(ng);
    ng.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.18);
  }

  public playStuntChime(combo: number): void {
    if (!this.isUnlocked() || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const semitone = Math.min(combo, 6) * 2;
    const f1 = 440 * Math.pow(2, semitone / 12);
    const f2 = f1 * 1.25;

    for (let i = 0; i < 2; i++) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(i === 0 ? f1 : f2, now + i * 0.08);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.35);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.38);
    }
  }

  public playBarrierBump(intensity: number): void {
    if (!this.isUnlocked() || !this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0.1, Math.min(1, intensity));
    const vol = Math.max(0.08, Math.min(0.48, clamped * 0.44));

    // Velocity-scaled metallic/concrete low-frequency impact thud
    const thud = this.ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(115 + clamped * 45, now);
    thud.frequency.exponentialRampToValueAtTime(34, now + 0.16);
    const tg = this.ctx.createGain();
    tg.gain.setValueAtTime(vol * 0.9, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    thud.connect(tg);
    tg.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.2);

    // Filtered scrape/crunch noise burst scaled by impact speed
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 240 + clamped * 520;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol * 0.55, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.17);
  }

  public playUiClick(): void {
    if (!this.isUnlocked() || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.045);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public dispose(): void {
    try {
      this.engineOsc1?.stop();
      this.engineOsc2?.stop();
      this.engineSub?.stop();
      this.nitroSrc?.stop();
      this.tireSrc?.stop();
      this.windSrc?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.started = false;
  }
}
