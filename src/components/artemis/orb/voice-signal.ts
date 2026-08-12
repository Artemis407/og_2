export type ArtemisOrbState =
  | "idle"
  | "connecting"
  | "listening"
  | "thinking"
  | "speaking"
  | "interrupted"
  | "muted"
  | "paused"
  | "error"
  | "disconnecting";

export type OrbSignal = {
  state: ArtemisOrbState;
  inputAmplitude: number;
  outputAmplitude: number;
  bass: number;
  mids: number;
  highs: number;
  speechActivity: number;
  responseActivity: number;
  interruption: number;
  pointerX: number;
  pointerY: number;
  reducedMotion: boolean;
};

export type OrbSignalSource = { current: OrbSignal };

export function createOrbSignal(): OrbSignal {
  return {
    state: "idle",
    inputAmplitude: 0,
    outputAmplitude: 0,
    bass: 0,
    mids: 0,
    highs: 0,
    speechActivity: 0,
    responseActivity: 0,
    interruption: 0,
    pointerX: 0,
    pointerY: 0,
    reducedMotion: false,
  };
}

const clamp = (value: number) => Math.max(0, Math.min(1, value));

function smooth(current: number, target: number, attack: number, release: number) {
  return current + (target - current) * (target > current ? attack : release);
}

/** Analyse a stream without changing or consuming its audio route. */
export function attachOrbAudioAnalysis(
  context: AudioContext,
  stream: MediaStream,
  signal: OrbSignalSource,
  channel: "input" | "output",
) {
  const source = context.createMediaStreamSource(stream);
  const analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.72;
  source.connect(analyser);
  const wave = new Float32Array(analyser.fftSize);
  const bins = new Uint8Array(analyser.frequencyBinCount);
  let frame = 0;
  let active = true;

  const band = (fromHz: number, toHz: number) => {
    const hzPerBin = context.sampleRate / analyser.fftSize;
    const from = Math.max(0, Math.floor(fromHz / hzPerBin));
    const to = Math.min(bins.length, Math.ceil(toHz / hzPerBin));
    let total = 0;
    for (let index = from; index < to; index += 1) total += bins[index]!;
    return to > from ? total / (to - from) / 255 : 0;
  };

  const update = () => {
    if (!active) return;
    analyser.getFloatTimeDomainData(wave);
    analyser.getByteFrequencyData(bins);
    let square = 0;
    for (const value of wave) square += value * value;
    const rms = clamp(Math.sqrt(square / wave.length) * 4.2);
    const targetBass = clamp(band(55, 260) * 1.8);
    const targetMids = clamp(band(260, 2400) * 1.65);
    const targetHighs = clamp(band(2400, 9000) * 2.2);
    const current = signal.current;
    if (channel === "input")
      current.inputAmplitude = smooth(current.inputAmplitude, rms, 0.34, 0.09);
    else current.outputAmplitude = smooth(current.outputAmplitude, rms, 0.34, 0.09);
    const weight = channel === "output" ? 1 : current.state === "speaking" ? 0.2 : 0.9;
    current.bass = smooth(current.bass, targetBass * weight, 0.24, 0.07);
    current.mids = smooth(current.mids, targetMids * weight, 0.27, 0.08);
    current.highs = smooth(current.highs, targetHighs * weight, 0.32, 0.1);
    current.speechActivity = smooth(
      current.speechActivity,
      channel === "input" ? rms : 0,
      0.3,
      0.06,
    );
    current.responseActivity = smooth(
      current.responseActivity,
      channel === "output" ? rms : 0,
      0.3,
      0.06,
    );
    current.interruption *= 0.94;
    frame = requestAnimationFrame(update);
  };
  frame = requestAnimationFrame(update);
  return () => {
    active = false;
    cancelAnimationFrame(frame);
    source.disconnect();
    analyser.disconnect();
  };
}
