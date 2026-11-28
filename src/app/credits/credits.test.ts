import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { credits } from "./credits";

// The iPhone 13 photos were made for Circle, so nobody else needs crediting for them.
const OWN = new Set(["/seed/418203-1.webp", "/seed/418203-2.webp"]);

describe("photo credits", () => {
  it("points at files that exist", () => {
    for (const { file } of credits) expect(existsSync(`public${file}`), file).toBe(true);
  });

  it("covers every seed photo", () => {
    const credited = new Set(credits.map(({ file }) => file));
    const photos = readdirSync("public/seed")
      .filter((name) => !name.endsWith("-thumb.webp"))
      .map((name) => `/seed/${name}`)
      .filter((file) => !OWN.has(file));
    expect(photos.filter((file) => !credited.has(file))).toEqual([]);
  });
});
