import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const assetDirectory = new URL("../../components/mascot2d/", import.meta.url);
const directoryPath = new URL(assetDirectory).pathname;
const manifest = JSON.parse(
  readFileSync(new URL("../../components/mascot2d/layers.json", import.meta.url), "utf8"),
) as {
  canvas: { width: number; height: number };
  layers: Array<{ id: string; file: string; sourceRect: number[]; targetRect: number[]; pivot: number[] }>;
};

test("every legacy Coral manifest layer resolves to a real PNG asset", () => {
  assert.equal(manifest.layers.length, 15);
  for (const layer of manifest.layers) {
    const filePath = join(directoryPath, layer.file);
    assert.ok(existsSync(filePath), `Missing source art for ${layer.id}: ${layer.file}`);
    assert.ok(statSync(filePath).size > 8, `Empty source art for ${layer.id}`);
  }
});

test("all legacy Coral PNGs have the registered logical canvas dimensions", () => {
  for (const layer of manifest.layers) {
    const filePath = join(directoryPath, layer.file);
    const bytes = readFileSync(filePath);
    assert.deepEqual(
      [...bytes.subarray(0, 8)],
      [137, 80, 78, 71, 13, 10, 26, 10],
      `${layer.id} is not a PNG file`,
    );
    assert.equal(bytes.toString("ascii", 12, 16), "IHDR", `${layer.id} has no PNG IHDR`);
    assert.equal(bytes.readUInt32BE(16), manifest.canvas.width, `${layer.id} width mismatch`);
    assert.equal(bytes.readUInt32BE(20), manifest.canvas.height, `${layer.id} height mismatch`);
  }
});

test("legacy source and target rectangles stay within the logical canvas", () => {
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
