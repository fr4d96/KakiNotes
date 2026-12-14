import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

function fakeAudioContext() {
  const started: number[] = [];
  class FakeContext {
    state = "suspended";
    currentTime = 0;
    destination = {};
    resume = vi.fn(async () => {
      this.state = "running";
    });
    createGain() {
      return {
        gain: {
          value: 0,
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
      };
    }
    createOscillator() {
      return {
        type: "",
        frequency: { value: 0 },
        connect: vi.fn(),
        start: (at: number) => started.push(at),
        stop: vi.fn(),
      };
    }
  }
  return { FakeContext, started };
}

describe("ui-sounds", () => {
  beforeEach(() => {
    vi.resetModules();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is silent, not broken, without Web Audio", async () => {
    vi.stubGlobal("AudioContext", undefined);
    const sounds = await import("./ui-sounds");
    expect(() => sounds.playUploadCompleteSound()).not.toThrow();
    expect(() => sounds.playPublishedSound()).not.toThrow();
  });

  it("plays two notes for uploads and four for publishing", async () => {
    const { FakeContext, started } = fakeAudioContext();
    vi.stubGlobal("AudioContext", FakeContext);
    const sounds = await import("./ui-sounds");
    sounds.playUploadCompleteSound();
    expect(started).toHaveLength(2);
    sounds.playPublishedSound();
    expect(started).toHaveLength(6);
  });

  it("unlocks the context on the next tap", async () => {
    const { FakeContext } = fakeAudioContext();
    const created: Array<InstanceType<typeof FakeContext>> = [];
    vi.stubGlobal(
      "AudioContext",
      vi.fn(function () {
        const ctx = new FakeContext();
        created.push(ctx);
        return ctx;
      }),
    );
    const sounds = await import("./ui-sounds");
    sounds.primeUiSounds();
    expect(created).toHaveLength(0);
    document.dispatchEvent(new Event("pointerdown"));
    expect(created).toHaveLength(1);
    expect(created[0].resume).toHaveBeenCalled();
  });
});
