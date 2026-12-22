import { BallEvent, CrowdReaction, WeatherCondition } from '../game/types';

/**
 * Procedural zero-404 layered stadium & broadcast audio engine using Web Audio API.
 * Synthesizes crowd ambience & chant swells, wind, rain, sweet-spot willow crack,
 * crisp edge snick, muffled pad thud, timber stump rattle, bowling footsteps,
 * pitch bounce thud, clutch heartbeat, auction gavel bang, bid chime, cash chime,
 * news shutter alert, boundary boom, cheers, roars, groans, and stadium horns.
 */
export class StadiumAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private crowdBedGain: GainNode | null = null;
  private crowdBedFilter: BiquadFilterNode | null = null;
  private chantLfo: OscillatorNode | null = null;
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private volume = 0.72;
  private crowdIntensity = 0.75;
  private weather: WeatherCondition = 'clear';
  private initialized = false;

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx?.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      // Shared 3-second pink-ish noise buffer
      const sr = this.ctx.sampleRate;
      const len = sr * 3;
      this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
      const data = this.noiseBuffer.getChannelData(0);
      let b0 = 0,
        b1 = 0,
        b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.18) * 1.4;
      }

      // Crowd continuous murmur bed with subtle distant chant modulation
      const crowdSrc = this.ctx.createBufferSource();
      crowdSrc.buffer = this.noiseBuffer;
      crowdSrc.loop = true;
      this.crowdBedFilter = this.ctx.createBiquadFilter();
      this.crowdBedFilter.type = 'bandpass';
      this.crowdBedFilter.frequency.value = 540;
      this.crowdBedFilter.Q.value = 0.72;
      this.crowdBedGain = this.ctx.createGain();
      this.crowdBedGain.gain.value = 0.09 * this.crowdIntensity;

      this.chantLfo = this.ctx.createOscillator();
      this.chantLfo.type = 'sine';
      this.chantLfo.frequency.value = 0.28;
      const chantDepth = this.ctx.createGain();
      chantDepth.gain.value = 115;
      this.chantLfo.connect(chantDepth);
      chantDepth.connect(this.crowdBedFilter.frequency);
      this.chantLfo.start();

      crowdSrc.connect(this.crowdBedFilter);
      this.crowdBedFilter.connect(this.crowdBedGain);
      this.crowdBedGain.connect(this.masterGain);
      crowdSrc.start();

      // Rain bed
      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = this.noiseBuffer;
      rainSrc.loop = true;
      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = 'highpass';
      rainFilter.frequency.value = 1800;
      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = this.getRainTargetGain();
      rainSrc.connect(rainFilter);
      rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.masterGain);
      rainSrc.start();

      // Subtle stadium wind bed
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = this.noiseBuffer;
      windSrc.loop = true;
      const windFilter = this.ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 220;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.03;
      windSrc.connect(windFilter);
      windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      windSrc.start();

      this.initialized = true;
    } catch {
      // gracefully ignore audio restrictions
    }
  }

  private getRainTargetGain(): number {
    if (this.weather === 'heavy-rain') return 0.16;
    if (this.weather === 'rain') return 0.085;
    return 0;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setCrowdIntensity(intensity: number): void {
    this.crowdIntensity = Math.max(0.15, Math.min(1, intensity));
    if (this.crowdBedGain && this.ctx) {
      this.crowdBedGain.gain.setTargetAtTime(
        0.05 + this.crowdIntensity * 0.14,
        this.ctx.currentTime,
        0.4
      );
    }
  }

  public setWeather(weather: WeatherCondition): void {
    this.weather = weather;
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(this.getRainTargetGain(), this.ctx.currentTime, 0.35);
    }
  }

  public playSoundCue(cue: BallEvent['soundCue'] | undefined, power = 0.6): void {
    switch (cue) {
      case 'stumps':
        this.playStumpRattle();
        break;
      case 'edge':
        this.playEdgeSnick();
        break;
      case 'pad':
        this.playPadThud();
        break;
      case 'leave':
        this.playKeeperGlove();
        break;
      case 'sweet':
      default:
        this.playBatCrack(power);
        break;
    }
  }

  public playBatCrack(power = 0.6): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 265 + power * 185 + (Math.random() - 0.5) * 28;
    osc.frequency.setValueAtTime(baseFreq * 1.95, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.42, now + 0.085);
    g.gain.setValueAtTime(0.32 + power * 0.35, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.115);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.125);

    // Crisp willow sweet-spot resonance
    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1800 + power * 640;
      f.Q.value = 2.6;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.3 + power * 0.25, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      n.connect(f);
      f.connect(ng);
      ng.connect(this.masterGain);
      n.start(now);
      n.stop(now + 0.06);
    }
  }

  public playEdgeSnick(): void {
    if (!this.ctx || !this.masterGain || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 3400;
    f.Q.value = 4.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.34, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    n.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    n.start(now);
    n.stop(now + 0.032);
  }

  public playPadThud(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.11);
    g.gain.setValueAtTime(0.36, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playPitchBounce(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.045);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playFootstep(): void {
    if (!this.ctx || !this.masterGain || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 320 + Math.random() * 110;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.065, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    n.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    n.start(now);
    n.stop(now + 0.05);
  }

  public playHeartbeat(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.21].forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 72 : 58, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.14);
      g.gain.setValueAtTime(idx === 0 ? 0.28 : 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playStumpRattle(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(620 + Math.random() * 480, t);
      osc.frequency.exponentialRampToValueAtTime(180 + Math.random() * 90, t + 0.07);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1200 + i * 240;
      g.gain.setValueAtTime(0.22 - i * 0.035, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.09);
    }
  }

  public playKeeperGlove(): void {
    if (!this.ctx || !this.masterGain || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 650;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    n.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    n.start(now);
    n.stop(now + 0.08);
  }

  public playBoundaryBoard(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playBidChime(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(880, now + 0.055);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playAuctionGavel(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Double wooden gavel rap
    [0, 0.14].forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 310 : 270, t);
      osc.frequency.exponentialRampToValueAtTime(92, t + 0.09);
      g.gain.setValueAtTime(idx === 0 ? 0.36 : 0.44, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  public playCashChime(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playNewsAlert(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 2600;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    n.connect(f);
    f.connect(g);
    g.connect(this.masterGain);
    n.start(now);
    n.stop(now + 0.06);
  }

  public playCrowdReaction(reaction: CrowdReaction): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;

    const triggerSwell = (dur: number, peak: number, freq: number, q = 0.85) => {
      if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(freq * 0.85, now);
      f.frequency.linearRampToValueAtTime(freq * 1.25, now + dur * 0.3);
      f.frequency.linearRampToValueAtTime(freq * 0.8, now + dur);
      f.Q.value = q;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(
        peak * (0.65 + this.crowdIntensity * 0.55),
        now + Math.min(0.28, dur * 0.2)
      );
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(f);
      f.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + dur + 0.05);
    };

    switch (reaction) {
      case 'roar-six':
      case 'victory':
        triggerSwell(3.2, 0.42, 760, 0.65);
        triggerSwell(2.6, 0.28, 1480, 1.1);
        this.playHornBurst();
        break;
      case 'wicket-eruption':
      case 'ovation':
        triggerSwell(2.9, 0.38, 880, 0.72);
        triggerSwell(2.2, 0.22, 1620, 1.2);
        break;
      case 'cheer-four':
        triggerSwell(2.1, 0.3, 820, 0.8);
        break;
      case 'clap':
        triggerSwell(1.1, 0.14, 1400, 1.4);
        break;
      case 'groan':
      case 'appeal-gasp':
        triggerSwell(1.3, 0.22, 420, 1.0);
        break;
      default:
        triggerSwell(0.9, 0.08, 600, 0.9);
        break;
    }
  }

  public playHornBurst(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs = [293.66, 369.99, 440]; // bright stadium brass triad
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.032, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.8);
    }
  }

  public dispose(): void {
    try {
      this.chantLfo?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.initialized = false;
  }
}
