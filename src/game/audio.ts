/** Procedural Web Audio engine synthesizer: V8 rumble, nitro jet, tire screech, ramp & landing impacts */
export class StuntAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineSub: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private nitroGain: GainNode | null = null;
  private nitroFilter: BiquadFilterNode | null = null;
  private tireGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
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

      // Shared white noise buffer for nitro jet, tires, and impacts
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

      this.tireGain = tireGain;
      this.started = true;
    } catch {
      // gracefully ignore audio initialization errors
    }
  }

  public updateContinuous(params: {
    active: boolean;
    speedKmh: number;
    gas: number;
    boosting: boolean;
    drifting: boolean;
    grounded: boolean;
  }): void {
    if (!this.started || !this.ctx || !this.engineOsc1 || !this.engineOsc2 || !this.engineSub || !this.engineFilter || !this.engineGain || !this.nitroGain || !this.nitroFilter || !this.tireGain) {
      return;
    }
    const now = this.ctx.currentTime;

    if (!params.active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.nitroGain.gain.setTargetAtTime(0, now, 0.06);
      this.tireGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    // Simulate gear RPM sawtooth curve
    const speed = Math.min(params.speedKmh, 290);
    const gear = speed < 48 ? 1 : speed < 96 ? 2 : speed < 148 ? 3 : speed < 200 ? 4 : 5;
    const gearBases = [0, 0, 44, 92, 144, 195];
    const gearSpans = [1, 52, 56, 62, 62, 95];
    const rpmNorm = Math.max(0, Math.min(1, (speed - gearBases[gear]) / gearSpans[gear]));
    const throttleLift = params.gas * 0.25 + (params.boosting ? 0.28 : 0);

    const baseFreq = 42 + rpmNorm * 68 + throttleLift * 24;
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.05);
    this.engineSub.frequency.setTargetAtTime(baseFreq * 0.52, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(
      170 + rpmNorm * 380 + params.gas * 220 + (params.boosting ? 350 : 0),
      now,
      0.06,
    );
    this.engineGain.gain.setTargetAtTime(
      0.16 + params.gas * 0.16 + (params.boosting ? 0.08 : 0),
      now,
      0.06,
    );

    // Nitro jet roar
    this.nitroGain.gain.setTargetAtTime(params.boosting ? 0.24 : 0, now, 0.05);
    this.nitroFilter.frequency.setTargetAtTime(params.boosting ? 1120 + rpmNorm * 450 : 600, now, 0.06);

    // Tire screech on drifts / hard braking
    const screech = params.grounded && params.drifting ? Math.min(0.16, speed * 0.0012) : 0;
    this.tireGain.gain.setTargetAtTime(screech, now, 0.05);
  }

  public playLandingImpact(intensity: number): void {
    if (!this.started || !this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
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
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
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
    if (!this.started || !this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const vol = Math.max(0.06, Math.min(0.4, intensity * 0.38));
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 260;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.16);
  }

  public playUiClick(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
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
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.started = false;
  }
}
