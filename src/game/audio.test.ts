import test from 'node:test';
import assert from 'node:assert/strict';
import { computeAudioMix } from './audio';

test('computeAudioMix silences all channels when inactive', () => {
  const mix = computeAudioMix({
    active: false,
    speedKmh: 160,
    gas: 1,
    boosting: true,
    drifting: true,
    grounded: true,
  });
  assert.equal(mix.engineGain, 0);
  assert.equal(mix.nitroGain, 0);
  assert.equal(mix.tireGain, 0);
  assert.equal(mix.windGain, 0);
});

test('engine pitch, filter cutoff, and wind rush scale dynamically with speed and gear', () => {
  const slow = computeAudioMix({
    active: true,
    speedKmh: 20,
    gas: 0.8,
    boosting: false,
    drifting: false,
    grounded: true,
  });
  const fast = computeAudioMix({
    active: true,
    speedKmh: 185,
    gas: 1.0,
    boosting: true,
    drifting: false,
    grounded: true,
  });

  assert.equal(slow.gear, 1);
  assert.equal(fast.gear, 4);
  assert.ok(fast.engineFreq > slow.engineFreq, 'Higher RPM/throttle must raise engine frequency');
  assert.ok(fast.engineFilterHz > slow.engineFilterHz, 'Filter cutoff must open at higher speed & nitro');
  assert.equal(slow.windGain, 0, 'Wind rush should stay quiet at low city speeds');
  assert.ok(fast.windGain > 0.08, 'Wind rush should fade in strongly at highway speeds');
  assert.equal(fast.nitroGain, 0.24);
});

test('tire screech only triggers when grounded and exceeding drift threshold', () => {
  const straightBrake = computeAudioMix({
    active: true,
    speedKmh: 30,
    gas: 0,
    boosting: false,
    drifting: false,
    grounded: true,
    steerAngleRad: 0.01,
    lateralSpeedMps: 0.2,
  });
  assert.equal(straightBrake.tireGain, 0);

  const driftSlide = computeAudioMix({
    active: true,
    speedKmh: 110,
    gas: 0.8,
    boosting: false,
    drifting: false,
    grounded: true,
    steerAngleRad: 0.34,
    lateralSpeedMps: 5.5,
  });
  assert.ok(driftSlide.tireGain > 0.05, 'Hard steer + lateral slip must trigger tire screech');

  const airborne = computeAudioMix({
    active: true,
    speedKmh: 140,
    gas: 1,
    boosting: false,
    drifting: true,
    grounded: false,
    steerAngleRad: 0.4,
    lateralSpeedMps: 6.0,
  });
  assert.equal(airborne.tireGain, 0, 'No tire screech while airborne');
});
