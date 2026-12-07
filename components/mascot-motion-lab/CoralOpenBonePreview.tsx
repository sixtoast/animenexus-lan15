"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OpenBoneObject3D } from "@openbone/three";

import armLeft from "../../components/mascot2d/arm-left.png";
import armRight from "../../components/mascot2d/arm-right.png";
import body from "../../components/mascot2d/body.png";
import bow from "../../components/mascot2d/bow.png";
import brows from "../../components/mascot2d/brows.png";
import eyeLeft from "../../components/mascot2d/eye-left.png";
import eyeRight from "../../components/mascot2d/eye-right.png";
import faceBase from "../../components/mascot2d/face-base.png";
import hairBack from "../../components/mascot2d/hair-back.png";
import hairFront from "../../components/mascot2d/hair-front.png";
import hoodBack from "../../components/mascot2d/hood-back.png";
import lantern from "../../components/mascot2d/lantern.png";
import legLeft from "../../components/mascot2d/leg-left.png";
import legRight from "../../components/mascot2d/leg-right.png";
import mouth from "../../components/mascot2d/mouth.png";

import layerManifest from "../../components/mascot2d/layers.json";
import {
  createCoralOpenBoneDocument,
  type CoralImageSources,
  type CoralLayerManifest,
} from "../../lib/mascot/openbone/createCoralOpenBoneDocument";

const SOURCES: CoralImageSources = {
  "leg-left": legLeft.src,
  "leg-right": legRight.src,
  "arm-left": armLeft.src,
  "arm-right": armRight.src,
  body: body.src,
  bow: bow.src,
  "hood-back": hoodBack.src,
  "hair-back": hairBack.src,
  "face-base": faceBase.src,
  brows: brows.src,
  "eye-left": eyeLeft.src,
  "eye-right": eyeRight.src,
  mouth: mouth.src,
  "hair-front": hairFront.src,
  lantern: lantern.src,
};

const CORAL_MANIFEST = layerManifest as unknown as CoralLayerManifest;
const DOCUMENT = createCoralOpenBoneDocument(SOURCES, CORAL_MANIFEST);
const ONE_SHOT_DURATIONS: Record<string, number> = { wave: 1.65, curious: 1.8 };

type Props = {
  animation: string;
  onAnimationComplete: () => void;
  onReady: () => void;
  onError: (message: string) => void;
};

function CoralRig({ animation, onAnimationComplete, onReady, onError }: Props) {
  const [instance, setInstance] = useState<OpenBoneObject3D | null>(null);
  const instanceRef = useRef<OpenBoneObject3D | null>(null);
  const size = useThree((state) => state.size);

  useEffect(() => {
    let active = true;

    OpenBoneObject3D.from(DOCUMENT, { audio: false })
      .then((next) => {
        if (!active) {
          next.dispose();
          return;
        }
        instanceRef.current = next;
        setInstance(next);
        onReady();
      })
      .catch((error: unknown) => {
        if (active) {
          onError(error instanceof Error ? error.message : "OpenBone could not load the Coral rig.");
        }
      });

    return () => {
      active = false;
      instanceRef.current?.dispose();
      instanceRef.current = null;
    };
  }, [onError, onReady]);

  useEffect(() => {
    if (!instance) return;
    const loop = animation === "idle" || animation === "walk" || animation === "sleep";
    const animationState = instance.instance.animationState;
    animationState.defaultMix = 0.24;
    animationState.setAnimation(0, animation, loop, 0.24);

    const duration = ONE_SHOT_DURATIONS[animation];
    if (!duration) return;
    const timer = window.setTimeout(onAnimationComplete, duration * 1000);
    return () => window.clearTimeout(timer);
  }, [animation, instance, onAnimationComplete]);

  useEffect(() => {
    if (!instance || size.width <= 0 || size.height <= 0) return;
    const artboard = instance.artboard;
    const scale = Math.min(
      (size.width * 0.92) / artboard.width,
      (size.height * 0.92) / artboard.height,
    );
    instance.scale.setScalar(scale);
    instance.position.set(
      -(artboard.x + artboard.width / 2) * scale,
      -(artboard.y + artboard.height / 2) * scale,
      0,
    );
  }, [instance, size.width, size.height]);

  useFrame((_, delta) => {
    instanceRef.current?.update(Math.min(delta, 0.05));
  });

  return instance ? <primitive object={instance} dispose={null} /> : null;
}

export function CoralOpenBonePreview() {
  const [animation, setAnimation] = useState("idle");
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const onReady = useMemo(() => () => setStatus("ready"), []);
  const onError = useMemo(() => (message: string) => {
    setError(message);
    setStatus("error");
  }, []);
  const onAnimationComplete = useMemo(() => () => setAnimation("idle"), []);

  const controls = [
    { id: "idle", label: "Idle" },
    { id: "walk", label: "Walk" },
    { id: "wave", label: "Wave" },
    { id: "curious", label: "Curious" },
    { id: "sleep", label: "Sleep" },
  ];

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#16121a]">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-[#faf6f1]">Lantern-ko · OpenBone rig test</p>
            <p className="text-xs text-[#b6aebc]">Original Coral PNG layers · isolated preview</p>
          </div>
          <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-[#d8cbdc]">
            {status === "ready" ? "Rig loaded" : status === "error" ? "Load failed" : "Loading rig…"}
          </span>
        </div>
        <div className="relative h-[min(68vh,620px)] min-h-[420px] w-full">
          <Canvas
            orthographic
            camera={{ position: [0, 0, 100], zoom: 1 }}
            dpr={[1, 1.5]}
            gl={{ alpha: true, antialias: true, stencil: true }}
          >
            <CoralRig
              animation={animation}
              onAnimationComplete={onAnimationComplete}
              onReady={onReady}
              onError={onError}
            />
          </Canvas>
          {status === "loading" && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-[#d8cbdc]">
              Preparing the skeletal rig…
            </div>
          )}
          {status === "error" && (
            <div className="absolute inset-x-4 bottom-4 rounded-xl border border-red-400/30 bg-red-950/80 p-3 text-sm text-red-100">
              {error}
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {controls.map((control) => (
          <button
            key={control.id}
            type="button"
            disabled={status !== "ready"}
            aria-pressed={animation === control.id}
            onClick={() => setAnimation(control.id)}
            className="rounded-full border border-white/15 px-4 py-2 text-sm text-white transition-colors hover:border-[#ffb087]/70 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40 aria-pressed:border-[#ffb087] aria-pressed:bg-[#ffb087]/15"
          >
            {control.label}
          </button>
        ))}
      </div>
      <p className="text-xs leading-5 text-muted-foreground">
        This is an isolated rigging experiment. It does not replace the live mascot or modify its behaviour engine.
        The supplied Coral mouth is a closed-smile layer, so this test does not claim lip-sync or full facial deformation.
      </p>
    </section>
  );
}
