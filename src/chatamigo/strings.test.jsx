import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "vitest";
import { CHATAMIGO_STRING_LIST } from "./strings.js";

const root = dirname(fileURLToPath(import.meta.url));

function jsxFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return jsxFiles(path);
    if (!entry.name.endsWith(".jsx") || entry.name.endsWith(".test.jsx") || entry.name === "App.jsx") return [];
    return [path];
  });
}

function hardCodedUiStrings(source) {
  const textNodes = [...source.matchAll(/>\s*([^<>{}\n]+?)\s*</g)].map((match) => match[1].trim()).filter((value) => value && value !== "●" && !/^[()[\]{}:?,]+$/.test(value) && value !== ")) : (");
  const stringProps = [...source.matchAll(/\b(?:placeholder|aria-label|title|alt)\s*=\s*"([^"]+)"/g)].map((match) => match[1]);
  return [...textNodes, ...stringProps];
}

describe("ChatAmigo strings", () => {
  it("exports an enumerable grouped copy list", () => {
    assert.ok(CHATAMIGO_STRING_LIST.length > 20);
    assert.ok(CHATAMIGO_STRING_LIST.some((entry) => entry.key === "offline.retry"));
  });

  it("keeps user-facing JSX text and common string props in strings.js", () => {
    const findings = jsxFiles(root).flatMap((path) => hardCodedUiStrings(readFileSync(path, "utf8")).map((value) => `${path}: ${value}`));
    assert.deepEqual(findings, []);
  });
});
