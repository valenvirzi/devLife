import { afterEach, describe, expect, it, vi } from "vitest";

type Listener = (event: unknown) => void;

/** A fake window that records listeners, so the unlock path can be driven by hand. */
function fakeWindow() {
  const listeners = new Map<string, Set<Listener>>();
  const contexts: Array<{ state: string; resume: () => Promise<void> }> = [];
  class FakeAudioContext {
    state = "suspended";
    constructor() {
      contexts.push(this);
    }
    resume() {
      this.state = "running";
      return Promise.resolve();
    }
  }
  const win = {
    AudioContext: FakeAudioContext,
    addEventListener: (type: string, listener: Listener) => {
      let set = listeners.get(type);
      if (!set) {
        set = new Set();
        listeners.set(type, set);
      }
      set.add(listener);
    },
    removeEventListener: (type: string, listener: Listener) => {
      listeners.get(type)?.delete(listener);
    },
  };
  const fire = (type: string) => {
    for (const listener of [...(listeners.get(type) ?? [])]) listener({ type });
  };
  const listenerCount = () =>
    [...listeners.values()].reduce((sum, set) => sum + set.size, 0);
  return { win, contexts, fire, listenerCount };
}

async function loadFreshModule() {
  vi.resetModules();
  return import("./audioContext");
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("audio unlock", () => {
  it("creates no AudioContext before the first user gesture", async () => {
    const { win, contexts } = fakeWindow();
    vi.stubGlobal("window", win);
    const audio = await loadFreshModule();
    audio.installFirstGestureUnlock(win);
    expect(contexts).toHaveLength(0);
    expect(audio.isAudioUnlocked()).toBe(false);
    expect(audio.getAudioContext()).toBeNull();
  });

  it("creates and resumes the context on the first gesture, then detaches", async () => {
    const fake = fakeWindow();
    vi.stubGlobal("window", fake.win);
    const audio = await loadFreshModule();
    audio.installFirstGestureUnlock(fake.win);
    expect(fake.listenerCount()).toBe(3);

    fake.fire("pointerdown");

    expect(fake.contexts).toHaveLength(1);
    expect(fake.contexts[0].state).toBe("running");
    expect(audio.isAudioUnlocked()).toBe(true);
    expect(audio.getAudioContext()).not.toBeNull();
    expect(fake.listenerCount()).toBe(0);
  });

  it("does nothing and throws nothing when Web Audio is missing", async () => {
    const win = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("window", win);
    const audio = await loadFreshModule();
    expect(() => audio.installFirstGestureUnlock(win)).not.toThrow();
    const listener = win.addEventListener.mock.calls[0]?.[1] as Listener;
    expect(() => listener({ type: "keydown" })).not.toThrow();
    expect(audio.isAudioUnlocked()).toBe(false);
  });

  it("can be disposed before the gesture", async () => {
    const fake = fakeWindow();
    vi.stubGlobal("window", fake.win);
    const audio = await loadFreshModule();
    const dispose = audio.installFirstGestureUnlock(fake.win);
    dispose();
    fake.fire("touchend");
    expect(fake.contexts).toHaveLength(0);
  });
});
