import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

type Bone = { id: string; parent: string | null; role: string };
type RigBlueprint = {
  version: number;
  status: string;
  assetStatus: string;
  bones: Bone[];
  attachments: Array<{ id: string; bone: string; assetStatus: string }>;
  constraints: Array<{ id: string; type: string; status: string }>;
};

const rig = JSON.parse(
  readFileSync(new URL("../../components/mascot2d/coral-rig.v2.json", import.meta.url), "utf8"),
) as RigBlueprint;

test("Coral v2 blueprint has unique bones and a connected acyclic hierarchy", () => {
  const ids = new Set(rig.bones.map((bone) => bone.id));
  assert.equal(ids.size, rig.bones.length, "bone IDs must be unique");
  assert.ok(ids.has("root"));
  assert.equal(rig.bones.find((bone) => bone.id === "root")?.parent, null);

  for (const bone of rig.bones) {
    if (bone.id !== "root") {
      assert.ok(bone.parent && ids.has(bone.parent), `Missing parent for ${bone.id}`);
    }
    const visited = new Set<string>();
    let cursor: Bone | undefined = bone;
    while (cursor) {
      assert.ok(!visited.has(cursor.id), `Hierarchy cycle detected at ${cursor.id}`);
      visited.add(cursor.id);
      cursor = cursor.parent ? rig.bones.find((candidate) => candidate.id === cursor?.parent) : undefined;
    }
    assert.ok(visited.has("root"), `${bone.id} is disconnected from root`);
  }
});

test("Coral v2 blueprint defines independently articulated limbs", () => {
  for (const side of ["L", "R"]) {
    for (const id of [`shoulder_${side}`, `upperArm_${side}`, `elbow_${side}`, `forearm_${side}`, `wrist_${side}`, `hand_${side}`,
      `hip_${side}`, `thigh_${side}`, `knee_${side}`, `shin_${side}`, `ankle_${side}`, `foot_${side}`]) {
      assert.ok(rig.bones.some((bone) => bone.id === id), `Missing articulated control ${id}`);
    }
  }
});

test("Every v2 attachment references a valid bone and remains explicitly unbuilt", () => {
  const ids = new Set(rig.bones.map((bone) => bone.id));
  assert.ok(rig.attachments.length > 0);
  for (const attachment of rig.attachments) {
    assert.ok(ids.has(attachment.bone), `Attachment ${attachment.id} references missing bone`);
    assert.equal(attachment.assetStatus, "pending");
  }
  assert.equal(rig.status, "blueprint");
  assert.equal(rig.assetStatus, "pending");
});

test("IK and prop constraints are planned without claiming runtime implementation", () => {
  const ids = new Set(rig.constraints.map((constraint) => constraint.id));
  assert.ok(ids.has("left-leg-ik"));
  assert.ok(ids.has("right-leg-ik"));
  assert.ok(ids.has("left-arm-ik"));
  assert.ok(ids.has("right-arm-ik"));
  assert.ok(ids.has("lantern-hand-socket"));
  assert.ok(rig.constraints.every((constraint) => constraint.status === "planned"));
});
