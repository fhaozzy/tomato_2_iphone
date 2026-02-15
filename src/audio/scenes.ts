import { AUDIO } from "../state/constants";
import { type SceneId } from "../state/types";
import { clamp } from "../utils/math";

type NoiseColor = "white" | "pink" | "brown";

interface SceneTone {
  warmthDb: number;
  presenceDipDb: number;
  lowpassHz: number;
  outputGain: number;
}

interface PostChain {
  input: GainNode;
  output: GainNode;
  stop: () => void;
}

export interface ActiveScene {
  output: GainNode;
  stop: () => void;
}

export const SCENE_IDS: SceneId[] = ["white", "pink", "brown", "fan", "hum", "rain"];

function makeSoftClipCurve(amount = 1.3, size = 1024): Float32Array {
  const curve = new Float32Array(size);
  const drive = Math.max(0.5, amount);
  for (let i = 0; i < size; i += 1) {
    const x = (i / (size - 1)) * 2 - 1;
    curve[i] = Math.tanh(drive * x);
  }
  return curve;
}

function makeSyntheticIr(ctx: AudioContext, seconds = 0.28, decay = 2.2): AudioBuffer {
  const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < ir.numberOfChannels; ch += 1) {
    const out = ir.getChannelData(ch);
    for (let i = 0; i < len; i += 1) {
      const t = i / len;
      const env = Math.pow(1 - t, decay);
      out[i] = (Math.random() * 2 - 1) * env * (0.75 - ch * 0.08);
    }
  }
  return ir;
}

function makeWhiteBuffer(ctx: AudioContext, seconds = AUDIO.noiseBufferSeconds): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const out = buf.getChannelData(0);
  let smooth = 0;
  for (let i = 0; i < len; i += 1) {
    const white = (Math.random() * 2 - 1) * 0.95;
    smooth = smooth * 0.97 + white * 0.03;
    out[i] = (white * 0.64 + smooth * 0.36) * 0.42;
  }
  return buf;
}

function makePinkBuffer(ctx: AudioContext, seconds = AUDIO.noiseBufferSeconds): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const out = buf.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < len; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    b6 = white * 0.115926;
    out[i] = pink * 0.1;
  }
  return buf;
}

function makeBrownBuffer(ctx: AudioContext, seconds = AUDIO.noiseBufferSeconds): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const out = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i += 1) {
    const white = (Math.random() * 2 - 1) * 0.018;
    last = clamp(last + white, -1, 1);
    out[i] = last * 0.72;
  }
  return buf;
}

function makeNoiseBuffer(ctx: AudioContext, color: NoiseColor): AudioBuffer {
  if (color === "white") return makeWhiteBuffer(ctx);
  if (color === "brown") return makeBrownBuffer(ctx);
  return makePinkBuffer(ctx);
}

function makeDropletBuffer(ctx: AudioContext, brightness: number): AudioBuffer {
  const seconds = 0.18;
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const out = buf.getChannelData(0);
  const baseHz = 680 + brightness * 2400;
  for (let i = 0; i < len; i += 1) {
    const t = i / ctx.sampleRate;
    const env = Math.exp(-t * (18 + brightness * 6));
    const noise = (Math.random() * 2 - 1) * 0.8;
    const tone = Math.sin(2 * Math.PI * baseHz * t) * 0.26;
    out[i] = (noise + tone) * env;
  }
  return buf;
}

function createLoop(ctx: AudioContext, buffer: AudioBuffer, playbackRate = 1): AudioBufferSourceNode {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  src.playbackRate.value = playbackRate;
  src.start();
  return src;
}

function connectWithPan(ctx: AudioContext, source: AudioNode, target: AudioNode, pan = 0): () => void {
  const stereoFactory = (ctx as AudioContext & { createStereoPanner?: () => StereoPannerNode }).createStereoPanner;
  if (Math.abs(pan) < 0.001 || typeof stereoFactory !== "function") {
    source.connect(target);
    return () => {
      source.disconnect();
    };
  }
  const panner = stereoFactory.call(ctx);
  panner.pan.value = clamp(pan, -1, 1);
  source.connect(panner);
  panner.connect(target);
  return () => {
    source.disconnect();
    panner.disconnect();
  };
}

function rampParam(param: AudioParam, ctx: AudioContext, to: number, ms = AUDIO.fadeMs): void {
  const t = ctx.currentTime;
  param.cancelScheduledValues(t);
  param.setValueAtTime(param.value, t);
  param.linearRampToValueAtTime(to, t + ms / 1000);
}

function createPostChain(ctx: AudioContext, tone: SceneTone): PostChain {
  const input = ctx.createGain();
  const warmth = ctx.createBiquadFilter();
  warmth.type = "lowshelf";
  warmth.frequency.value = 230;
  warmth.gain.value = tone.warmthDb;

  const dip = ctx.createBiquadFilter();
  dip.type = "peaking";
  dip.frequency.value = 2450;
  dip.Q.value = 0.72;
  dip.gain.value = tone.presenceDipDb;

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = tone.lowpassHz;
  lowpass.Q.value = 0.68;

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -23;
  compressor.knee.value = 18;
  compressor.ratio.value = 2.8;
  compressor.attack.value = 0.01;
  compressor.release.value = 0.12;

  const shaper = ctx.createWaveShaper();
  shaper.curve = makeSoftClipCurve(1.2);
  shaper.oversample = "2x";

  const output = ctx.createGain();
  output.gain.value = tone.outputGain;

  input.connect(warmth);
  warmth.connect(dip);
  dip.connect(lowpass);
  lowpass.connect(compressor);
  compressor.connect(shaper);
  shaper.connect(output);

  return {
    input,
    output,
    stop: () => {
      input.disconnect();
      warmth.disconnect();
      dip.disconnect();
      lowpass.disconnect();
      compressor.disconnect();
      shaper.disconnect();
      output.disconnect();
    }
  };
}

function buildScene(
  ctx: AudioContext,
  tone: SceneTone,
  createContent: (input: GainNode, addCleanup: (cleanup: () => void) => void) => void
): ActiveScene {
  const post = createPostChain(ctx, tone);
  const output = ctx.createGain();
  output.gain.value = 0.78;
  post.output.connect(output);

  const cleanups: Array<() => void> = [post.stop];
  createContent(post.input, (cleanup) => cleanups.push(cleanup));

  return {
    output,
    stop: () => {
      for (const cleanup of cleanups) {
        try {
          cleanup();
        } catch {
          // best effort stop; nodes may already be released
        }
      }
    }
  };
}

interface BedOptions {
  color: NoiseColor;
  gainA: number;
  gainB: number;
  rateA: number;
  rateB: number;
  panA: number;
  panB: number;
  motionHz: number;
  motionDepth: number;
}

function createNoiseBed(ctx: AudioContext, target: AudioNode, options: BedOptions): () => void {
  const bus = ctx.createGain();
  bus.gain.value = 1;
  bus.connect(target);

  const srcA = createLoop(ctx, makeNoiseBuffer(ctx, options.color), options.rateA);
  const srcB = createLoop(ctx, makeNoiseBuffer(ctx, options.color), options.rateB);

  const gainA = ctx.createGain();
  const gainB = ctx.createGain();
  gainA.gain.value = options.gainA;
  gainB.gain.value = options.gainB;

  srcA.connect(gainA);
  srcB.connect(gainB);
  const releaseA = connectWithPan(ctx, gainA, bus, options.panA);
  const releaseB = connectWithPan(ctx, gainB, bus, options.panB);

  const motion = ctx.createOscillator();
  motion.type = "sine";
  motion.frequency.value = options.motionHz;
  const motionDepth = ctx.createGain();
  motionDepth.gain.value = options.motionDepth;
  motion.connect(motionDepth);
  motionDepth.connect(gainB.gain);
  motion.start();

  return () => {
    motion.stop();
    srcA.stop();
    srcB.stop();
    motion.disconnect();
    motionDepth.disconnect();
    releaseA();
    releaseB();
    bus.disconnect();
  };
}

function createWhiteScene(ctx: AudioContext): ActiveScene {
  return buildScene(
    ctx,
    { warmthDb: 1.1, presenceDipDb: -2.8, lowpassHz: 9300, outputGain: 0.98 },
    (input, addCleanup) => {
      const stopBed = createNoiseBed(ctx, input, {
        color: "white",
        gainA: 0.56,
        gainB: 0.48,
        rateA: 0.996,
        rateB: 1.004,
        panA: -0.2,
        panB: 0.2,
        motionHz: 0.055,
        motionDepth: 0.05
      });
      addCleanup(stopBed);
    }
  );
}

function createPinkScene(ctx: AudioContext): ActiveScene {
  return buildScene(
    ctx,
    { warmthDb: 1.4, presenceDipDb: -2.2, lowpassHz: 8600, outputGain: 1 },
    (input, addCleanup) => {
      const stopBed = createNoiseBed(ctx, input, {
        color: "pink",
        gainA: 0.58,
        gainB: 0.5,
        rateA: 0.997,
        rateB: 1.003,
        panA: -0.16,
        panB: 0.16,
        motionHz: 0.048,
        motionDepth: 0.045
      });
      addCleanup(stopBed);
    }
  );
}

function createBrownScene(ctx: AudioContext): ActiveScene {
  return buildScene(
    ctx,
    { warmthDb: 2.2, presenceDipDb: -3.2, lowpassHz: 5800, outputGain: 1.02 },
    (input, addCleanup) => {
      const highpass = ctx.createBiquadFilter();
      highpass.type = "highpass";
      highpass.frequency.value = 28;
      highpass.Q.value = 0.7;
      highpass.connect(input);
      const stopBed = createNoiseBed(ctx, highpass, {
        color: "brown",
        gainA: 0.64,
        gainB: 0.48,
        rateA: 0.995,
        rateB: 1.002,
        panA: -0.1,
        panB: 0.1,
        motionHz: 0.041,
        motionDepth: 0.04
      });
      addCleanup(() => {
        stopBed();
        highpass.disconnect();
      });
    }
  );
}

function createFanScene(ctx: AudioContext): ActiveScene {
  return buildScene(
    ctx,
    { warmthDb: 1.8, presenceDipDb: -3.1, lowpassHz: 5200, outputGain: 1.04 },
    (input, addCleanup) => {
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = 820;
      lowpass.Q.value = 0.86;

      const notch = ctx.createBiquadFilter();
      notch.type = "notch";
      notch.frequency.value = 1220;
      notch.Q.value = 1.2;

      lowpass.connect(notch);
      notch.connect(input);

      const stopBed = createNoiseBed(ctx, lowpass, {
        color: "white",
        gainA: 0.72,
        gainB: 0.46,
        rateA: 0.994,
        rateB: 1.006,
        panA: -0.12,
        panB: 0.14,
        motionHz: 0.06,
        motionDepth: 0.03
      });

      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.09;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 58;
      lfo.connect(lfoDepth);
      lfoDepth.connect(lowpass.frequency);
      lfo.start();

      const driftTimer = window.setInterval(() => {
        const next = 740 + Math.random() * 170;
        rampParam(lowpass.frequency, ctx, next, 1600);
      }, 1800);

      addCleanup(() => {
        stopBed();
        window.clearInterval(driftTimer);
        lfo.stop();
        lfo.disconnect();
        lfoDepth.disconnect();
        lowpass.disconnect();
        notch.disconnect();
      });
    }
  );
}

function createHumScene(ctx: AudioContext): ActiveScene {
  return buildScene(
    ctx,
    { warmthDb: 2.4, presenceDipDb: -4.1, lowpassHz: 3400, outputGain: 1.08 },
    (input, addCleanup) => {
      const hum60 = ctx.createOscillator();
      hum60.type = "sine";
      hum60.frequency.value = 60;
      const hum60Gain = ctx.createGain();
      hum60Gain.gain.value = 0.11;
      hum60.connect(hum60Gain);
      hum60Gain.connect(input);
      hum60.start();

      const hum120 = ctx.createOscillator();
      hum120.type = "sine";
      hum120.frequency.value = 120;
      const hum120Gain = ctx.createGain();
      hum120Gain.gain.value = 0.028;
      hum120.connect(hum120Gain);
      hum120Gain.connect(input);
      hum120.start();

      const wow = ctx.createOscillator();
      wow.type = "sine";
      wow.frequency.value = 0.11;
      const wowDepth = ctx.createGain();
      wowDepth.gain.value = 0.22;
      wow.connect(wowDepth);
      wowDepth.connect(hum60.frequency);
      wow.start();

      const noiseLowpass = ctx.createBiquadFilter();
      noiseLowpass.type = "lowpass";
      noiseLowpass.frequency.value = 460;
      noiseLowpass.Q.value = 0.7;
      noiseLowpass.connect(input);
      const stopBed = createNoiseBed(ctx, noiseLowpass, {
        color: "brown",
        gainA: 0.2,
        gainB: 0.13,
        rateA: 0.998,
        rateB: 1.002,
        panA: -0.05,
        panB: 0.06,
        motionHz: 0.04,
        motionDepth: 0.018
      });

      addCleanup(() => {
        stopBed();
        hum60.stop();
        hum120.stop();
        wow.stop();
        hum60.disconnect();
        hum120.disconnect();
        wow.disconnect();
        hum60Gain.disconnect();
        hum120Gain.disconnect();
        wowDepth.disconnect();
        noiseLowpass.disconnect();
      });
    }
  );
}

function createRainScene(ctx: AudioContext): ActiveScene {
  return buildScene(
    ctx,
    { warmthDb: 1.6, presenceDipDb: -2.7, lowpassHz: 7600, outputGain: 1.06 },
    (input, addCleanup) => {
      const rainBedFilter = ctx.createBiquadFilter();
      rainBedFilter.type = "highpass";
      rainBedFilter.frequency.value = 160;
      rainBedFilter.Q.value = 0.7;
      rainBedFilter.connect(input);

      const stopBed = createNoiseBed(ctx, rainBedFilter, {
        color: "pink",
        gainA: 0.36,
        gainB: 0.3,
        rateA: 0.997,
        rateB: 1.004,
        panA: -0.2,
        panB: 0.2,
        motionHz: 0.058,
        motionDepth: 0.05
      });

      const dropsBus = ctx.createGain();
      dropsBus.gain.value = 0.74;
      dropsBus.connect(input);

      const convolver = ctx.createConvolver();
      convolver.buffer = makeSyntheticIr(ctx, 0.3, 2.4);
      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.18;
      dropsBus.connect(convolver);
      convolver.connect(wetGain);
      wetGain.connect(input);

      const dropletBuffers = [0.15, 0.35, 0.65, 0.92].map((value) => makeDropletBuffer(ctx, value));
      let running = true;
      let density = 0.72;
      let timer: number | null = null;

      const spawnDrop = (intensity: number): void => {
        const src = ctx.createBufferSource();
        src.buffer = dropletBuffers[Math.floor(Math.random() * dropletBuffers.length)];

        const band = ctx.createBiquadFilter();
        band.type = "bandpass";
        band.frequency.value = 700 + Math.random() * 3200;
        band.Q.value = 0.75 + Math.random() * 2.4;

        const gain = ctx.createGain();
        const now = ctx.currentTime;
        const peak = 0.065 + intensity * 0.09 + Math.random() * 0.02;
        const decay = 0.08 + Math.random() * 0.1;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0007, now + decay);

        const panNodeFactory = (ctx as AudioContext & { createStereoPanner?: () => StereoPannerNode }).createStereoPanner;
        const panner = typeof panNodeFactory === "function" ? panNodeFactory.call(ctx) : null;
        if (panner) panner.pan.value = (Math.random() * 2 - 1) * 0.5;

        src.connect(band);
        band.connect(gain);
        if (panner) {
          gain.connect(panner);
          panner.connect(dropsBus);
        } else {
          gain.connect(dropsBus);
        }

        src.start();
        src.stop(now + decay + 0.05);
        window.setTimeout(() => {
          src.disconnect();
          band.disconnect();
          gain.disconnect();
          panner?.disconnect();
        }, (decay + 0.08) * 1000);
      };

      const schedule = (): void => {
        if (!running) return;
        density = clamp(density + (Math.random() * 2 - 1) * 0.08, 0.45, 1.25);
        const waitMs = Math.max(72, 250 - density * 112 + Math.random() * 95);
        timer = window.setTimeout(() => {
          spawnDrop(density);
          if (Math.random() < density * 0.38) spawnDrop(density * 0.78);
          schedule();
        }, waitMs);
      };
      schedule();

      addCleanup(() => {
        running = false;
        stopBed();
        if (timer !== null) window.clearTimeout(timer);
        dropsBus.disconnect();
        convolver.disconnect();
        wetGain.disconnect();
        rainBedFilter.disconnect();
      });
    }
  );
}

export function createScene(ctx: AudioContext, id: SceneId): ActiveScene {
  if (id === "white") return createWhiteScene(ctx);
  if (id === "pink") return createPinkScene(ctx);
  if (id === "brown") return createBrownScene(ctx);
  if (id === "fan") return createFanScene(ctx);
  if (id === "hum") return createHumScene(ctx);
  return createRainScene(ctx);
}

export function ramp(gain: GainNode, ctx: AudioContext, to: number, ms = AUDIO.fadeMs): void {
  const target = clamp(to, 0, 1);
  const t = ctx.currentTime;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setValueAtTime(gain.gain.value, t);
  gain.gain.linearRampToValueAtTime(target, t + ms / 1000);
}

