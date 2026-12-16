import { beforeEach, describe, expect, it } from "vitest";
import {
  FLOATER_STAGGER_MS,
  MAX_FLOATERS,
  staggerDelayFor,
  useFloaterStore,
} from "./floaterStore";

const delta = (anchor: string, text = "+1") => ({
  anchor,
  variant: "delta" as const,
  text,
});

describe("floater store", () => {
  beforeEach(() => {
    useFloaterStore.setState({ floaters: [] });
  });

  it("staggers floaters that share an anchor by 60 ms and leaves other anchors alone", () => {
    useFloaterStore.getState().addFloaters([delta("header-xp"), delta("header-xp"), delta("header-money")]);
    const [first, second, money] = useFloaterStore.getState().floaters;

    expect(first.delayMs).toBe(0);
    expect(second.delayMs).toBe(FLOATER_STAGGER_MS);
    expect(money.delayMs).toBe(0);
  });

  it("staggers against floaters that are still alive from an earlier action", () => {
    useFloaterStore.getState().addFloaters([delta("header-energy")]);
    useFloaterStore.getState().addFloaters([delta("header-energy")]);

    expect(useFloaterStore.getState().floaters[1].delayMs).toBe(staggerDelayFor(1));
  });

  it("drops the oldest floaters beyond the cap", () => {
    const batch = Array.from({ length: MAX_FLOATERS + 3 }, (_, index) => delta("header-money", `+${index}`));
    useFloaterStore.getState().addFloaters(batch);

    const { floaters } = useFloaterStore.getState();
    expect(floaters).toHaveLength(MAX_FLOATERS);
    expect(floaters[0].text).toBe("+3");
  });

  it("removes a floater once it has finished", () => {
    useFloaterStore.getState().addFloaters([delta("header-focus"), delta("header-focus")]);
    const [first, second] = useFloaterStore.getState().floaters;

    useFloaterStore.getState().removeFloater(first.id);

    expect(useFloaterStore.getState().floaters.map((floater) => floater.id)).toEqual([second.id]);
  });
});
