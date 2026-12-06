import type { MotionLayer, MotionPose } from "./types";

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const finite = (value: number) => Number.isFinite(value) ? value : 0;

/** Compose pose layers in ascending priority; higher-priority layers apply last. */
export function composeMotionPose(
  base: MotionPose,
  layers: readonly MotionLayer[] = [],
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const [channel, value] of Object.entries(base)) {
    result[channel] = finite(value);
  }

  const ordered = layers
    .filter((layer) => Number.isFinite(layer.priority) && Number.isFinite(layer.weight))
    .slice()
    .sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));

  for (const layer of ordered) {
    const weight = clamp01(layer.weight);
    if (weight === 0) continue;

    for (const [channel, rawValue] of Object.entries(layer.values)) {
      const value = finite(rawValue);
      const current = result[channel] ?? 0;

      switch (layer.mode) {
        case "add":
          result[channel] = current + value * weight;
          break;
        case "multiply":
          result[channel] = current * (1 + (value - 1) * weight);
          break;
        case "replace":
          result[channel] = current + (value - current) * weight;
          break;
      }
    }
  }

  return result;
}
