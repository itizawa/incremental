import { bgmDefs, seDefs, type BgmId, type SeId } from '../data/sounds';

interface AudioSettings {
  muted: boolean;
  bgmVolume: number;
  seVolume: number;
}

/** src/assets/audio/ のファイルを遅延読み込みする */
const audioFiles = import.meta.glob('../assets/audio/*.{ogg,mp3}', {
  query: '?url',
  import: 'default',
}) as Record<string, () => Promise<string>>;

const midiToHz = (n: number) => 440 * 2 ** ((n - 69) / 12);

class AudioManager {
  private ctx: AudioContext | null = null;
  private seGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private settings: AudioSettings = { muted: true, bgmVolume: 0.4, seVolume: 0.6 };
  private buffers = new Map<string, AudioBuffer | null>();
  private currentBgm: BgmId | null = null;
  private wantedBgm: BgmId = 'normal';
  private bgmStop: (() => void) | null = null;

  /** ユーザー操作後に呼ぶ(自動再生制限対策) */
  unlock() {
    if (this.ctx || this.settings.muted) return;
    const Ctor =
      typeof window === 'undefined'
        ? undefined
        : (window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
    if (!Ctor) return;
    try {
      this.ctx = new Ctor();
    } catch {
      return;
    }
    this.seGain = this.ctx.createGain();
    this.bgmGain = this.ctx.createGain();
    this.seGain.connect(this.ctx.destination);
    this.bgmGain.connect(this.ctx.destination);
    this.applyVolumes();
    this.switchBgm(this.wantedBgm);
  }

  configure(settings: AudioSettings) {
    const wasMuted = this.settings.muted;
    this.settings = settings;
    if (!this.ctx) return;
    this.applyVolumes();
    if (settings.muted) {
      this.stopBgm();
    } else if (wasMuted) {
      void this.ctx.resume();
      this.switchBgm(this.wantedBgm);
    }
  }

  private applyVolumes() {
    if (!this.ctx || !this.seGain || !this.bgmGain) return;
    const t = this.ctx.currentTime;
    const m = this.settings.muted ? 0 : 1;
    this.seGain.gain.setTargetAtTime(this.settings.seVolume * m, t, 0.05);
    this.bgmGain.gain.setTargetAtTime(this.settings.bgmVolume * 0.5 * m, t, 0.05);
  }

  private async loadFile(file: string): Promise<AudioBuffer | null> {
    if (this.buffers.has(file)) return this.buffers.get(file) ?? null;
    const loader = audioFiles[`../assets/audio/${file}`];
    if (!loader || !this.ctx) {
      this.buffers.set(file, null);
      return null;
    }
    try {
      const url = await loader();
      const data = await (await fetch(url)).arrayBuffer();
      const buf = await this.ctx.decodeAudioData(data);
      this.buffers.set(file, buf);
      return buf;
    } catch {
      this.buffers.set(file, null);
      return null;
    }
  }

  playSe(id: SeId) {
    if (!this.ctx || !this.seGain || this.settings.muted) return;
    const def = seDefs[id];
    if (def.file) {
      void this.loadFile(def.file).then((buf) => {
        if (buf) this.playBuffer(buf, this.seGain!);
        else this.playSynthSe(id);
      });
      return;
    }
    this.playSynthSe(id);
  }

  private playBuffer(buf: AudioBuffer, dest: AudioNode, loop = false) {
    const src = this.ctx!.createBufferSource();
    src.buffer = buf;
    src.loop = loop;
    src.connect(dest);
    src.start();
    return src;
  }

  private playSynthSe(id: SeId) {
    const ctx = this.ctx!;
    const { synth } = seDefs[id];
    let t = ctx.currentTime;
    for (const freq of synth.notes) {
      this.tone(freq, t, synth.noteLength, synth.type, synth.gain, this.seGain!);
      t += synth.noteLength;
    }
  }

  private tone(
    freq: number,
    start: number,
    length: number,
    type: OscillatorType,
    gain: number,
    dest: AudioNode,
  ) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(gain, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(g).connect(dest);
    osc.start(start);
    osc.stop(start + length + 0.02);
  }

  setBgm(id: BgmId) {
    this.wantedBgm = id;
    if (this.ctx && !this.settings.muted && this.currentBgm !== id) this.switchBgm(id);
  }

  private stopBgm() {
    this.bgmStop?.();
    this.bgmStop = null;
    this.currentBgm = null;
  }

  /** 1秒かけてクロスフェード */
  private switchBgm(id: BgmId) {
    if (!this.ctx || !this.bgmGain || this.settings.muted) return;
    const ctx = this.ctx;
    const fade = 1;
    const prevStop = this.bgmStop;
    const trackGain = ctx.createGain();
    trackGain.gain.setValueAtTime(0, ctx.currentTime);
    trackGain.gain.linearRampToValueAtTime(1, ctx.currentTime + fade);
    trackGain.connect(this.bgmGain);
    this.currentBgm = id;
    const def = bgmDefs[id];
    let stopTrack: () => void;
    if (def.file) {
      let src: AudioBufferSourceNode | null = null;
      let cancelled = false;
      void this.loadFile(def.file).then((buf) => {
        if (buf && !cancelled) src = this.playBuffer(buf, trackGain, true);
      });
      stopTrack = () => {
        cancelled = true;
        src?.stop();
      };
    } else {
      stopTrack = this.startSynthBgm(id, trackGain);
    }
    this.bgmStop = () => {
      const t = ctx.currentTime;
      trackGain.gain.cancelScheduledValues(t);
      trackGain.gain.setValueAtTime(trackGain.gain.value, t);
      trackGain.gain.linearRampToValueAtTime(0, t + fade);
      setTimeout(
        () => {
          stopTrack();
          trackGain.disconnect();
        },
        fade * 1000 + 50,
      );
    };
    prevStop?.();
  }

  private startSynthBgm(id: BgmId, dest: AudioNode): () => void {
    const ctx = this.ctx!;
    const def = bgmDefs[id];
    const eighth = 60 / def.bpm / 2;
    let step = 0;
    let next = ctx.currentTime + 0.05;
    const schedule = () => {
      while (next < ctx.currentTime + 0.5) {
        const note = def.melody[step % def.melody.length];
        if (note !== null) this.tone(midiToHz(note), next, eighth * 0.9, def.wave, 0.12, dest);
        if (step % 4 === 0) {
          const bass = def.bass[Math.floor(step / 4) % def.bass.length];
          this.tone(midiToHz(bass), next, eighth * 3.8, 'sine', 0.18, dest);
        }
        next += eighth;
        step++;
      }
    };
    schedule();
    const timer = setInterval(schedule, 200);
    return () => clearInterval(timer);
  }
}

export const audio = new AudioManager();

export function playSe(id: SeId) {
  audio.playSe(id);
}
