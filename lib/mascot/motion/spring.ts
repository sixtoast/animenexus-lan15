import type { MotionChannelConfig, MotionSpringState } from "./types";

const MAX_FRAME_DELTA = 0.05;
const MAX_SUBSTEP = 1 / 120;

export function clampMotionValue(value: number, config: MotionChannelConfig = {}) {
  const min = config.min ?? Number.NEGATIVE_INFINITY;
  const max = config.max ?? Number.POSITIVE_INFINITY;
  return Math.max(min, Math.min(max, Number.isFinite(value) ? value : 0));
}

/**
 * Stable, deterministic damped spring integration.
 * Delta is capped and subdivided so background-tab resumes cannot inject a huge impulse.
 */
export function stepMotionSpring(
  state: MotionSpringState,
  target: number,
  deltaSeconds: number,
  config: MotionChannelConfig = {},
): MotionSpringState {
  if (!Number.isFinite(target) || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
    return { value: clampMotionValue(state.value, config), velocity: 0 };
  }

  const stiffness = Math.max(0, config.stiffness ?? 180);
  const damping = Math.max(0, config.damping ?? 24);
  const mass = Math.max(0.001, config.mass ?? 1);
  const total = Math.min(deltaSeconds, MAX_FRAME_DELTA);
  const steps = Math.max(1, Math.ceil(total / MAX_SUBSTEP));
  const dt = total / steps;
  let value = Number.isFinite(state.value) ? state.value : target;
  let velocity = Number.isFinite(state.velocity) ? state.velocity : 0;

  for (let index = 0; index < steps; index += 1) {
    const acceleration = (stiffness * (target - value) - damping * velocity) / mass;
    velocity += acceleration * dt;
    value += velocity * dt;
    value = clampMotionValue(value, config);
  }

  return { value, velocity };
}
