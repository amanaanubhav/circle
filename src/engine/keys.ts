const reservedKeys = new Set(["constructor", "prototype"]);

export function keyFrom(label: string, taken: Set<string>): string {
  let base = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  if (!/^[a-z]/.test(base)) base = `field_${base}`.replace(/_$/, "");
  base = base.slice(0, 36).replace(/_$/, "");
  let key = base;
  for (let n = 2; taken.has(key) || reservedKeys.has(key); n++) key = `${base}_${n}`;
  return key;
}
