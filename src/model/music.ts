/** Bars the wave of a song is made of. */
export const WAVE_PARTS = 60;
/** For songs that weren't measured. */
export const FLAT_WAVE: number[] = Array(WAVE_PARTS).fill(50);

/** Makes `count` bars of a longer row: each as tall as the tallest it stands for. */
export const barsOf = (wave: number[], count: number) =>
  Array.from({ length: count }, (_, i) =>
    Math.max(
      ...wave.slice(
        Math.floor((i * wave.length) / count),
        Math.ceil(((i + 1) * wave.length) / count),
      ),
    ),
  );

/** The wave of a sound, from its samples: the loudest part is 100. */
export function waveOf(channels: Float32Array[]): number[] {
  const size = channels[0].length / WAVE_PARTS;
  const loud = Array.from({ length: WAVE_PARTS }, (_, i) => {
    let sum = 0;
    // Channels one by one: mixed, opposite ones would cancel out.
    for (const samples of channels)
      for (const s of samples.subarray(i * size, (i + 1) * size)) sum += s * s;
    return Math.sqrt(sum);
  });
  const most = Math.max(...loud);
  return most ? loud.map((n) => Math.round((n / most) * 100)) : FLAT_WAVE;
}

/** Notes shown by the bars that move with the sound, Hz. */
const LOW = 40;
const HIGH = 14000;

/** Heights of `count` bars from low notes to high ones, from 0 to about 1.6. `notes`: how loud each is, from 0 to 255, `step` Hz apart. */
export function spectrumOf(notes: Uint8Array, step: number, count: number) {
  // The same musical distance from each bar to the next.
  const edge = (i: number) => (LOW * (HIGH / LOW) ** (i / count)) / step;
  return Array.from({ length: count }, (_, i) => {
    const [from, to] = [edge(i), edge(i + 1)];
    const middle = (from + to) / 2;
    const k = Math.floor(middle);
    // Between two notes where bars are closer than them, the loudest where a bar has many.
    const between = notes[k] + (notes[k + 1] - notes[k]) * (middle - k);
    const loud = Math.max(
      between,
      ...notes.subarray(Math.ceil(from), Math.ceil(to)),
    );
    // High notes are quieter in any music: lifted, or the right side would hardly move.
    return (loud / 255) ** 1.6 * (0.8 + (0.8 * i) / count);
  });
}

/** 3:48, or 1:02:09 from an hour on. */
export function clockText(seconds: number) {
  const s = Math.floor(seconds);
  const two = (n: number) => String(n % 60).padStart(2, "0");
  const minutes = Math.floor(s / 60);
  return minutes < 60
    ? `${minutes}:${two(s)}`
    : `${Math.floor(minutes / 60)}:${two(minutes)}:${two(s)}`;
}

/** Name of a song whose file doesn't tell it. */
export const nameOfFile = (file: string) =>
  file.replace(/\.[^.]+$/, "").trim() || "Song";
