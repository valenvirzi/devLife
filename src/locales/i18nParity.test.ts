import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const LOCALES_DIR = join(process.cwd(), "src", "locales");

function collectLeafKeys(
  value: unknown,
  prefix = "",
): Array<{ key: string; value: string }> {
  if (typeof value === "string") {
    return [{ key: prefix, value }];
  }
  if (!value || typeof value !== "object") return [];

  return Object.entries(value).flatMap(([key, child]) =>
    collectLeafKeys(
      child,
      prefix ? `${prefix}.${key}` : key,
    ),
  );
}

function getInterpolationVariables(value: string): string[] {
  return Array.from(value.matchAll(/\{\{([^{}]+)\}\}/g), (match) =>
    match[1].trim(),
  ).sort();
}

describe("locale parity", () => {
  it("has matching English and Spanish keys and interpolation variables", () => {
    const enDir = join(LOCALES_DIR, "en");
    const esDir = join(LOCALES_DIR, "es");
    const enNamespaces = readdirSync(enDir).filter((file) =>
      file.endsWith(".json"),
    );
    const esNamespaces = readdirSync(esDir).filter((file) =>
      file.endsWith(".json"),
    );

    expect(esNamespaces.sort()).toEqual(enNamespaces.sort());

    for (const namespaceFile of enNamespaces) {
      const namespace = namespaceFile.replace(/\.json$/, "");
      const enJson = JSON.parse(
        readFileSync(join(enDir, namespaceFile), "utf8"),
      ) as unknown;
      const esJson = JSON.parse(
        readFileSync(join(esDir, namespaceFile), "utf8"),
      ) as unknown;
      const enEntries = collectLeafKeys(enJson);
      const esEntries = collectLeafKeys(esJson);
      const enKeys = new Map(enEntries.map((entry) => [entry.key, entry.value]));
      const esKeys = new Map(esEntries.map((entry) => [entry.key, entry.value]));

      expect([...esKeys.keys()].sort()).toEqual([...enKeys.keys()].sort());

      for (const [key, enValue] of enKeys) {
        const esValue = esKeys.get(key);
        if (esValue === undefined) continue;
        expect(
          getInterpolationVariables(esValue),
          `${namespace}.${key}`,
        ).toEqual(getInterpolationVariables(enValue));
      }
    }
  });
});
