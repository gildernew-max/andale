import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(process.cwd());

describe("ChatAmigo PWA shell", () => {
  it("ships a standalone manifest with ChatAmigo-only entry points and icons", () => {
    const manifest = JSON.parse(readFileSync(join(root, "public/manifest.webmanifest"), "utf8"));
    expect(manifest.name).toBe("ChatAmigo");
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toContain("chatamigo.html");
    expect(manifest.scope).toContain("chatamigo.html");
    expect(manifest.icons).toEqual(expect.arrayContaining([expect.objectContaining({ sizes: "192x192", type: "image/png" }), expect.objectContaining({ sizes: "512x512", type: "image/png" })]));
    expect(existsSync(join(root, "public/icons/chatamigo-192.png"))).toBe(true);
    expect(existsSync(join(root, "public/icons/chatamigo-512.png"))).toBe(true);
  });

  it("has a ChatAmigo-scoped worker and leaves the Ándale worker lock untouched", () => {
    const worker = readFileSync(join(root, "public/chatamigo-sw.js"), "utf8");
    const registration = readFileSync(join(root, "src/chatamigo/pwa/register.js"), "utf8");
    expect(worker).toContain("chatamigo-shell-v1");
    expect(registration).toContain("chatamigo-sw.js");
    expect(registration).toContain("chatamigo.html");
    expect(registration).not.toContain(["navigator.serviceWorker", "register"].join("."));
    expect(existsSync(join(root, "public/sw.js"))).toBe(false);
    expect(existsSync(join(root, "sw.js"))).toBe(false);
  });
});
