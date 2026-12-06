/** Renderer-neutral motion contracts. No React or Three.js dependencies. */
export type MotionPose = Readonly<Record<string, number>>;
export type MotionBlendMode = "replace" | "add" | "multiply";

export type MotionLayer = {
  id: string;
  priority: number;
  weight: number;
  mode: MotionBlendMode;
  values: MotionPose;
};

export type MotionChannelConfig = {
  initial?: number;
  min?: number;
  max?: number;
  stiffness?: number;
  damping?: number;
  mass?: number;
};

export type MotionRuntimeConfig = Readonly<
  Record<string, MotionChannelConfig>
>;

export type MotionStepInput = {
  /** The primary pose supplied by the selected action/clip. */
  base: MotionPose;
  /** Additive emotion, gaze, speech, interaction and secondary-motion layers. */
  layers?: readonly MotionLayer[];
};

export type MotionSpringState = {
  value: number;
  velocity: number;
};
