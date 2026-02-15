import { AUDIO } from "../state/constants";
import { type SceneId } from "../state/types";
import { clamp } from "../utils/math";
import { type ActiveScene, createScene, ramp } from "./scenes";

export interface AudioEngine {
  initFromUserGesture(): Promise<void>;
  setMasterVolume(v: number): void;
  setSceneVolume(v: number): void;
  playScene(id: SceneId): void;
  stopScene(): void;
  isReady(): boolean;
  currentScene(): SceneId | null;
}

export class WebAudioEngine implements AudioEngine {
  private ctx: AudioContext | null = null;

  private masterGain: GainNode | null = null;

  private sceneGain: GainNode | null = null;

  private highShelf: BiquadFilterNode | null = null;

  private lowpass: BiquadFilterNode | null = null;

  private compressor: DynamicsCompressorNode | null = null;

  private ready = false;

  private sceneId: SceneId | null = null;

  private current: ActiveScene | null = null;

  private masterVolume = AUDIO.defaultMasterVolume;

  private sceneVolume = AUDIO.defaultSceneVolume;

  async initFromUserGesture(): Promise<void> {
    if (!this.ctx) {
      this.ctx = new AudioContext({ sampleRate: AUDIO.sampleRate });

      this.sceneGain = this.ctx.createGain();
      this.highShelf = this.ctx.createBiquadFilter();
      this.lowpass = this.ctx.createBiquadFilter();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.masterGain = this.ctx.createGain();

      this.sceneGain.gain.value = this.sceneVolume;
      this.masterGain.gain.value = this.masterVolume;

      this.highShelf.type = "highshelf";
      this.highShelf.frequency.value = AUDIO.masterHighshelfHz;
      this.highShelf.gain.value = AUDIO.masterHighshelfGainDb;

      this.lowpass.type = "lowpass";
      this.lowpass.frequency.value = AUDIO.masterLowpassHz;
      this.lowpass.Q.value = 0.5;

      this.compressor.threshold.value = AUDIO.compressorThresholdDb;
      this.compressor.knee.value = AUDIO.compressorKneeDb;
      this.compressor.ratio.value = AUDIO.compressorRatio;
      this.compressor.attack.value = AUDIO.compressorAttack;
      this.compressor.release.value = AUDIO.compressorRelease;

      this.sceneGain.connect(this.highShelf);
      this.highShelf.connect(this.lowpass);
      this.lowpass.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state !== "running") await this.ctx.resume();
    this.ready = true;
  }

  setMasterVolume(v: number): void {
    this.masterVolume = clamp(v);
    if (this.ctx && this.masterGain) ramp(this.masterGain, this.ctx, this.masterVolume, 180);
  }

  setSceneVolume(v: number): void {
    this.sceneVolume = clamp(v);
    if (this.ctx && this.sceneGain) ramp(this.sceneGain, this.ctx, this.sceneVolume, 180);
  }

  playScene(id: SceneId): void {
    if (!this.ctx || !this.sceneGain) return;
    if (this.sceneId === id && this.current) return;

    const incoming = createScene(this.ctx, id);
    incoming.output.gain.value = 0;
    incoming.output.connect(this.sceneGain);
    ramp(incoming.output, this.ctx, 1, AUDIO.fadeMs);

    const outgoing = this.current;
    if (outgoing) this.releaseScene(outgoing, AUDIO.fadeMs);

    this.current = incoming;
    this.sceneId = id;
  }

  stopScene(): void {
    if (!this.ctx || !this.current) {
      this.sceneId = null;
      this.current = null;
      return;
    }
    this.releaseScene(this.current, AUDIO.stopFadeMs);
    this.current = null;
    this.sceneId = null;
  }

  isReady(): boolean {
    return this.ready;
  }

  currentScene(): SceneId | null {
    return this.sceneId;
  }

  private releaseScene(scene: ActiveScene, fadeMs: number): void {
    if (!this.ctx) return;
    ramp(scene.output, this.ctx, 0, fadeMs);
    window.setTimeout(() => {
      scene.stop();
      scene.output.disconnect();
    }, fadeMs + 80);
  }
}

