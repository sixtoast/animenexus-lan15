import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { parseDocument, validate } from "@openbone/core";
import { OpenBoneInstance } from "@openbone/runtime";
import { createCoralOpenBoneDocument, type CoralImageSources, type CoralLayerManifest } from "../../lib/mascot/openbone/createCoralOpenBoneDocument";

const manifest = JSON.parse(
  readFileSync(new URL("../../components/mascot2d/layers.json", import.meta.url), "utf8"),
) as CoralLayerManifest;

const sources: CoralImageSources = {
  "leg-left": "/mascot/leg-left.png",
  "leg-right": "/mascot/leg-right.png",
  "arm-left": "/mascot/arm-left.png",
  "arm-right": "/mascot/arm-right.png",
  body: "/mascot/body.png",
  bow: "/mascot/bow.png",
  "hood-back": "/mascot/hood-back.png",
  "hair-back": "/mascot/hair-back.png",
  "face-base": "/mascot/face-base.png",
  brows: "/mascot/brows.png",
  "eye-left": "/mascot/eye-left.png",
  "eye-right": "/mascot/eye-right.png",
  mouth: "/mascot/mouth.png",
  "hair-front": "/mascot/hair-front.png",
  lantern: "/mascot/lantern.png",
};

test("Coral OpenBone document includes every manifest layer exactly once", () => {
  const doc = createCoralOpenBoneDocument(sources, manifest);
  assert.equal(doc.format, "openbone");
  assert.equal(doc.version, 1);
  assert.equal(doc.images.length, 15);
  assert.equal(doc.skeleton.slots.length, 15);
  assert.equal(doc.skeleton.bones.length, 17);
  assert.equal(doc.skeleton.skins.length, 1);
  assert.deepEqual(doc.animations.map((item) => item.name), [
    "idle", "wave", "curious", "sleep", "walk",
  ]);
  assert.ok(doc.skeleton.physics.length >= 2);
  assert.ok(doc.images.every((image) => image.src.startsWith("/mascot/")));
});

test("Coral hair physics stays restrained and the walk uses a balanced gait", () => {
  const doc = createCoralOpenBoneDocument(sources, manifest);
  const hairPhysics = doc.skeleton.physics.find((constraint) => constraint.id === "physics_hair_back");
  assert.ok(hairPhysics);
  assert.equal(hairPhysics.mix, 0.18);
  assert.equal(hairPhysics.rotate, 0.12);

  const idle = doc.animations.find((item) => item.name === "idle");
  assert.ok(idle);
  assert.ok(!idle.timelines.some(
    (timeline) => timeline.target === "bone" &&
      timeline.id === "bone_hair_back" &&
      timeline.property === "rotation",
  ));

  const walk = doc.animations.find((item) => item.name === "walk");
  assert.ok(walk);
  assert.ok(walk.timelines.some(
    (timeline) => timeline.target === "bone" && timeline.id === "bone_arm_left",
  ));
  for (const legId of ["bone_leg_left", "bone_leg_right"]) {
    const legRotation = walk.timelines.find(
      (timeline) => timeline.target === "bone" &&
        timeline.id === legId &&
        timeline.property === "rotation",
    );
    assert.ok(legRotation);
    assert.ok(legRotation.keys.every((key) => Math.abs(key.value) <= 3));
  }
});

test("Coral OpenBone mesh attachments use valid quad geometry and source UVs", () => {
  const doc = createCoralOpenBoneDocument(sources, manifest);
  const skin = doc.skeleton.skins[0];

  for (const slot of doc.skeleton.slots) {
    const attachment = skin.attachments[slot.id][slot.attachment!];
    assert.equal(attachment.type, "mesh");
    if (attachment.type !== "mesh") continue;
    assert.equal(attachment.vertices.length, 8);
    assert.equal(attachment.uvs.length, 8);
    assert.deepEqual(attachment.triangles, [0, 1, 2, 0, 2, 3]);
    assert.equal(attachment.hull, 4);
    assert.ok(attachment.uvs.every((value) => value >= 0 && value <= 1));
  }
});

test("Coral registration preserves source bounds, target bounds and pivots", () => {
  for (const layer of manifest.layers) {
    const [sx, sy, sw, sh] = layer.sourceRect;
    const [tx, ty, tw, th] = layer.targetRect;
    const [px, py] = layer.pivot;

    assert.ok(sx >= 0 && sy >= 0 && sw > 0 && sh > 0, layer.id);
    assert.ok(sx + sw <= manifest.canvas.width, layer.id);
    assert.ok(sy + sh <= manifest.canvas.height, layer.id);
    assert.ok(tx >= 0 && ty >= 0 && tw > 0 && th > 0, layer.id);
    assert.ok(tx + tw <= manifest.canvas.width, layer.id);
    assert.ok(ty + th <= manifest.canvas.height, layer.id);
    assert.ok(px >= tx && px <= tx + tw, layer.id);
    assert.ok(py >= ty && py <= ty + th, layer.id);
  }
});

test("Coral walk alternates compact foot lifts with opposite arm swing", () => {
  const doc = createCoralOpenBoneDocument(sources, manifest);
  const walk = doc.animations.find((item) => item.name === "walk");
  assert.ok(walk);
  assert.equal(walk.duration, 1.2);

  const timeline = (id: string, property: string) => {
    const found = walk.timelines.find(
      (item) => item.target === "bone" && item.id === id && item.property === property,
    );
    assert.ok(found, `Missing ${id} ${property} timeline`);
    return found;
  };

  const leftLift = timeline("bone_leg_left", "y");
  const rightLift = timeline("bone_leg_right", "y");
  assert.equal(leftLift.keys.find((key) => key.time === 0.3)?.value, -418);
  assert.equal(leftLift.keys.find((key) => key.time === 0.9)?.value, -430);
  assert.equal(rightLift.keys.find((key) => key.time === 0.3)?.value, -430);
  assert.equal(rightLift.keys.find((key) => key.time === 0.9)?.value, -418);

  const leftRotation = timeline("bone_leg_left", "rotation");
  const rightRotation = timeline("bone_leg_right", "rotation");
  assert.ok(leftRotation.keys.every((key) => Math.abs(key.value) <= 3));
  assert.ok(rightRotation.keys.every((key) => Math.abs(key.value) <= 3));

  const bodyLift = timeline("bone_body", "y");
  assert.ok(bodyLift.keys.every((key) => Math.abs(key.value - 886) <= 2));
  assert.ok(timeline("bone_arm_left", "rotation").keys.every((key) => Math.abs(key.value) <= 2.5));
  assert.ok(timeline("bone_arm_right", "rotation").keys.every((key) => Math.abs(key.value) <= 2.5));
});

test("Generated Coral rig passes OpenBone document validation", () => {
  const source = createCoralOpenBoneDocument(sources, manifest);
  const doc = parseDocument(new TextEncoder().encode(JSON.stringify(source)));
  assert.deepEqual(validate(doc), []);
});

test("OpenBone runtime can pose the Coral rig and sample its animations", () => {
  const source = createCoralOpenBoneDocument(sources, manifest);
  const doc = parseDocument(new TextEncoder().encode(JSON.stringify(source)));
  const instance = new OpenBoneInstance(doc);

  instance.play("idle");
  instance.advance(0.5);
  const idleDrawList = instance.drawList();
  assert.equal(idleDrawList.length, 15);

  instance.play("wave", false);
  instance.advance(0.55);
  const waveDrawList = instance.drawList();
  assert.equal(waveDrawList.length, 15);
  assert.ok(waveDrawList.every((item) => item.vertices.length > 0));

  instance.dispose();
});
