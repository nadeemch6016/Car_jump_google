import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCompassHeading,
  computeMotorOutput,
  createInitialPhysicsState,
  groundHeightAt,
  resetCarToHighway,
  sampleSurface,
  scoreStuntJump,
  STUNT_RAMPS,
  stepCarPhysics,
} from './physics';

test('HandleMotor brakes when moving forward and reverses once stopped', () => {
  const braking = computeMotorOutput(0, 1, 12.0, 1800, 3000);
  assert.equal(braking.isBraking, true);
  assert.equal(braking.isReversing, false);
  assert.equal(braking.driveForce, 0);
  assert.equal(braking.brakeForce, 3000);

  const reversing = computeMotorOutput(0, 1, 0.2, 1800, 3000);
  assert.equal(reversing.isReversing, true);
  assert.equal(reversing.isBraking, false);
  assert.equal(reversing.driveForce, -1080); // 60% of 1800
  assert.equal(reversing.brakeForce, 0);

  const driving = computeMotorOutput(1, 0, 8.0, 1800, 3000);
  assert.equal(driving.isReversing, false);
  assert.equal(driving.isBraking, false);
  assert.equal(driving.driveForce, 1800);
});

test('gas accelerates car forward and nitro drains then recharges boost', () => {
  const s = createInitialPhysicsState();
  const initialBoost = s.boost;

  for (let i = 0; i < 40; i++) {
    stepCarPhysics(s, { gas: 1, brake: 0, steer: 0, nitro: true }, 0.02);
  }
  assert.ok(s.speedKmh > 40, `Expected acceleration > 40 km/h, got ${s.speedKmh}`);
  assert.ok(s.boost < initialBoost, 'Nitro should drain while boosting with gas');
  assert.equal(s.isBoosting, true);

  const depletedBoost = s.boost;
  for (let i = 0; i < 50; i++) {
    stepCarPhysics(s, { gas: 0, brake: 0, steer: 0, nitro: false }, 0.02);
  }
  assert.ok(s.boost > depletedBoost, 'Nitro should recharge when released');
  assert.equal(s.isBoosting, false);
});

test('yellow stunt ramp elevates height smoothly and returns tilted upward normal', () => {
  const heroRamp = STUNT_RAMPS[0];
  const lowSample = sampleSurface(heroRamp.x, heroRamp.z + heroRamp.length * 0.45);
  const midSample = sampleSurface(heroRamp.x, heroRamp.z);
  const highSample = sampleSurface(heroRamp.x, heroRamp.z - heroRamp.length * 0.45);

  assert.equal(lowSample.onRamp, true);
  assert.equal(highSample.onRamp, true);
  assert.ok(lowSample.height < midSample.height);
  assert.ok(midSample.height < highSample.height);
  assert.ok(midSample.normalZ > 0.1, 'North-ascending ramp normal should tilt back (+Z)');
  assert.equal(groundHeightAt(heroRamp.x, heroRamp.z), 0);
});

test('high-speed car launches off the yellow hero ramp and scores a stunt jump on landing', () => {
  const s = createInitialPhysicsState();
  let wentAirborne = false;
  let maxY = 0;

  // Hold gas + nitro straight ahead into ramp_north_hero
  for (let i = 0; i < 240; i++) {
    stepCarPhysics(s, { gas: 1, brake: 0, steer: 0, nitro: i < 120 }, 0.02);
    if (!s.grounded && s.y > 2.2) wentAirborne = true;
    if (s.y > maxY) maxY = s.y;
  }

  assert.equal(wentAirborne, true, 'Car should launch airborne off the hero ramp');
  assert.ok(maxY > 3.2, `Expected peak height > 3.2m, got ${maxY.toFixed(2)}`);
  assert.ok(s.stuntScore > 0, 'Landing a ramp jump should award stunt points');
  assert.ok(s.bestJumpMeters >= 6, 'Best jump distance should record >= 6m');
});

test('compass heading wraps cleanly within [0, 360)', () => {
  assert.equal(Math.round(computeCompassHeading(0)), 38);
  assert.ok(computeCompassHeading(Math.PI * 2) >= 0 && computeCompassHeading(Math.PI * 2) < 360);
  assert.ok(computeCompassHeading(-Math.PI * 3) >= 0 && computeCompassHeading(-Math.PI * 3) < 360);
});

test('scoreStuntJump ignores tiny hops and scales combos cleanly', () => {
  assert.equal(scoreStuntJump(3, 0.2, 0.5, 0), null);
  const first = scoreStuntJump(25, 1.2, 3.0, 0);
  const second = scoreStuntJump(25, 1.2, 3.0, 1);
  assert.ok(first && second);
  assert.equal(first.label, 'STUNT JUMP');
  assert.equal(second.points, first.points * 2);
});

test('resetCarToHighway restores car flat on road with zero velocity', () => {
  const s = createInitialPhysicsState();
  s.x = 60;
  s.y = 8;
  s.vx = 25;
  s.grounded = false;
  resetCarToHighway(s);
  assert.equal(s.y, 0);
  assert.equal(s.vx, 0);
  assert.equal(s.grounded, true);
  assert.equal(s.speedKmh, 0);
});

test('all major tower landmarks and bridge piers have matching collision boxes', async () => {
  const { HIGHWAY_BARRIERS, WORLD_LANDMARKS } = await import('./physics');
  const hasBoxNear = (tx: number, tz: number, tol = 2.0) =>
    HIGHWAY_BARRIERS.some((b) => Math.abs(b.x - tx) <= tol && Math.abs(b.z - tz) <= tol);

  assert.ok(hasBoxNear(-28, -148), 'Water tower must have a collision box');
  assert.ok(hasBoxNear(-62, -62), 'South watchtower must have a collision box');
  assert.ok(hasBoxNear(-24, -178), 'North watchtower must have a collision box');
  assert.ok(hasBoxNear(-78, -142), 'Radio tower must have a collision box');
  assert.ok(hasBoxNear(-13.6, -120) && hasBoxNear(13.6, -120), 'Gantry bridge piers must collide');
  assert.ok(hasBoxNear(-13.6, -240) && hasBoxNear(13.6, -240), 'Apex overpass piers must collide');
  assert.ok(WORLD_LANDMARKS.length >= 6, 'Minimap landmark registry must include towers & bridges');
});
