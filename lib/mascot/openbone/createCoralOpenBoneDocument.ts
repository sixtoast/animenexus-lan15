import type { Curve, OpenBoneDocument } from "@openbone/core";
export type CoralLayerId =
  | "leg-left" | "leg-right" | "arm-left" | "arm-right" | "body" | "bow"
  | "hood-back" | "hair-back" | "face-base" | "brows" | "eye-left"
  | "eye-right" | "mouth" | "hair-front" | "lantern";

export type CoralImageSources = Record<CoralLayerId, string>;

type Point = [number, number];
type Rect = [number, number, number, number];
type Layer = {
  id: CoralLayerId;
  file: string;
  sourceRect: Rect;
  targetRect: Rect;
  pivot: Point;
  parent: string;
};
export type CoralLayerManifest = {
  canvas: { width: number; height: number };
  layers: Layer[];
};

const BODY_PIVOT: Point = [512, 650];
const HEAD_PIVOT: Point = [512, 620];
const PIVOTS: Record<string, Point> = {
  body: BODY_PIVOT,
  head: HEAD_PIVOT,
  "arm-left": [392, 690],
};

const boneId = (name: string) => `bone_${name.replaceAll("-", "_")}`;
const slotId = (name: string) => `slot_${name.replaceAll("-", "_")}`;
const imageId = (name: string) => `image_${name.replaceAll("-", "_")}`;

function localPivot(pivot: Point, parentPivot: Point): { x: number; y: number } {
  return { x: pivot[0] - parentPivot[0], y: parentPivot[1] - pivot[1] };
}

function makeBone(
  name: string,
  parent: string | null,
  position: { x: number; y: number },
  length = 0,
) {
  return {
    id: boneId(name),
    name,
    parent: parent ? boneId(parent) : null,
    length,
    x: position.x,
    y: position.y,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    shearX: 0,
    shearY: 0,
    inherit: "normal" as const,
  };
}

function makeMesh(layer: Layer, canvas: { width: number; height: number }) {
  const [sx, sy, sw, sh] = layer.sourceRect;
  const [tx, ty, tw, th] = layer.targetRect;
  const [px, py] = layer.pivot;

  const left = tx - px;
  const right = tx + tw - px;
  const top = py - ty;
  const bottom = py - ty - th;
  const u0 = sx / canvas.width;
  const u1 = (sx + sw) / canvas.width;
  const v0 = sy / canvas.height;
  const v1 = (sy + sh) / canvas.height;

  return {
    type: "mesh" as const,
    name: layer.id,
    image: imageId(layer.id),
    vertices: [left, top, right, top, right, bottom, left, bottom],
    uvs: [u0, v0, u1, v0, u1, v1, u0, v1],
    triangles: [0, 1, 2, 0, 2, 3],
    hull: 4,
    color: "#ffffff",
  };
}

function boneParent(layer: Layer): string | null {
  if (layer.id === "body") return null;
  if (layer.parent === "body") return "body";
  if (layer.parent === "head") return "head";
  if (layer.parent === "arm-left") return "arm-left";
  return "body";
}

function animation(
  name: string,
  duration: number,
  timelines: Array<{
    target: "bone";
    id: string;
    property: "x" | "y" | "rotation" | "scaleX" | "scaleY" | "shearX" | "shearY";
    keys: Array<{ time: number; value: number; curve: Curve }>;
  }>,
) {
  return {
    id: `animation_${name.replaceAll("-", "_")}`,
    name,
    duration,
    timelines,
    events: [],
  };
}

const ease: [number, number, number, number] = [0.42, 0, 0.58, 1];

export function createCoralOpenBoneDocument(
  sources: CoralImageSources,
  manifest: CoralLayerManifest,
): OpenBoneDocument {
  const canvas = manifest.canvas;
  const rootPivot: Point = [512, canvas.height];
  const drawOrder: CoralLayerId[] = [
    "leg-left", "leg-right", "body", "arm-left", "arm-right", "bow",
    "hood-back", "hair-back", "face-base", "brows", "eye-left", "eye-right",
    "mouth", "hair-front", "lantern",
  ];
  const layers = [...manifest.layers].sort(
    (a, b) => drawOrder.indexOf(a.id) - drawOrder.indexOf(b.id),
  );
  const images = layers.map((layer) => ({
    id: imageId(layer.id),
    name: layer.id,
    src: sources[layer.id as CoralLayerId],
    width: canvas.width,
    height: canvas.height,
  }));

  const bones = [
    makeBone("root", null, { x: 0, y: 0 }),
    makeBone("body", "root", localPivot(BODY_PIVOT, rootPivot), 280),
    makeBone("head", "body", localPivot(HEAD_PIVOT, BODY_PIVOT), 180),
  ];

  for (const layer of layers) {
    if (layer.id === "body") continue;
    const parent = boneParent(layer);
    const parentPivot = parent ? (PIVOTS[parent] ?? (parent === "head" ? HEAD_PIVOT : BODY_PIVOT)) : rootPivot;
    bones.push(makeBone(layer.id, parent, localPivot(layer.pivot, parentPivot)));
  }

  const slots = layers.map((layer) => ({
    id: slotId(layer.id),
    name: layer.id,
    bone: boneId(layer.id),
    color: "#ffffff",
    attachment: layer.id,
    blend: "normal" as const,
  }));

  const attachments = Object.fromEntries(
    layers.map((layer) => [slotId(layer.id), { [layer.id]: makeMesh(layer, canvas) }]),
  );

  const body = boneId("body");
  const head = boneId("head");
  const hairBack = boneId("hair-back");
  const hairFront = boneId("hair-front");
  const lantern = boneId("lantern");
  const armLeft = boneId("arm-left");
  const armRight = boneId("arm-right");
  const legLeft = boneId("leg-left");
  const legRight = boneId("leg-right");
  const eyeLeft = boneId("eye-left");
  const eyeRight = boneId("eye-right");

  const animations = [
    animation("idle", 3.2, [
      { target: "bone", id: body, property: "y", keys: [
        { time: 0, value: 886, curve: ease },
        { time: 1.6, value: 889, curve: ease },
        { time: 3.2, value: 886, curve: ease },
      ] },
      { target: "bone", id: head, property: "rotation", keys: [
        { time: 0, value: 0, curve: ease },
        { time: 1.1, value: -1.8, curve: ease },
        { time: 2.1, value: 1.2, curve: ease },
        { time: 3.2, value: 0, curve: ease },
      ] },
      { target: "bone", id: hairFront, property: "rotation", keys: [
        { time: 0, value: 0, curve: ease },
        { time: 1.6, value: -0.65, curve: ease },
        { time: 3.2, value: 0, curve: ease },
      ] },
      { target: "bone", id: lantern, property: "rotation", keys: [
        { time: 0, value: 0, curve: ease },
        { time: 1.6, value: -1.5, curve: ease },
        { time: 3.2, value: 0, curve: ease },
      ] },
      { target: "bone", id: eyeLeft, property: "scaleY", keys: [
        { time: 0, value: 1, curve: "stepped" },
        { time: 1.45, value: 0.08, curve: "stepped" },
        { time: 1.56, value: 1, curve: "stepped" },
        { time: 3.2, value: 1, curve: "stepped" },
      ] },
      { target: "bone", id: eyeRight, property: "scaleY", keys: [
        { time: 0, value: 1, curve: "stepped" },
        { time: 1.45, value: 0.08, curve: "stepped" },
        { time: 1.56, value: 1, curve: "stepped" },
        { time: 3.2, value: 1, curve: "stepped" },
      ] },
    ]),
    animation("wave", 1.65, [
      { target: "bone", id: armRight, property: "rotation", keys: [
        { time: 0, value: 0, curve: ease },
        { time: 0.32, value: 38, curve: ease },
        { time: 0.58, value: 72, curve: ease },
        { time: 0.82, value: 38, curve: ease },
        { time: 1.08, value: 72, curve: ease },
        { time: 1.34, value: 38, curve: ease },
        { time: 1.65, value: 0, curve: ease },
      ] },
      { target: "bone", id: head, property: "rotation", keys: [
        { time: 0, value: 0, curve: ease },
        { time: 0.35, value: 3, curve: ease },
        { time: 1.25, value: 3, curve: ease },
        { time: 1.65, value: 0, curve: ease },
      ] },
    ]),
    animation("curious", 1.8, [
      { target: "bone", id: head, property: "rotation", keys: [
        { time: 0, value: 0, curve: ease },
        { time: 0.32, value: -9, curve: ease },
        { time: 1.25, value: -9, curve: ease },
        { time: 1.8, value: 0, curve: ease },
      ] },
      { target: "bone", id: eyeLeft, property: "x", keys: [
        { time: 0, value: -108, curve: ease },
        { time: 0.32, value: -100, curve: ease },
        { time: 1.25, value: -100, curve: ease },
        { time: 1.8, value: -108, curve: ease },
      ] },
      { target: "bone", id: eyeRight, property: "x", keys: [
        { time: 0, value: 102, curve: ease },
        { time: 0.32, value: 110, curve: ease },
        { time: 1.25, value: 110, curve: ease },
        { time: 1.8, value: 102, curve: ease },
      ] },
    ]),
    animation("sleep", 2.4, [
      { target: "bone", id: head, property: "rotation", keys: [
        { time: 0, value: 0, curve: ease },
        { time: 0.45, value: -7, curve: ease },
        { time: 2.4, value: -7, curve: ease },
      ] },
      { target: "bone", id: eyeLeft, property: "scaleY", keys: [
        { time: 0, value: 1, curve: ease },
        { time: 0.35, value: 0.08, curve: ease },
        { time: 2.4, value: 0.08, curve: ease },
      ] },
      { target: "bone", id: eyeRight, property: "scaleY", keys: [
        { time: 0, value: 1, curve: ease },
        { time: 0.35, value: 0.08, curve: ease },
        { time: 2.4, value: 0.08, curve: ease },
      ] },
      { target: "bone", id: lantern, property: "rotation", keys: [
        { time: 0, value: 0, curve: ease },
        { time: 1.2, value: 2, curve: ease },
        { time: 2.4, value: 0, curve: ease },
      ] },
    ]),
    animation("walk", 1.2, [
      // Front-facing walk-in-place: alternating foot lifts and counter-swinging arms.
      // The legs are single PNG pieces, so keep the stride compact rather than faking knees.
      { target: "bone", id: body, property: "y", keys: [
        { time: 0, value: 886, curve: ease },
        { time: 0.3, value: 888, curve: ease },
        { time: 0.6, value: 886, curve: ease },
        { time: 0.9, value: 888, curve: ease },
        { time: 1.2, value: 886, curve: ease },
      ] },
      { target: "bone", id: body, property: "x", keys: [
        { time: 0, value: 0, curve: ease },
        { time: 0.3, value: 2.5, curve: ease },
        { time: 0.6, value: 0, curve: ease },
        { time: 0.9, value: -2.5, curve: ease },
        { time: 1.2, value: 0, curve: ease },
      ] },
      { target: "bone", id: body, property: "rotation", keys: [
        { time: 0, value: 0, curve: ease },
        { time: 0.3, value: 0.3, curve: ease },
        { time: 0.6, value: 0, curve: ease },
        { time: 0.9, value: -0.3, curve: ease },
        { time: 1.2, value: 0, curve: ease },
      ] },
      { target: "bone", id: head, property: "rotation", keys: [
        { time: 0, value: 0, curve: ease },
        { time: 0.3, value: -0.25, curve: ease },
        { time: 0.6, value: 0, curve: ease },
        { time: 0.9, value: 0.25, curve: ease },
        { time: 1.2, value: 0, curve: ease },
      ] },
      { target: "bone", id: legLeft, property: "y", keys: [
        { time: 0, value: -430, curve: ease },
        { time: 0.3, value: -418, curve: ease },
        { time: 0.6, value: -430, curve: ease },
        { time: 0.9, value: -430, curve: ease },
        { time: 1.2, value: -430, curve: ease },
      ] },
      { target: "bone", id: legLeft, property: "x", keys: [
        { time: 0, value: -82, curve: ease },
        { time: 0.3, value: -78, curve: ease },
        { time: 0.6, value: -82, curve: ease },
        { time: 0.9, value: -82, curve: ease },
        { time: 1.2, value: -82, curve: ease },
      ] },
      { target: "bone", id: legLeft, property: "rotation", keys: [
        { time: 0, value: 0, curve: ease },
        { time: 0.3, value: 3, curve: ease },
        { time: 0.6, value: 0, curve: ease },
        { time: 0.9, value: 0, curve: ease },
        { time: 1.2, value: 0, curve: ease },
      ] },
      { target: "bone", id: legRight, property: "y", keys: [
        { time: 0, value: -430, curve: ease },
        { time: 0.3, value: -430, curve: ease },
        { time: 0.6, value: -430, curve: ease },
        { time: 0.9, value: -418, curve: ease },
        { time: 1.2, value: -430, curve: ease },
      ] },
      { target: "bone", id: legRight, property: "x", keys: [
        { time: 0, value: 93, curve: ease },
        { time: 0.3, value: 93, curve: ease },
        { time: 0.6, value: 93, curve: ease },
        { time: 0.9, value: 97, curve: ease },
        { time: 1.2, value: 93, curve: ease },
      ] },
      { target: "bone", id: legRight, property: "rotation", keys: [
        { time: 0, value: 0, curve: ease },
        { time: 0.3, value: 0, curve: ease },
        { time: 0.6, value: 0, curve: ease },
        { time: 0.9, value: -3, curve: ease },
        { time: 1.2, value: 0, curve: ease },
      ] },
      { target: "bone", id: armLeft, property: "rotation", keys: [
        { time: 0, value: 0, curve: ease },
        { time: 0.3, value: 0, curve: ease },
        { time: 0.6, value: 0, curve: ease },
        { time: 0.9, value: -2.5, curve: ease },
        { time: 1.2, value: 0, curve: ease },
      ] },
      { target: "bone", id: armRight, property: "rotation", keys: [
        { time: 0, value: 0, curve: ease },
        { time: 0.3, value: 2.5, curve: ease },
        { time: 0.6, value: 0, curve: ease },
        { time: 0.9, value: 0, curve: ease },
        { time: 1.2, value: 0, curve: ease },
      ] },
      { target: "bone", id: lantern, property: "rotation", keys: [
        { time: 0, value: 0, curve: ease },
        { time: 0.3, value: -0.5, curve: ease },
        { time: 0.6, value: 0, curve: ease },
        { time: 0.9, value: 0.5, curve: ease },
        { time: 1.2, value: 0, curve: ease },
      ] },
    ]),
  ];

  const physics = [
    {
      id: "physics_hair_back",
      name: "Hair back follow-through",
      bone: hairBack,
      x: 0,
      y: 0,
      rotate: 0.12,
      scaleX: 0,
      inertia: 0.58,
      strength: 38,
      damping: 11,
      mass: 1,
      gravity: 0,
      wind: 0,
      mix: 0.18,
      fps: 60,
    },
    {
      id: "physics_lantern",
      name: "Lantern follow-through",
      bone: lantern,
      x: 0,
      y: 0,
      rotate: 0.8,
      scaleX: 0,
      inertia: 0.76,
      strength: 28,
      damping: 7,
      mass: 1.15,
      gravity: 0,
      wind: 0,
      mix: 0.65,
      fps: 60,
    },
  ];

  return {
    format: "openbone",
    version: 1,
    name: "Lantern-ko Coral Motion Lab",
    width: canvas.width,
    height: canvas.height,
    originX: 512,
    originY: canvas.height,
    background: null,
    fps: 60,
    images,
    skeleton: {
      bones,
      slots,
      skins: [{ id: "skin_default", name: "default", attachments }],
      ik: [],
      transform: [],
      path: [],
      physics,
    },
    events: [],
    animations,
    stateMachines: [],
    scripts: [],
  };
}
