import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACHIEVEMENTS,
  CAR_MODELS,
  MAP_THEMES,
  STAGES,
  computeAiTargetSpeed,
  formatDistanceLabel,
  getCarModelDef,
  getMapThemeDef,
  getNextStageRef,
  getStageDef,
} from './gameCatalog.ts';

test('catalog defines exactly 4 car models, 3 maps, 9 stages, and 7 achievements', () => {
  assert.equal(CAR_MODELS.length, 4);
  assert.equal(MAP_THEMES.length, 3);
  assert.equal(STAGES.length, 9);
  assert.equal(ACHIEVEMENTS.length, 7);
});

test('getNextStageRef advances through stages and wraps across maps', () => {
  assert.deepEqual(getNextStageRef('sunset', 1), { mapId: 'sunset', stageNumber: 2 });
  assert.deepEqual(getNextStageRef('sunset', 3), { mapId: 'canyon', stageNumber: 1 });
  assert.deepEqual(getNextStageRef('cyber', 3), { mapId: 'sunset', stageNumber: 1 });
});

test('computeAiTargetSpeed rubber-bands smoothly within safe limits', () => {
  const behind = computeAiTargetSpeed(32, 100, 200, 0);
  const ahead = computeAiTargetSpeed(32, 200, 100, 0);
  assert.ok(behind > ahead, 'AI should speed up slightly when trailing behind the player');
  assert.ok(behind <= 58 && ahead >= 16, 'AI speed stays bounded');
});

test('lookup helpers fall back cleanly and format distance neatly', () => {
  assert.equal(getCarModelDef('hyper').name, 'Hyper Wedge');
  assert.equal(getMapThemeDef('cyber').name, 'Cyber Night');
  assert.equal(getStageDef('canyon', 2).aiCount, 2);
  assert.equal(formatDistanceLabel(420), '420m');
  assert.equal(formatDistanceLabel(1250), '1.25 km');
});
