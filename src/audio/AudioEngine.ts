import { loadSettings } from '../settings/storage';
import { AUDIO_CATEGORIES, categoryLevel, type AudioCategory, type AudioSettings, type Place } from './audioSettings';

/**
 * All sound is made by the browser itself (Web Audio), so there are no audio files to license or download:
 * footsteps, the murmur of the crowd, wind, and the airy, echoing atmosphere of a large mosque.
 * No recitation, adhan or other religious audio is generated here; licensed recordings can be added later.
 */

export type Surface = 'marble' | 'wood';

const NOISE_SECONDS = 4;

class AudioEngine {
  private ctx: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private readonly gains = {} as Record<AudioCategory, GainNode>;
  private settings: AudioSettings | null = null;
  private place: Place = 'courtyard';
  private night = 0;
  private zoomFactor = 0.3;
  private swell: GainNode | null = null;
  private swellTimer = 0;

  /** Must be called from a tap or click the first time (browsers block sound until then). Safe to call again. */
  start(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.settings = loadSettings().audio;
      this.build(this.ctx);
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) void this.ctx.suspend();
        else void this.ctx.resume();
      });
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setSettings(settings: AudioSettings): void {
    this.settings = settings;
    this.refresh();
  }

  setPlace(place: Place): void {
    this.place = place;
    this.refresh();
  }

  setNight(night: number): void {
    if (Math.abs(night - this.night) < 0.02) return;
    this.night = night;
    this.refresh();
  }

  /** `cssZoom` is the camera zoom in screen pixels per meter. */
  setZoom(cssZoom: number): void {
    const factor = Math.max(0, Math.min(1, (cssZoom - 1.2) / 16));
    if (Math.abs(factor - this.zoomFactor) < 0.03) return;
    this.zoomFactor = factor;
    this.refresh();
  }

  /** One footstep. Marble is crisp; wood is deeper. */
  footstep(surface: Surface): void {
    const ctx = this.ctx;
    if (!ctx || !this.noise || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = surface === 'marble' ? 2100 + Math.random() * 600 : 650 + Math.random() * 200;
    filter.Q.value = 1.3;
    const env = ctx.createGain();
    const level = 0.55 + Math.random() * 0.35;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(level, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + (surface === 'marble' ? 0.075 : 0.11));
    src.connect(filter).connect(env);

    // A soft thud from the heel.
    const thud = ctx.createOscillator();
    thud.frequency.setValueAtTime(surface === 'marble' ? 150 : 95, t);
    thud.frequency.exponentialRampToValueAtTime(55, t + 0.06);
    const thudGain = ctx.createGain();
    thudGain.gain.setValueAtTime(0, t);
    thudGain.gain.linearRampToValueAtTime(surface === 'marble' ? 0.18 : 0.3, t + 0.004);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    thud.connect(thudGain);

    const out: AudioNode = env;
    let target: AudioNode = this.gains.footsteps;
    if (typeof ctx.createStereoPanner === 'function') {
      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() - 0.5) * 0.3;
      pan.connect(this.gains.footsteps);
      target = pan;
    }
    out.connect(target);
    thudGain.connect(target);
    src.start(t, Math.random() * (NOISE_SECONDS - 0.2), 0.14);
    thud.start(t);
    thud.stop(t + 0.1);
  }

  private refresh(): void {
    const ctx = this.ctx;
    const settings = this.settings;
    if (!ctx || !settings) return;
    for (const category of AUDIO_CATEGORIES) {
      this.gains[category].gain.setTargetAtTime(categoryLevel(category, settings, this.place, this.night, this.zoomFactor), ctx.currentTime, 0.2);
    }
  }

  private build(ctx: AudioContext): void {
    const master = ctx.createGain();
    master.gain.value = 0.9;
    const limiter = ctx.createDynamicsCompressor();
    master.connect(limiter).connect(ctx.destination);
    for (const category of AUDIO_CATEGORIES) {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(master);
      this.gains[category] = g;
    }
    this.noise = this.makeNoise(ctx);
    this.buildWind(ctx);
    this.buildCrowd(ctx);
    this.buildMosque(ctx);
    this.refresh();
  }

  /** Four seconds of soft (pink) noise: the raw material for wind, crowd and footsteps. */
  private makeNoise(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * NOISE_SECONDS;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private loopNoise(ctx: AudioContext): AudioBufferSourceNode {
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.start(0, Math.random() * NOISE_SECONDS);
    return src;
  }

  /** Slowly varies a parameter, like gusts or the ebb and flow of a crowd. */
  private wobble(ctx: AudioContext, rateHz: number, depth: number, target: AudioParam): void {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = rateHz;
    const amount = ctx.createGain();
    amount.gain.value = depth;
    lfo.connect(amount).connect(target);
    lfo.start();
  }

  private buildWind(ctx: AudioContext): void {
    const body = this.loopNoise(ctx);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 420;
    band.Q.value = 0.7;
    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.5;
    this.wobble(ctx, 0.09, 0.22, bodyGain.gain);
    this.wobble(ctx, 0.23, 110, band.frequency);
    body.connect(band).connect(bodyGain).connect(this.gains.wind);

    const whistle = this.loopNoise(ctx);
    const high = ctx.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 1400;
    const whistleGain = ctx.createGain();
    whistleGain.gain.value = 0.05;
    this.wobble(ctx, 0.13, 0.04, whistleGain.gain);
    whistle.connect(high).connect(whistleGain).connect(this.gains.wind);
  }

  private buildCrowd(ctx: AudioContext): void {
    const out = ctx.createGain();
    out.gain.value = 0.8;
    const soften = ctx.createBiquadFilter();
    soften.type = 'lowpass';
    soften.frequency.value = 3200;
    out.connect(soften).connect(this.gains.crowd);
    this.swell = out;

    const bands: Array<[number, number, number, number]> = [
      [260, 0.9, 0.55, 0.11],
      [640, 1.1, 0.4, 0.17],
      [1500, 1.4, 0.18, 0.23],
    ];
    for (const [freq, q, level, rate] of bands) {
      const src = this.loopNoise(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq;
      filter.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.value = level;
      this.wobble(ctx, rate, level * 0.45, gain.gain);
      src.connect(filter).connect(gain).connect(out);
    }
    // Every few seconds the murmur swells or falls a little, like people passing by.
    this.swellTimer = window.setInterval(() => {
      if (!this.swell || !this.ctx) return;
      this.swell.gain.setTargetAtTime(0.55 + Math.random() * 0.45, this.ctx.currentTime, 1.2);
    }, 2600);
  }

  private buildMosque(ctx: AudioContext): void {
    // An echoing, spacious room: noise shaped into a long, soft reverb tail.
    const reverb = ctx.createConvolver();
    const length = Math.floor(ctx.sampleRate * 3.4);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.6);
    }
    reverb.buffer = impulse;
    const wet = ctx.createGain();
    wet.gain.value = 0.9;
    reverb.connect(wet).connect(this.gains.mosque);

    const air = this.loopNoise(ctx);
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'lowpass';
    airFilter.frequency.value = 700;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.16;
    this.wobble(ctx, 0.05, 0.06, airGain.gain);
    air.connect(airFilter).connect(airGain).connect(reverb);

    for (const [freq, level] of [[82.41, 0.02], [123.47, 0.014], [164.81, 0.008]] as const) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      this.wobble(ctx, 0.07, 0.5, osc.frequency);
      const gain = ctx.createGain();
      gain.gain.value = level;
      osc.connect(gain).connect(reverb);
      osc.start();
    }

    const shimmer = this.loopNoise(ctx);
    const shimmerFilter = ctx.createBiquadFilter();
    shimmerFilter.type = 'bandpass';
    shimmerFilter.frequency.value = 3600;
    shimmerFilter.Q.value = 0.9;
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.value = 0.012;
    shimmer.connect(shimmerFilter).connect(shimmerGain).connect(this.gains.mosque);
  }

  /** For tests and tidy-up. */
  dispose(): void {
    window.clearInterval(this.swellTimer);
    void this.ctx?.close();
    this.ctx = null;
  }
}

export const audioEngine = new AudioEngine();
