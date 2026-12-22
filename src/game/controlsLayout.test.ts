import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONTROL_BUTTON_IDS,
  LAYOUT_BOUNDS,
  applyControlPreset,
  clampControlButton,
  getDefaultControlLayout,
  mirrorLayoutHorizontally,
  moveButtonByNormalizedDelta,
  sanitizeControlLayout,
  snapNormalized,
} from './controlsLayout.ts';

test('getDefaultControlLayout keeps all 5 buttons inside safe bounds', () => {
  for (const [w, h] of [
    [390, 844],
    [1440, 900],
  ]) {
    const layout = getDefaultControlLayout(w, h, false);
    for (const id of CONTROL_BUTTON_IDS) {
      const btn = layout[id];
      assert.ok(btn.x >= LAYOUT_BOUNDS.minX && btn.x <= LAYOUT_BOUNDS.maxX, `${id}.x in bounds`);
      assert.ok(btn.y >= LAYOUT_BOUNDS.minY && btn.y <= LAYOUT_BOUNDS.maxY, `${id}.y in bounds`);
      assert.ok(btn.scale >= LAYOUT_BOUNDS.minScale && btn.scale <= LAYOUT_BOUNDS.maxScale);
      assert.ok(btn.opacity >= LAYOUT_BOUNDS.minOpacity && btn.opacity <= LAYOUT_BOUNDS.maxOpacity);
    }
  }
});

test('claw preset places nitro and rev/brake higher for 4-finger play', () => {
  const claw = applyControlPreset('claw', 390, 844);
  assert.ok(claw.nitro.y < 0.5, 'nitro should be in upper zone on claw layout');
  assert.ok(claw.rev.y < 0.5, 'rev/brake should be in upper zone on claw layout');
  assert.ok(claw.gas.y > 0.7, 'gas should remain in lower thumb zone');
  assert.ok(claw.left.y > 0.7 && claw.right.y > 0.7, 'steering stays in lower zone');
});

test('mirrorLayoutHorizontally swaps left/right steering and gas sides', () => {
  const base = getDefaultControlLayout(1280, 720, false);
  const mirrored = mirrorLayoutHorizontally(base);
  assert.ok(mirrored.left.x > 0.5 && mirrored.right.x > 0.5);
  assert.ok(mirrored.left.x < mirrored.right.x, 'left arrow stays to the left of right arrow');
  assert.ok(mirrored.gas.x < 0.5);
  assert.ok(mirrored.rev.x < 0.5);
});

test('clampControlButton & moveButtonByNormalizedDelta enforce viewport limits', () => {
  const fallback = { x: 0.5, y: 0.5, scale: 1.0, opacity: 0.9 };
  const clamped = clampControlButton({ x: -5, y: 9, scale: 3, opacity: -1 }, fallback);
  assert.equal(clamped.x, LAYOUT_BOUNDS.minX);
  assert.equal(clamped.y, LAYOUT_BOUNDS.maxY);
  assert.equal(clamped.scale, LAYOUT_BOUNDS.maxScale);
  assert.equal(clamped.opacity, LAYOUT_BOUNDS.minOpacity);

  const moved = moveButtonByNormalizedDelta(fallback, 0.031, -0.029, true);
  assert.ok(Math.abs(moved.x - snapNormalized(0.531, 0.02)) < 1e-9);
  assert.ok(Math.abs(moved.y - snapNormalized(0.471, 0.02)) < 1e-9);
});

test('sanitizeControlLayout handles invalid input and clamps partial saves', () => {
  assert.equal(sanitizeControlLayout(null), null);
  assert.equal(sanitizeControlLayout('bad'), null);
  const partial = sanitizeControlLayout({
    gas: { x: 0.25, y: 0.75, scale: 1.4, opacity: 0.6 },
  });
  assert.ok(partial !== null);
  assert.equal(partial!.gas.x, 0.25);
  assert.equal(partial!.gas.y, 0.75);
  assert.equal(partial!.gas.scale, 1.4);
  assert.equal(partial!.gas.opacity, 0.6);
  assert.ok(partial!.left.x >= LAYOUT_BOUNDS.minX);
});
