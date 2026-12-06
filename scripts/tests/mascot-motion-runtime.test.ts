import assert from "node:assert/strict";
import test from "node:test";
import {
  composeMotionPose,
  MascotMotionRuntime,
  stepMotionSpring,
} from "../../lib/mascot/motion/index";

test("motion layers compose by priority with stable ordering", () => {
  const pose = composeMotionPose(
    { headTilt: 0.2, lanternSwing: 0 },
    [
      { id: "emotion", priority: 10, weight: 0.5, mode: "add", values: { headTilt: 0.2 } },
      { id: "gaze", priority: 20, weight: 1, mode: "replace", values: { headTilt: 0.8 } },
      { id: "secondary", priority: 30, weight: 0.5, mode: "add", values: { lanternSwing: 0.4 } },
    ],
  );

  assert.equal(pose.headTilt, 0.8);
  assert.equal(pose.lanternSwing, 0.2);
});

test("motion spring remains finite and bounded after a suspended frame", () => {
  const next = stepMotionSpring(
    { value: 0, velocity: 0 },
    1,
    4,
    { stiffness: 180, damping: 24, min: -0.5, max: 0.5 },
  );

  assert.ok(Number.isFinite(next.value));
  assert.ok(Number.isFinite(next.velocity));
  assert.ok(next.value <= 0.5 && next.value >= -0.5);
});

test("runtime smooths a pose and can reset deterministically", () => {
  const runtime = new MascotMotionRuntime({
    headTilt: { initial: 0, min: -1, max: 1, stiffness: 180, damping: 24 },
  });

  const first = runtime.step({ base: { headTilt: 1 } }, 1 / 60);
  const second = runtime.step({ base: { headTilt: 1 } }, 1 / 60);
  assert.ok(first.headTilt > 0);
  assert.ok(second.headTilt > first.headTilt);
  assert.ok(second.headTilt < 1);

  runtime.reset({ headTilt: -0.25 });
  assert.equal(runtime.snapshot().headTilt, -0.25);
  runtime.dispose();
  assert.deepEqual(runtime.step({ base: { headTilt: 1 } }, 1 / 60), {});
});

test("missing channels settle towards their configured rest pose", () => {
  const runtime = new MascotMotionRuntime({
    lanternSwing: { initial: 0, min: -1, max: 1, stiffness: 180, damping: 24 },
  });

  runtime.step({ base: { lanternSwing: 0.8 } }, 1 / 60);
  const released = runtime.step({ base: {} }, 1 / 60);
  assert.ok(released.lanternSwing < 0.8);
});
