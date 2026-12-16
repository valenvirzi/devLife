import { beforeEach, describe, expect, it } from "vitest";
import { useCelebrationStore } from "./celebrationStore";
import type { RevealInput } from "./celebrationMap";

const reveal = (title: string): RevealInput => ({
  icon: "hired",
  title,
  details: [],
  confetti: false,
  actions: [],
});

describe("celebration store", () => {
  beforeEach(() => {
    useCelebrationStore.setState({ reveals: [], bursts: [], flights: [] });
  });

  it("queues reveals oldest first and dismisses by id", () => {
    const store = useCelebrationStore.getState();
    store.enqueueReveal(reveal("first"));
    store.enqueueReveal(reveal("second"));

    const [first, second] = useCelebrationStore.getState().reveals;
    expect(first.title).toBe("first");
    expect(second.title).toBe("second");
    expect(first.id).not.toBe(second.id);

    useCelebrationStore.getState().dismissReveal(first.id);
    expect(useCelebrationStore.getState().reveals.map((item) => item.title)).toEqual(["second"]);
  });

  it("tracks bursts and flights until they are removed", () => {
    useCelebrationStore.getState().addBurst({ kind: "levelUp", anchor: "header-xp" });
    useCelebrationStore.getState().addFlight({
      label: "Deep Reserves",
      anchor: "header-perks",
      from: { x: 10, y: 20 },
    });

    const { bursts, flights } = useCelebrationStore.getState();
    useCelebrationStore.getState().removeBurst(bursts[0].id);
    useCelebrationStore.getState().removeFlight(flights[0].id);

    expect(useCelebrationStore.getState().bursts).toHaveLength(0);
    expect(useCelebrationStore.getState().flights).toHaveLength(0);
  });
});
