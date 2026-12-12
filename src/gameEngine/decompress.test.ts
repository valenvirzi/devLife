import { describe, expect, it } from "vitest";
import { createInitialRunState } from "./initialRun";
import {
  DECOMPRESS_ENERGY_COST,
  DECOMPRESS_FOCUS_GAIN,
  decompress,
} from "./decompress";

describe("decompress", () => {
  it("spends 25 Energy to restore +15 Focus without mutating input state", () => {
    const state = createInitialRunState();
    state.player.currentEnergy = 80;
    state.player.currentFocus = 50;

    expect(DECOMPRESS_ENERGY_COST).toBe(25);
    expect(DECOMPRESS_FOCUS_GAIN).toBe(15);

    const result = decompress(state);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.energySpent).toBe(25);
    expect(result.focusGained).toBe(15);
    expect(result.state.player.currentEnergy).toBe(55);
    expect(result.state.player.currentFocus).toBe(65);

    // Original state unchanged
    expect(state.player.currentEnergy).toBe(80);
    expect(state.player.currentFocus).toBe(50);
  });

  it("clamps restored Focus to focusMax and reports the actual delta gained", () => {
    const state = createInitialRunState();
    state.player.currentEnergy = 60;
    state.player.currentFocus = 92;
    state.player.focusMax = 100;

    const result = decompress(state);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.energySpent).toBe(25);
    expect(result.focusGained).toBe(8);
    expect(result.state.player.currentEnergy).toBe(35);
    expect(result.state.player.currentFocus).toBe(100);
  });

  it("allows escaping 0 Focus with exact 25 Energy and $0 cash", () => {
    const state = createInitialRunState();
    state.player.money = 0;
    state.player.currentEnergy = 25;
    state.player.currentFocus = 0;

    const result = decompress(state);

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.energySpent).toBe(25);
    expect(result.focusGained).toBe(15);
    expect(result.state.player.currentEnergy).toBe(0);
    expect(result.state.player.currentFocus).toBe(15);
    expect(result.state.player.money).toBe(0);
  });

  it("returns focus_already_full when Focus is already at max", () => {
    const state = createInitialRunState();
    state.player.currentEnergy = 100;
    state.player.currentFocus = 100;
    state.player.focusMax = 100;

    const result = decompress(state);

    expect(result).toEqual({
      ok: false,
      error: "focus_already_full",
    });
  });

  it("returns insufficient_energy when Energy is below 25", () => {
    const state = createInitialRunState();
    state.player.currentEnergy = 24;
    state.player.currentFocus = 40;

    const result = decompress(state);

    expect(result).toEqual({
      ok: false,
      error: "insufficient_energy",
    });
  });
});
