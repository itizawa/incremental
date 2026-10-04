/**
 * サウンド定義。
 *
 * 音声ファイルは src/assets/audio/ に置き、ファイル名を `file` に書くと差し替わる。
 * ファイル名の規約:
 *   - BGM: bgm_<トラックID>.ogg(または .mp3) 例: bgm_normal.ogg
 *   - SE:  se_<SE ID>.ogg(または .mp3)      例: se_click.ogg
 * 素材を追加したら CREDITS.md に素材名・作者・ライセンス・URL を記録すること。
 * `file` が無い(または読み込めない)場合は Web Audio で合成した音で代用する。
 */

export type SeId = 'click' | 'buy' | 'runComplete' | 'unlock' | 'event' | 'flame' | 'prestige';
export type BgmId = 'normal' | 'late' | 'agi';

export interface SynthSe {
  type: OscillatorType;
  /** 周波数の列(Hz)。順に鳴らす */
  notes: number[];
  /** 1音の長さ(秒) */
  noteLength: number;
  gain: number;
}

export interface SeDef {
  file?: string;
  synth: SynthSe;
}

export interface BgmDef {
  file?: string;
  /** 合成 BGM 用: テンポ(BPM) */
  bpm: number;
  /** メロディ(MIDI ノート番号、null は休符)。1要素 = 8分音符 */
  melody: (number | null)[];
  /** ベース(MIDI ノート番号)。1要素 = 2分音符 */
  bass: number[];
  wave: OscillatorType;
}

export const seDefs: Record<SeId, SeDef> = {
  click: { synth: { type: 'square', notes: [880], noteLength: 0.04, gain: 0.15 } },
  buy: { synth: { type: 'triangle', notes: [660, 990], noteLength: 0.06, gain: 0.2 } },
  runComplete: {
    synth: { type: 'triangle', notes: [523, 659, 784], noteLength: 0.08, gain: 0.2 },
  },
  unlock: {
    synth: { type: 'square', notes: [523, 659, 784, 1047], noteLength: 0.09, gain: 0.15 },
  },
  event: { synth: { type: 'sine', notes: [784, 587], noteLength: 0.12, gain: 0.25 } },
  prestige: {
    synth: { type: 'sine', notes: [262, 330, 392, 523, 659], noteLength: 0.14, gain: 0.2 },
  },
  flame: { synth: { type: 'sawtooth', notes: [220, 196, 175], noteLength: 0.12, gain: 0.15 } },
};

export const bgmDefs: Record<BgmId, BgmDef> = {
  normal: {
    bpm: 96,
    wave: 'triangle',
    melody: [72, null, 74, 76, null, 79, 76, null, 74, null, 72, 69, null, 72, null, null],
    bass: [48, 45, 41, 43],
  },
  late: {
    bpm: 120,
    wave: 'square',
    melody: [76, 79, 81, null, 79, 76, 74, null, 76, 79, 83, null, 81, 79, 76, null],
    bass: [45, 41, 48, 43],
  },
  agi: {
    bpm: 132,
    wave: 'triangle',
    melody: [72, 76, 79, 84, null, 84, 83, 79, 81, 84, 88, null, 86, 84, 79, null],
    bass: [48, 53, 55, 48],
  },
};
