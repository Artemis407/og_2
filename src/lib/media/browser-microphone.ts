export type MicrophonePermissionState = PermissionState | "unsupported" | "unavailable";

export type MicrophoneState =
  | "not-enabled"
  | "requesting"
  | "ready"
  | "muted"
  | "blocked"
  | "not-found"
  | "error";

export type SafeMicrophoneError = {
  name:
    | "NotAllowedError"
    | "NotFoundError"
    | "NotReadableError"
    | "AbortError"
    | "SecurityError"
    | "OverconstrainedError"
    | "TypeError"
    | "UnknownError";
  message: string;
  state: Extract<MicrophoneState, "blocked" | "not-found" | "error">;
  actionableMessage: string;
};

const KNOWN_ERROR_NAMES = new Set([
  "NotAllowedError",
  "NotFoundError",
  "NotReadableError",
  "AbortError",
  "SecurityError",
  "OverconstrainedError",
  "TypeError",
]);

export function safeMicrophoneError(error: unknown, hostname: string): SafeMicrophoneError {
  const candidate = error as { name?: unknown; message?: unknown } | null;
  const rawName = typeof candidate?.name === "string" ? candidate.name : "UnknownError";
  const name = (KNOWN_ERROR_NAMES.has(rawName) ? rawName : "UnknownError") as SafeMicrophoneError["name"];
  const message = typeof candidate?.message === "string" ? candidate.message.slice(0, 240) : "Microphone request failed";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return {
      name,
      message,
      state: "blocked",
      actionableMessage: `Microphone access is blocked for ${hostname}. Enable Microphone in your browser's site settings, then try again.`,
    };
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return {
      name,
      message,
      state: "not-found",
      actionableMessage: "No usable microphone was found. Connect or enable a microphone, then retry.",
    };
  }
  if (name === "NotReadableError") {
    return {
      name,
      message,
      state: "error",
      actionableMessage: "The microphone is present but unavailable. Close other apps using it, check OS microphone privacy settings, then retry.",
    };
  }
  if (name === "AbortError") {
    return { name, message, state: "error", actionableMessage: "Microphone startup was interrupted. Retry microphone." };
  }
  if (name === "TypeError") {
    return { name, message, state: "error", actionableMessage: "This browser cannot start microphone capture in the current page context." };
  }
  return { name, message, state: "error", actionableMessage: "Microphone startup failed. Check browser and OS microphone settings, then retry." };
}

export async function queryMicrophonePermission(): Promise<MicrophonePermissionState> {
  if (!navigator.mediaDevices?.getUserMedia) return "unavailable";
  if (!navigator.permissions?.query) return "unsupported";
  try {
    return (await navigator.permissions.query({ name: "microphone" as PermissionName })).state;
  } catch {
    return "unsupported";
  }
}

async function requestAudio(constraint: MediaTrackConstraints | true) {
  return navigator.mediaDevices.getUserMedia({ audio: constraint, video: false });
}

export async function acquireMicrophone(preferredDeviceId: string | null): Promise<{
  stream: MediaStream;
  audioInputCount: number;
  usedPreferredDevice: boolean;
  recoveredStaleDevice: boolean;
}> {
  if (!window.isSecureContext) throw new DOMException("Microphone requires a secure context", "SecurityError");
  if (!navigator.mediaDevices?.getUserMedia) throw new TypeError("navigator.mediaDevices.getUserMedia is unavailable");

  let audioInputs: MediaDeviceInfo[] = [];
  try {
    audioInputs = (await navigator.mediaDevices.enumerateDevices()).filter((device) => device.kind === "audioinput");
  } catch {
    // Device enumeration may be restricted until the first permission grant.
  }
  const preferredExists = Boolean(preferredDeviceId && audioInputs.some((device) => device.deviceId === preferredDeviceId));
  let recoveredStaleDevice = Boolean(preferredDeviceId && audioInputs.length && !preferredExists);

  if (preferredExists && preferredDeviceId) {
    try {
      const stream = await requestAudio({
        deviceId: { exact: preferredDeviceId },
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      });
      return { stream, audioInputCount: audioInputs.length, usedPreferredDevice: true, recoveredStaleDevice };
    } catch (error) {
      if (!new Set(["NotFoundError", "OverconstrainedError"]).has((error as DOMException)?.name)) throw error;
      recoveredStaleDevice = true;
    }
  }

  try {
    const stream = await requestAudio({
      deviceId: "default",
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    });
    const refreshed = await navigator.mediaDevices.enumerateDevices().catch(() => [] as MediaDeviceInfo[]);
    return {
      stream,
      audioInputCount: refreshed.filter((device) => device.kind === "audioinput").length || audioInputs.length,
      usedPreferredDevice: false,
      recoveredStaleDevice,
    };
  } catch (error) {
    if (!new Set(["NotFoundError", "OverconstrainedError", "TypeError"]).has((error as DOMException)?.name)) throw error;
  }

  const stream = await requestAudio(true);
  const refreshed = await navigator.mediaDevices.enumerateDevices().catch(() => [] as MediaDeviceInfo[]);
  return {
    stream,
    audioInputCount: refreshed.filter((device) => device.kind === "audioinput").length || audioInputs.length,
    usedPreferredDevice: false,
    recoveredStaleDevice: true,
  };
}

