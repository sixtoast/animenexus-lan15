"use client";

/**
 * SceneAtmosphere — when an anime is in focus (detail page / modal),
 * sample its cover and tint the entire shell so the UI feels like
 * the world of that show. Clears on unmount / route leave.
 */

import { useEffect, useRef } from "react";
import {
  applyScenePalette,
  extractScenePalette,
  type ScenePalette,
} from "@/lib/scene-palette";

type Props = {
  imageUrl?: string | null;
  /** Optional stable key (anime id) to avoid redundant work */
  sceneKey?: string | number;
  /** Soft intensity 0–1; default 1 */
  intensity?: number;
};

export function SceneAtmosphere({
  imageUrl,
  sceneKey,
  intensity = 1,
}: Props) {
  const lastKey = useRef<string>("");
  const applied = useRef<ScenePalette | null>(null);

  useEffect(() => {
    let cancelled = false;
    const key = `${sceneKey ?? ""}|${imageUrl ?? ""}`;

    if (!imageUrl) {
      applyScenePalette(null);
      lastKey.current = "";
      applied.current = null;
      return;
    }

    if (key === lastKey.current && applied.current) {
      applyScenePalette(applied.current);
      return;
    }

    lastKey.current = key;

    (async () => {
      const palette = await extractScenePalette(imageUrl);
      if (cancelled) return;

      // Scale glow/soft by intensity without losing the accent identity
      const scaled: ScenePalette = {
        ...palette,
        accentSoft: palette.accentSoft.replace(
          /[\d.]+\)$/,
          `${(0.14 * intensity).toFixed(3)})`,
        ),
        accentGlow: palette.accentGlow.replace(
          /[\d.]+\)$/,
          `${(0.38 * intensity).toFixed(3)})`,
        ),
        wash: palette.wash.replace(
          /[\d.]+\)$/,
          `${(0.11 * intensity).toFixed(3)})`,
        ),
      };

      applied.current = scaled;
      applyScenePalette(scaled);
    })();

    return () => {
      cancelled = true;
      applyScenePalette(null);
      applied.current = null;
    };
  }, [imageUrl, sceneKey, intensity]);

  return null;
}
