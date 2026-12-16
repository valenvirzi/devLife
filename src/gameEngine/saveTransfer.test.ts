import { describe, expect, it } from "vitest";
import { createInitialPersistedState } from "./initialRun";
import { PERSISTENCE_VERSION } from "./persistence";
import {
  buildSaveFilename,
  exportSaveToJson,
  parseSaveImport,
} from "./saveTransfer";

describe("saveTransfer", () => {
  it("exports a versioned JSON envelope and round-trips through parseSaveImport", () => {
    const initial = createInitialPersistedState();
    initial.player.name = "Ada";
    initial.player.level = 7;
    initial.player.money = 4250;
    initial.currentWeek = 28;
    initial.language = "es";
    initial.unlockedThemes = ["dark", "light", "monokai"];
    initial.theme = "monokai";
    initial.settings.reduceMotion = true;
    initial.settings.sfxVolume = 40;

    const json = exportSaveToJson(initial);
    const parsedEnvelope = JSON.parse(json) as {
      version: number;
      state: Record<string, unknown>;
    };
    expect(parsedEnvelope.version).toBe(PERSISTENCE_VERSION);

    const result = parseSaveImport(json);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.state.player.name).toBe("Ada");
    expect(result.state.player.level).toBe(7);
    expect(result.state.player.money).toBe(4250);
    expect(result.state.currentWeek).toBe(28);
    expect(result.state.language).toBe("es");
    expect(result.state.theme).toBe("monokai");
    expect(result.state.settings.reduceMotion).toBe(true);
    expect(result.state.settings.sfxVolume).toBe(40);
    expect(result.summary).toEqual({
      playerName: "Ada",
      week: 28,
      level: 7,
      money: 4250,
      careerHistoryCount: 0,
      unlockedThemesCount: 3,
    });
  });

  it("migrates a v1 save envelope cleanly", () => {
    const v1Payload = JSON.stringify({
      version: 1,
      state: {
        player: { name: "Grace", level: 4, money: 1500 },
        currentWeek: 12,
        language: "en",
        unlockedThemes: ["dark", "light"],
        theme: "dark",
      },
    });

    const result = parseSaveImport(v1Payload);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.state.player.name).toBe("Grace");
    expect(result.state.currentWeek).toBe(12);
    expect(result.state.settings.minigamesEnabled).toBe(true);
    expect(result.state.onboarding.skipped).toBe(false);
  });

  it("rejects empty or whitespace-only input", () => {
    expect(parseSaveImport("")).toEqual({ ok: false, error: "empty" });
    expect(parseSaveImport("   \n\t  ")).toEqual({ ok: false, error: "empty" });
  });

  it("rejects malformed JSON", () => {
    expect(parseSaveImport("{not valid json")).toEqual({
      ok: false,
      error: "invalid_json",
    });
  });

  it("rejects non-object JSON values", () => {
    expect(parseSaveImport("null")).toEqual({
      ok: false,
      error: "invalid_format",
    });
    expect(parseSaveImport("[1, 2, 3]")).toEqual({
      ok: false,
      error: "invalid_format",
    });
    expect(parseSaveImport('"hello"')).toEqual({
      ok: false,
      error: "invalid_format",
    });
  });

  it("rejects arbitrary JSON objects that are not DevLife saves", () => {
    expect(parseSaveImport(JSON.stringify({ foo: "bar" }))).toEqual({
      ok: false,
      error: "invalid_format",
    });
    expect(
      parseSaveImport(JSON.stringify({ version: 2, state: { foo: 123 } })),
    ).toEqual({
      ok: false,
      error: "invalid_format",
    });
  });

  it("rejects saves where player is corrupted into a non-object", () => {
    expect(
      parseSaveImport(
        JSON.stringify({ version: 2, state: { player: "corrupt" } }),
      ),
    ).toEqual({
      ok: false,
      error: "invalid_format",
    });
  });

  it("rejects saves from a newer unsupported persistence version", () => {
    const futureSave = JSON.stringify({
      version: PERSISTENCE_VERSION + 1,
      state: createInitialPersistedState(),
    });
    expect(parseSaveImport(futureSave)).toEqual({
      ok: false,
      error: "unsupported_version",
    });
  });

  it("sanitizes corrupted field values inside an otherwise valid save", () => {
    const dirtySave = JSON.stringify({
      version: PERSISTENCE_VERSION,
      state: {
        player: { name: "Linus", level: "bad", money: 500 },
        currentWeek: 5,
        theme: "nonexistent-theme",
        settings: { sfxVolume: 999, reduceMotion: "yes" },
      },
    });

    const result = parseSaveImport(dirtySave);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.state.player.name).toBe("Linus");
    expect(result.state.player.level).toBe(1);
    expect(result.state.player.money).toBe(500);
    expect(result.state.theme).toBe("dark");
    expect(result.state.settings.sfxVolume).toBe(100);
    expect(result.state.settings.reduceMotion).toBe(false);
  });

  it("formats export filenames with YYYY-MM-DD", () => {
    expect(buildSaveFilename(new Date(2026, 0, 5))).toBe(
      "devlife-save-2026-01-05.json",
    );
  });
});
