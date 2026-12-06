"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Anime } from "@/lib/types";
import { useHomePersonalizedPool } from "@/lib/use-home-personalized-pool";

type Props = { candidates: Anime[] };

const positions = [
  { x: "9%", y: "19%" }, { x: "78%", y: "14%" }, { x: "2%", y: "51%" },
  { x: "82%", y: "50%" }, { x: "17%", y: "76%" }, { x: "69%", y: "78%" }, { x: "50%", y: "4%" },
];

function connectionPoints(index: number) {
  const angle = (index / 7) * Math.PI * 2;
  return [
    "50",
    "50",
    (50 + Math.cos(angle) * 38).toFixed(2),
    (50 + Math.sin(angle) * 34).toFixed(2),
  ];
}

function sharedDNA(current: Anime, other: Anime) {
  const currentTags = new Set([current.genre, ...current.tags].filter(Boolean).map((tag) => tag.toLowerCase()));
  const shared = [other.genre, ...other.tags]
    .filter(Boolean)
    .filter((tag, index, all) => all.indexOf(tag) === index)
    .filter((tag) => currentTags.has(tag.toLowerCase()))
    .slice(0, 2);
  return shared.length ? shared.join(" · ") : other.genre || "ADJACENT WORLD";
}

export function NexusWorlds({ candidates }: Props) {
  const { surprise, ready, entries } = useHomePersonalizedPool(candidates, 140);
  // Discovery Field deliberately consumes the same ranked Surprise Me stream.
  const worlds = (surprise.length ? surprise : candidates).slice(0, 7);
  const worldKey = worlds.map((anime) => anime.id).join("|");
  const [active, setActive] = useState<number | null>(null);
  const [armed, setArmed] = useState<number | null>(null);
  const [secret, setSecret] = useState(false);
  const [entered, setEntered] = useState(false);
  const fieldRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setEntered(true);
        observer.disconnect();
      }
    }, { threshold: 0.18 });
    observer.observe(field);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!entered) return;
    const field = fieldRef.current;
    if (!field) return;

    const nodes = Array.from(field.querySelectorAll<HTMLElement>(".nexus-world-node"));
    if (!nodes.length) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.matchMedia("(max-width: 700px)").matches;
    const lineupDuration = mobile ? 1050 : 1200;
    const travelDuration = mobile ? 1500 : 1750;
    const orbitDuration = mobile ? 30000 : 36000;
    const delayStep = mobile ? 70 : 90;
    const lineupGap = mobile ? 4 : 12;
    const started = performance.now();

    type NodeGeometry = {
      node: HTMLElement;
      index: number;
      baseX: number;
      baseY: number;
      width: number;
      height: number;
      lineX: number;
      lineY: number;
      phase: number;
    };

    let geometry: NodeGeometry[] = [];
    let centreX = 0;
    let centreY = 0;
    let radiusX = 0;
    let radiusY = 0;
    let lineupScale = 1;
    let raf = 0;
    let visible = true;
    let disposed = false;

    const ease = (t: number) => 1 - Math.pow(1 - t, 3);

    const measure = () => {
      const width = field.clientWidth;
      const height = field.clientHeight;
      if (!width || !height) return;

      centreX = width / 2;
      centreY = height / 2;

      const measured = nodes.map((node, index) => {
        const nodeWidth = node.offsetWidth;
        const nodeHeight = node.offsetHeight;
        const topCentred = node.classList.contains("nexus-world-node--7");

        // offsetLeft/Top are layout coordinates, unaffected by the animated child.
        // The seventh card has a deliberate translateX(-50%) anchor offset.
        const baseX = node.offsetLeft + nodeWidth / 2 - (topCentred ? nodeWidth / 2 : 0);
        const baseY = node.offsetTop + nodeHeight / 2;

        return {
          node,
          index,
          baseX,
          baseY,
          width: nodeWidth,
          height: nodeHeight,
          lineX: 0,
          lineY: centreY * (mobile ? 0.5 : 0.48),
          phase: (index / nodes.length) * Math.PI * 2,
        };
      });

      const maxHalfWidth = Math.max(...measured.map((item) => item.width / 2));
      const maxHalfHeight = Math.max(...measured.map((item) => item.height / 2));
      const core = field.querySelector<HTMLElement>(".nexus-world-core");
      const coreWidth = core?.offsetWidth ?? (mobile ? 124 : 280);
      const coreHeight = core?.offsetHeight ?? (mobile ? 124 : 280);
      const edgePadding = mobile ? 12 : 22;
      const coreGap = mobile ? 10 : 24;

      const maxRadiusX = Math.max(0, width / 2 - maxHalfWidth - edgePadding);
      const maxRadiusY = Math.max(0, height / 2 - maxHalfHeight - edgePadding);
      const minRadiusX = coreWidth / 2 + maxHalfWidth + coreGap;
      const minRadiusY = coreHeight / 2 + maxHalfHeight + coreGap;

      // All cards use one shared ellipse. The CSS compact-card layout at tablet
      // and phone widths keeps the minimum clearances feasible.
      radiusX = Math.min(maxRadiusX, Math.max(minRadiusX, width * (mobile ? 0.36 : 0.35)));
      radiusY = Math.min(maxRadiusY, Math.max(minRadiusY, height * (mobile ? 0.31 : 0.34)));

      // Build a genuine, evenly spaced horizontal lineup without overlapping cards.
      const availableLineWidth = Math.max(0, width - (mobile ? 24 : 48));
      const naturalLineWidth = measured.reduce((sum, item) => sum + item.width, 0);
      lineupScale = Math.min(
        mobile ? 0.66 : 0.84,
        Math.max(0.35, (availableLineWidth - lineupGap * (measured.length - 1)) / Math.max(1, naturalLineWidth)),
      );
      const totalLineWidth = naturalLineWidth * lineupScale + lineupGap * (measured.length - 1);
      let cursor = (width - totalLineWidth) / 2;

      geometry = measured.map((item) => {
        const lineX = cursor + (item.width * lineupScale) / 2;
        cursor += item.width * lineupScale + lineupGap;
        return { ...item, lineX };
      });

      // Keep the SVG spokes attached to the same orbital coordinates as the cards.
      const lines = field.querySelectorAll<SVGLineElement>(".nexus-world-connections line");
      geometry.forEach(({ phase }, index) => {
        const line = lines[index];
        if (!line) return;
        line.setAttribute("x1", "50");
        line.setAttribute("y1", "50");
        line.setAttribute("x2", (50 + Math.cos(phase) * (radiusX / width) * 100).toFixed(2));
        line.setAttribute("y2", (50 + Math.sin(phase) * (radiusY / height) * 100).toFixed(2));
      });
    };

    geometry = [];
    measure();

    geometry.forEach(({ node }) => {
      const motion = node.querySelector<HTMLElement>(".nexus-world-node-motion");
      const orbit = node.querySelector<HTMLElement>(".nexus-world-node-orbit-motion");
      if (motion) {
        motion.style.animation = "none";
        motion.style.opacity = "1";
        motion.style.transform = "none";
      }
      if (orbit) {
        orbit.style.animation = "none";
        orbit.style.transform = "translate3d(0,0,0) scale(1) rotateY(0deg) rotateZ(0deg)";
      }
    });

    const tick = (now: number) => {
      if (disposed) return;
      const elapsed = now - started;

      geometry.forEach(({ node, index, baseX, baseY, lineX, lineY, phase }) => {
        const orbit = node.querySelector<HTMLElement>(".nexus-world-node-orbit-motion");
        if (!orbit) return;

        const local = Math.max(0, elapsed - index * delayStep);
        let x = lineX - baseX;
        let y = lineY - baseY;
        let rotationY = 0;
        let rotationZ = 0;
        let scale = lineupScale;
        let depth = 0.5;

        if (local >= lineupDuration) {
          const travelT = Math.min(1, (local - lineupDuration) / travelDuration);
          const p = ease(travelT);
          const targetX = centreX + Math.cos(phase) * radiusX - baseX;
          const targetY = centreY + Math.sin(phase) * radiusY - baseY;

          x = lineX - baseX + (targetX - (lineX - baseX)) * p;
          y = lineY - baseY + (targetY - (lineY - baseY)) * p;
          rotationY = (index % 2 === 0 ? 1 : -1) * 360 * (1 - p);
          rotationZ = (index % 2 === 0 ? -1 : 1) * (22 * (1 - p) + Math.cos(phase) * 2.2 * p);
          scale = lineupScale + (0.92 - lineupScale) * p;

          if (travelT >= 1) {
            const orbitT = Math.max(0, local - lineupDuration - travelDuration) / orbitDuration;
            const angle = phase + orbitT * Math.PI * 2;
            x = centreX + Math.cos(angle) * radiusX - baseX;
            y = centreY + Math.sin(angle) * radiusY - baseY;
            depth = (Math.sin(angle) + 1) / 2;
            scale = 0.90 + depth * 0.12;
            rotationY = 0;
            rotationZ = Math.cos(angle) * 2.2;
            node.style.zIndex = String(20 + Math.round(depth * 20));
          }
        } else {
          node.style.zIndex = String(40 + index);
        }

        orbit.style.transform =
          `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${scale.toFixed(3)}) rotateY(${rotationY.toFixed(2)}deg) rotateZ(${rotationZ.toFixed(2)}deg)`;
      });

      if (visible && !document.hidden) {
        raf = window.requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    if (reduceMotion) {
      geometry.forEach(({ node, baseX, baseY, phase }) => {
        const orbit = node.querySelector<HTMLElement>(".nexus-world-node-orbit-motion");
        if (!orbit) return;
        orbit.style.transform = `translate3d(${(centreX + Math.cos(phase) * radiusX - baseX).toFixed(2)}px,${(centreY + Math.sin(phase) * radiusY - baseY).toFixed(2)}px,0) scale(1) rotateY(0deg) rotateZ(0deg)`;
      });
      return;
    }

    const resizeObserver = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => measure())
      : null;
    resizeObserver?.observe(field);
    window.addEventListener("resize", measure, { passive: true });

    const visibilityObserver = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([entry]) => {
          visible = Boolean(entry?.isIntersecting);
          if (visible && !document.hidden && raf === 0) {
            raf = window.requestAnimationFrame(tick);
          }
        }, { threshold: 0 })
      : null;
    visibilityObserver?.observe(field);

    const handleVisibility = () => {
      if (!document.hidden && visible && raf === 0) {
        raf = window.requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    raf = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      if (raf) window.cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      visibilityObserver?.disconnect();
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [entered, worldKey]);

  if (!worlds.length) return null;

  const activeAnime = active === null ? null : worlds[active];
  const signalDNA = activeAnime ? [activeAnime.genre, ...activeAnime.tags].filter(Boolean).slice(0, 3).join(" · ") : "";
  const activeRelated = active === null
    ? []
    : worlds
        .map((anime, index) => ({ anime, index, dna: sharedDNA(activeAnime!, anime) }))
        .filter(({ index }) => index !== active)
        .slice(0, 3);

  return (
    <div
      ref={fieldRef}
      className={"nexus-world-map" + (entered ? " is-entered" : "") + (active !== null ? " has-active" : "") + (secret ? " has-secret" : "")}
      onMouseMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty("--world-x", ((event.clientX - rect.left) / rect.width - 0.5) * 7 + "px");
        event.currentTarget.style.setProperty("--world-y", ((event.clientY - rect.top) / rect.height - 0.5) * 7 + "px");
      }}
      onMouseLeave={(event) => {
        event.currentTarget.style.setProperty("--world-x", "0px");
        event.currentTarget.style.setProperty("--world-y", "0px");
        setActive(null);
        setArmed(null);
      }}
    >
      <div className="nexus-world-grid" aria-hidden />
      <div className="nexus-world-scanline" aria-hidden />
      <div className="nexus-world-crosshair" aria-hidden />
      <svg className="nexus-world-connections" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {worlds.map((anime, index) => {
          const [x1, y1, x2, y2] = connectionPoints(index);
          return <line key={anime.id} x1={x1} y1={y1} x2={x2} y2={y2} className={active === index ? "is-active" : ""} />;
        })}
      </svg>

      <div className="nexus-world-core">
        <div className="nexus-world-core-ring" aria-hidden />
        <span>DISCOVERY FIELD · {String(worlds.length).padStart(2, "0")}</span>
        <strong>{secret ? <>Stray<br /><em>signal.</em></> : <>Worlds<br /><em>nearby.</em></>}</strong>
        <small>
          {activeAnime
            ? "Signal locked. Follow the thread."
            : secret
              ? "An unindexed route appeared inside the field."
              : "Adjacent titles detected around your current taste vector."}
        </small>
        <div className="nexus-world-core-status"><i /> {activeAnime ? "TRACKING" : secret ? "UNMAPPED" : "SCANNING"}</div>
        {activeAnime ? <span className="nexus-world-core-active">{activeAnime.title}</span> : null}
      </div>

      {activeAnime ? (
        <div className="nexus-world-readout" aria-live="polite">
          <span>SIGNAL {String((active ?? 0) + 1).padStart(2, "0")} / LOCKED</span>
          <strong>{activeAnime.title}</strong>
          <small>SIGNAL DNA · {signalDNA || "ADJACENT WORLD"}</small>
          <div className="nexus-world-readout-links">
            {activeRelated.map(({ anime, index, dna }) => (
              <button key={anime.id} type="button" onClick={() => setActive(index)}>
                <b>{anime.title}</b><i>{dna}</i>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="nexus-world-field-note nexus-world-field-note--tl">{ready && entries.length >= 2 ? "SURPRISE FIELD / PERSONAL" : "SURPRISE FIELD / DISCOVERY"}</div>
      <button
        type="button"
        className="nexus-world-field-note nexus-world-field-note--br nexus-world-secret-trigger"
        onClick={() => setSecret((value) => !value)}
        aria-label="Reveal hidden discovery signal"
      >
        {secret ? "RETURN TO FIELD" : "SELECT A SIGNAL · FIND THE STRAY"}
      </button>

      {worlds.map((anime, index) => {
        const position = positions[index];
        const isActive = active === index;
        const isArmed = armed === index;
        return (
          <Link
            key={anime.id}
            href={"/anime/" + anime.id}
            className={"nexus-world-node nexus-world-node--" + (index + 1) + (isActive ? " is-active" : "") + (isArmed ? " is-armed" : "")}
            style={{ "--node-x": position.x, "--node-y": position.y } as React.CSSProperties}
            onMouseEnter={() => { setActive(index); setArmed(index); }}
            onFocus={() => { setActive(index); setArmed(index); }}
            onBlur={() => { setArmed(null); }}
            onClick={(event) => {
              if (armed !== index) {
                event.preventDefault();
                setArmed(index);
                setActive(index);
              }
            }}
            aria-label={"Explore " + anime.title}
          >
            <span className="nexus-world-node-motion">
              <span className="nexus-world-node-orbit-motion">
              <span className="nexus-world-node-art">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={anime.image} alt="" loading="lazy" />
                <b>{String(index + 1).padStart(2, "0")}</b>
                <span className="nexus-world-node-lock">{isActive ? "LOCKED" : "SIGNAL"}</span>
              </span>
              <span className="nexus-world-node-copy">
                <small>{anime.genre || "ADJACENT WORLD"}</small>
                <strong>{anime.title}</strong>
                <i>{anime.year || "—"} · ★ {anime.score > 0 ? anime.score.toFixed(1) : "—"}</i>
              </span>
              </span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
