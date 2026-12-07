import { composeMotionPose } from "./blend";
import { clampMotionValue, stepMotionSpring } from "./spring";
import type {
  MotionPose,
  MotionRuntimeConfig,
  MotionSpringState,
  MotionStepInput,
} from "./types";

/**
 * Project-owned, renderer-neutral motion runtime.
 * It owns only presentation values; it never reads or mutates mascot brain state.
 */
export class MascotMotionRuntime {
  private readonly config: MotionRuntimeConfig;
  private readonly state = new Map<string, MotionSpringState>();
  private disposed = false;

  constructor(config: MotionRuntimeConfig = {}) {
    this.config = config;
  }

  step(input: MotionStepInput, deltaSeconds: number): MotionPose {
    if (this.disposed) return {};

    const target = composeMotionPose(input.base, input.layers);
    const channels = new Set([...this.state.keys(), ...Object.keys(target)]);
    const output: Record<string, number> = {};

    for (const channel of channels) {
      const channelConfig = this.config[channel] ?? {};
      const goal = clampMotionValue(
        target[channel] ?? channelConfig.initial ?? 0,
        channelConfig,
      );
      const current = this.state.get(channel) ?? {
        value: clampMotionValue(channelConfig.initial ?? goal, channelConfig),
        velocity: 0,
      };
      const next = stepMotionSpring(current, goal, deltaSeconds, channelConfig);
      this.state.set(channel, next);
      output[channel] = next.value;
    }

    return output;
  }

  /** Immediately place the runtime at a known pose, e.g. on mount or reduced motion. */
  reset(pose: MotionPose = {}) {
    if (this.disposed) return;
    this.state.clear();
    for (const [channel, value] of Object.entries(pose)) {
      this.state.set(channel, {
        value: clampMotionValue(value, this.config[channel]),
        velocity: 0,
      });
    }
  }

  snapshot(): MotionPose {
    return Object.fromEntries(
      [...this.state.entries()].map(([channel, state]) => [channel, state.value]),
    );
  }

  dispose() {
    this.disposed = true;
    this.state.clear();
  }
}
