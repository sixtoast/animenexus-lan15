import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { parseDocument } from "@openbone/core";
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
