/**
 * Scene Palette — extract a restrained cinematic palette from anime cover art.
 * Drives adaptive UI atmosphere when an anime is focused (detail / modal).
 * Client-only; never blocks render.
 */

export type ScenePalette = {
  accent: string;
  accentRgb: string;
  accentSoft: string;
  accentGlow: string;
  wash: string;
  deep: string;
  deepRgb: string;
  textGlow: string;
  warmth: number; // 0–1
  luminance: number; // 0–1 of accent
};

const FALLBACK: ScenePalette = {
  accent: "#ffb087",
  accentRgb: "255, 176, 135",
  accentSoft: "rgba(255, 176, 135, 0.14)",
  accentGlow: "rgba(255, 176, 135, 0.36)",
  wash: "rgba(255, 176, 135, 0.10)",
  deep: "#0c0a0f",
  deepRgb: "12, 10, 15",
  textGlow: "rgba(255, 220, 190, 0.55)",
  warmth: 0.62,
  luminance: 0.72,
};

type RGB = [number, number, number];

function clamp(n: number, a = 0, b = 255) {
  return Math.max(a, Math.min(b, n));
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map((v) => clamp(Math.round(v)).toString(16).padStart(2, "0"))
      .join("")
  );
}

function luminance([r, g, b]: RGB): number {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function saturation([r, g, b]: RGB): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === 0) return 0;
  return (max - min) / max;
}

function warmthScore([r, g, b]: RGB): number {
  // Higher when red/yellow dominate over blue
  return clamp((r * 0.55 + g * 0.35 - b * 0.45 + 80) / 200, 0, 1);
}

/** Quantize and pick a vivid-but-usable dominant color from image data. */
function dominantFromImageData(data: Uint8ClampedArray, step = 8): RGB {
  const buckets = new Map<string, { count: number; r: number; g: number; b: number }>();

  for (let i = 0; i < data.length; i += 4 * step) {
    const a = data[i + 3];
    if (a < 180) continue;
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    // Skip near-black / near-white (posters often have letterbox)
    const lum = luminance([r, g, b]);
    if (lum < 0.08 || lum > 0.92) continue;

    // Mild boost of saturation for stronger scene identity
    const avg = (r + g + b) / 3;
    r = clamp(avg + (r - avg) * 1.15);
    g = clamp(avg + (g - avg) * 1.15);
    b = clamp(avg + (b - avg) * 1.15);

    // Quantize
    const qr = Math.round(r / 24) * 24;
    const qg = Math.round(g / 24) * 24;
    const qb = Math.round(b / 24) * 24;
    const key = `${qr},${qg},${qb}`;
    const prev = buckets.get(key);
    if (prev) {
      prev.count += 1;
      prev.r += r;
      prev.g += g;
      prev.b += b;
    } else {
      buckets.set(key, { count: 1, r, g, b });
    }
  }

  let best: { score: number; rgb: RGB } | null = null;
  for (const v of buckets.values()) {
    const rgb: RGB = [v.r / v.count, v.g / v.count, v.b / v.count];
    const sat = saturation(rgb);
    const lum = luminance(rgb);
    // Prefer saturated mid-tones; weight by frequency
    const score = v.count * (0.35 + sat * 1.4) * (1 - Math.abs(lum - 0.45) * 0.8);
    if (!best || score > best.score) best = { score, rgb };
  }

  if (!best) return [255, 176, 135];
  return [
    clamp(best.rgb[0]),
    clamp(best.rgb[1]),
    clamp(best.rgb[2]),
  ];
}

function buildPalette(rgb: RGB): ScenePalette {
  const [r, g, b] = rgb.map((v) => Math.round(v)) as RGB;
  const lum = luminance([r, g, b]);
  const warm = warmthScore([r, g, b]);

  // Pull accent slightly toward usable mid brightness for UI chrome
  const lift = lum < 0.35 ? 0.22 : lum > 0.78 ? -0.12 : 0;
  const ar = clamp(r + 255 * lift);
  const ag = clamp(g + 255 * lift);
  const ab = clamp(b + 255 * lift);

  // Deep background tinted by the scene (very subtle)
  const deepR = clamp(8 + ar * 0.04);
  const deepG = clamp(6 + ag * 0.035);
  const deepB = clamp(10 + ab * 0.05);

  return {
    accent: rgbToHex(ar, ag, ab),
    accentRgb: `${Math.round(ar)}, ${Math.round(ag)}, ${Math.round(ab)}`,
    accentSoft: `rgba(${Math.round(ar)}, ${Math.round(ag)}, ${Math.round(ab)}, 0.14)`,
    accentGlow: `rgba(${Math.round(ar)}, ${Math.round(ag)}, ${Math.round(ab)}, 0.38)`,
    wash: `rgba(${Math.round(ar)}, ${Math.round(ag)}, ${Math.round(ab)}, 0.11)`,
    deep: rgbToHex(deepR, deepG, deepB),
    deepRgb: `${Math.round(deepR)}, ${Math.round(deepG)}, ${Math.round(deepB)}`,
    textGlow: `rgba(${Math.round(Math.min(255, ar + 40))}, ${Math.round(Math.min(255, ag + 30))}, ${Math.round(Math.min(255, ab + 20))}, 0.5)`,
    warmth: warm,
    luminance: luminance([ar, ag, ab]),
  };
}

const cache = new Map<string, ScenePalette>();

/**
 * Extract a scene palette from an image URL.
 * Uses canvas sampling; respects CORS via crossOrigin anonymous.
 * Returns FALLBACK on any failure.
 */
export async function extractScenePalette(
  imageUrl: string | null | undefined,
): Promise<ScenePalette> {
  if (!imageUrl || typeof window === "undefined") return FALLBACK;
  const cached = cache.get(imageUrl);
  if (cached) return cached;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const done = (p: ScenePalette) => {
      cache.set(imageUrl, p);
      resolve(p);
    };

    img.onload = () => {
      try {
        const size = 64;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          done(FALLBACK);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        const rgb = dominantFromImageData(data, 4);
        done(buildPalette(rgb));
      } catch {
        done(FALLBACK);
      }
    };
    img.onerror = () => done(FALLBACK);
    img.src = imageUrl;
  });
}

export function applyScenePalette(palette: ScenePalette | null) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (!palette) {
    root.removeAttribute("data-scene-active");
    [
      "--scene-accent",
      "--scene-accent-rgb",
      "--scene-accent-soft",
      "--scene-accent-glow",
      "--scene-wash",
      "--scene-deep",
      "--scene-deep-rgb",
      "--scene-text-glow",
      "--scene-warmth",
      "--scene-luminance",
    ].forEach((k) => root.style.removeProperty(k));
    return;
  }

  root.setAttribute("data-scene-active", "true");
  root.style.setProperty("--scene-accent", palette.accent);
  root.style.setProperty("--scene-accent-rgb", palette.accentRgb);
  root.style.setProperty("--scene-accent-soft", palette.accentSoft);
  root.style.setProperty("--scene-accent-glow", palette.accentGlow);
  root.style.setProperty("--scene-wash", palette.wash);
  root.style.setProperty("--scene-deep", palette.deep);
  root.style.setProperty("--scene-deep-rgb", palette.deepRgb);
  root.style.setProperty("--scene-text-glow", palette.textGlow);
  root.style.setProperty("--scene-warmth", palette.warmth.toFixed(3));
  root.style.setProperty("--scene-luminance", palette.luminance.toFixed(3));
}

export { FALLBACK as SCENE_PALETTE_FALLBACK };
