/**
 * Two short confirmation sounds, synthesized with the Web Audio API so there
 * is no audio file to fetch, cache or ship (and no dependency):
 *
 * - playUploadCompleteSound(): every photo in a picked batch was added.
 * - playPublishedSound(): a story just went live.
 *
 * iOS Safari only lets a page make sound from an AudioContext that was
 * created or resumed inside a user gesture. Both moments fire well after the
 * tap that started them (an upload batch can take a minute), so
 * primeUiSounds() unlocks the context on the next tap / key press instead.
 * Call it from any component that will later play a sound. Web Audio also
 * follows the iPhone's silent switch, which is the polite default here.
 *
 * Everything is best-effort: no Web Audio (jsdom, old browsers), a context
 * that never unlocked, or any thrown error means silence, never a failure.
 */

type Note = {
  /** Frequency in Hz. */
  freq: number;
  /** Start, in seconds after the sound begins. */
  at: number;
  /** Length in seconds, including the fade-out. */
  dur: number;
};

type AudioContextCtor = new () => AudioContext;

let context: AudioContext | null = null;
let primed = false;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (context) return context;
  const Ctor: AudioContextCtor | undefined =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: AudioContextCtor })
      .webkitAudioContext;
  if (!Ctor) return null;
  try {
    context = new Ctor();
  } catch {
    return null;
  }
  return context;
}

const UNLOCK_EVENTS = ["pointerdown", "touchend", "keydown"] as const;

function unlock() {
  const ctx = getContext();
  if (ctx && ctx.state !== "running") void ctx.resume().catch(() => {});
  if (ctx?.state === "running") {
    for (const type of UNLOCK_EVENTS) {
      document.removeEventListener(type, unlock, true);
    }
  }
}

/** Unlock audio on the next user gesture. Safe to call any number of times. */
export function primeUiSounds() {
  if (primed || typeof document === "undefined") return;
  primed = true;
  for (const type of UNLOCK_EVENTS) {
    document.addEventListener(type, unlock, { capture: true, passive: true });
  }
}

function playNotes(notes: Note[], volume: number) {
  const ctx = getContext();
  if (!ctx) return;
  try {
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
    const start = ctx.currentTime + 0.02;
    const master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
    for (const { freq, at, dur } of notes) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      // Quick attack, exponential decay: a soft bell rather than a beep.
      env.gain.setValueAtTime(0.0001, start + at);
      env.gain.exponentialRampToValueAtTime(1, start + at + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, start + at + dur);
      osc.connect(env);
      env.connect(master);
      osc.start(start + at);
      osc.stop(start + at + dur + 0.05);
    }
  } catch {
    // Sound is a nicety; never let it break the flow that triggered it.
  }
}

/** A light two-note rise (E5 -> A5): all photos in the batch are in. */
export function playUploadCompleteSound() {
  playNotes(
    [
      { freq: 659.25, at: 0, dur: 0.22 },
      { freq: 880, at: 0.09, dur: 0.32 },
    ],
    0.18,
  );
}

/** A brighter four-note arpeggio (C5 E5 G5 C6): the story is live. */
export function playPublishedSound() {
  playNotes(
    [
      { freq: 523.25, at: 0, dur: 0.3 },
      { freq: 659.25, at: 0.08, dur: 0.3 },
      { freq: 783.99, at: 0.16, dur: 0.34 },
      { freq: 1046.5, at: 0.26, dur: 0.6 },
    ],
    0.2,
  );
}
