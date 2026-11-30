export type AmpTone = 'clean' | 'blues' | 'metal';

export interface GuitarString {
  note: string;
  name: string;
  frequency: number;
  keyHint: string;
}

export const guitarStrings: GuitarString[] = [
  { note: 'E', name: 'low E', frequency: 82.41, keyHint: '1' },
  { note: 'A', name: 'A', frequency: 110.0, keyHint: '2' },
  { note: 'D', name: 'D', frequency: 146.83, keyHint: '3' },
  { note: 'G', name: 'G', frequency: 196.0, keyHint: '4' },
  { note: 'B', name: 'B', frequency: 246.94, keyHint: '5' },
  { note: 'e', name: 'high E', frequency: 329.63, keyHint: '6' },
];

export interface RiffPreset {
  id: string;
  name: string;
  subtitle: string;
  tone: AmpTone;
  bpm: number;
  /** Steps as [stringIndex, semitoneOffset, stepDelayInBeats, durationSec] */
  notes: Array<[number, number, number, number]>;
}

export const riffPresets: RiffPreset[] = [
  {
    id: 'blues',
    name: 'Midnight Blues',
    subtitle: 'E minor pentatonic groove',
    tone: 'blues',
    bpm: 102,
    notes: [
      [0, 0, 0, 0.7],
      [0, 3, 0.5, 0.45],
      [1, 0, 1.0, 0.45],
      [1, 2, 1.5, 0.55],
      [2, 2, 2.0, 0.65],
      [3, 0, 2.5, 0.45],
      [3, 2, 3.0, 0.75],
      [2, 2, 3.75, 0.4],
      [1, 2, 4.25, 0.45],
      [0, 3, 4.75, 0.45],
      [0, 0, 5.25, 1.1],
      [2, 2, 5.25, 1.1],
    ],
  },
  {
    id: 'night-ride',
    name: 'Pune Night Ride',
    subtitle: 'Clean arpeggio shimmer',
    tone: 'clean',
    bpm: 112,
    notes: [
      [0, 0, 0, 1.3],
      [1, 2, 0.5, 1.1],
      [2, 2, 1.0, 1.0],
      [3, 0, 1.5, 0.95],
      [4, 0, 2.0, 1.0],
      [5, 0, 2.5, 1.2],
      [4, 3, 3.0, 0.9],
      [3, 2, 3.5, 0.9],
      [1, 3, 4.0, 1.2],
      [2, 2, 4.5, 1.0],
      [3, 0, 5.0, 1.0],
      [4, 0, 5.5, 1.3],
    ],
  },
  {
    id: 'metal',
    name: 'Drop-D Chug',
    subtitle: 'High-gain palm-muted riff',
    tone: 'metal',
    bpm: 132,
    notes: [
      [0, -2, 0, 0.35],
      [1, 0, 0, 0.35],
      [0, -2, 0.5, 0.25],
      [0, -2, 0.75, 0.25],
      [0, 1, 1.0, 0.45],
      [1, 3, 1.0, 0.45],
      [0, -2, 1.75, 0.25],
      [0, 3, 2.0, 0.5],
      [1, 5, 2.0, 0.5],
      [0, 1, 2.75, 0.35],
      [1, 3, 2.75, 0.35],
      [0, -2, 3.25, 0.9],
      [1, 0, 3.25, 0.9],
      [2, 0, 3.25, 0.9],
    ],
  },
];

let sharedContext: AudioContext | null = null;
let sharedAnalyser: AnalyserNode | null = null;
const curveCache = new Map<number, Float32Array<ArrayBuffer>>();

function makeDistortionCurve(drive: number): Float32Array<ArrayBuffer> {
  const cached = curveCache.get(drive);
  if (cached) return cached;
  const samples = 1024;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + drive) * x * 20 * (Math.PI / 180)) / (Math.PI + drive * Math.abs(x));
  }
  curveCache.set(drive, curve);
  return curve;
}

export async function ensureAudio(): Promise<{ ctx: AudioContext; analyser: AnalyserNode }> {
  if (!sharedContext || sharedContext.state === 'closed') {
    sharedContext = new AudioContext();
    sharedAnalyser = sharedContext.createAnalyser();
    sharedAnalyser.fftSize = 256;
    sharedAnalyser.smoothingTimeConstant = 0.78;
    sharedAnalyser.connect(sharedContext.destination);
  }
  if (sharedContext.state === 'suspended') {
    await sharedContext.resume();
  }
  return { ctx: sharedContext, analyser: sharedAnalyser! };
}

export function getAnalyser(): AnalyserNode | null {
  return sharedAnalyser;
}

export async function playGuitarNote(
  stringIndex: number,
  tone: AmpTone = 'clean',
  semitoneOffset = 0,
  duration = 1.15,
  startDelay = 0,
): Promise<void> {
  const { ctx, analyser } = await ensureAudio();
  const baseFreq = guitarStrings[stringIndex]?.frequency ?? 110;
  const freq = baseFreq * Math.pow(2, semitoneOffset / 12);
  const now = ctx.currentTime + startDelay;

  // Dual oscillators (fundamental + subtle harmonic body) for realistic electric string timbre.
  const oscMain = ctx.createOscillator();
  const oscHarm = ctx.createOscillator();
  oscMain.type = tone === 'clean' ? 'triangle' : 'sawtooth';
  oscHarm.type = tone === 'metal' ? 'square' : 'triangle';
  oscMain.frequency.setValueAtTime(freq, now);
  oscHarm.frequency.setValueAtTime(freq * 2, now);
  oscHarm.detune.setValueAtTime(tone === 'clean' ? 3 : 7, now);

  const mainMix = ctx.createGain();
  const harmMix = ctx.createGain();
  mainMix.gain.setValueAtTime(tone === 'clean' ? 0.85 : 0.72, now);
  harmMix.gain.setValueAtTime(tone === 'clean' ? 0.18 : tone === 'blues' ? 0.28 : 0.34, now);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  const startCutoff = tone === 'clean' ? 2600 : tone === 'blues' ? 2200 : 2900;
  const endCutoff = tone === 'clean' ? 680 : tone === 'blues' ? 820 : 1050;
  filter.frequency.setValueAtTime(startCutoff, now);
  filter.frequency.exponentialRampToValueAtTime(endCutoff, now + duration);
  filter.Q.setValueAtTime(tone === 'metal' ? 2.4 : 1.1, now);

  const env = ctx.createGain();
  const peak = tone === 'clean' ? 0.17 : tone === 'blues' ? 0.14 : 0.12;
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(peak, now + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0008, now + duration);

  oscMain.connect(mainMix);
  oscHarm.connect(harmMix);
  mainMix.connect(filter);
  harmMix.connect(filter);

  if (tone === 'clean') {
    filter.connect(env);
  } else {
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeDistortionCurve(tone === 'blues' ? 22 : 68);
    shaper.oversample = '2x';
    filter.connect(shaper);
    shaper.connect(env);
  }

  env.connect(analyser);
  oscMain.start(now);
  oscHarm.start(now);
  oscMain.stop(now + duration + 0.06);
  oscHarm.stop(now + duration + 0.06);

  oscMain.onended = () => {
    oscMain.disconnect();
    oscHarm.disconnect();
    mainMix.disconnect();
    harmMix.disconnect();
    filter.disconnect();
    env.disconnect();
  };
}
