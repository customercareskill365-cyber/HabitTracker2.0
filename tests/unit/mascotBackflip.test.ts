import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFlexibleEarPaths,
  evaluateMascotBackflip,
  evaluateReducedMotionPose,
  GROUND_Y,
  solveTwoBoneIK,
  STANDING_COM_HEIGHT,
  type BackflipPhase,
} from '../../src/utils/mascotBackflip.ts';

describe('mascotBackflip kinematics and IK solver', () => {
  it('progresses chronologically through all 8 biomechanical phases', () => {
    const samplePoints = [0.03, 0.15, 0.26, 0.38, 0.52, 0.66, 0.78, 0.9];
    const observed: BackflipPhase[] = samplePoints.map((p) => evaluateMascotBackflip(p).phase);
    assert.deepEqual(observed, [
      'enter',
      'crouch',
      'launch',
      'tuck',
      'apex',
      'extend',
      'land',
      'victory',
    ]);
  });

  it('executes a complete 360-degree backward flip ending upright', () => {
    const start = evaluateMascotBackflip(0.05);
    const crouch = evaluateMascotBackflip(0.2);
    const apex = evaluateMascotBackflip(0.52);
    const land = evaluateMascotBackflip(0.75);
    const victory = evaluateMascotBackflip(0.9);

    assert.equal(start.bodyAngleDeg, 0);
    assert.ok(crouch.bodyAngleDeg > 10, `expected forward lean in crouch, got ${crouch.bodyAngleDeg}`);
    assert.ok(
      apex.bodyAngleDeg < -160 && apex.bodyAngleDeg > -245,
      `expected upside-down apex angle, got ${apex.bodyAngleDeg}`,
    );
    assert.ok(
      Math.abs(land.bodyAngleDeg + 360) <= 10,
      `expected upright touchdown near -360deg, got ${land.bodyAngleDeg}`,
    );
    assert.ok(
      Math.abs(victory.bodyAngleDeg + 360) < 0.5,
      `expected victory upright at -360deg, got ${victory.bodyAngleDeg}`,
    );
  });

  it('follows parabolic flight trajectory with crouch/landing squash and apex lift', () => {
    const stand = evaluateMascotBackflip(0.075);
    const crouch = evaluateMascotBackflip(0.21);
    const apex = evaluateMascotBackflip(0.52);
    const land = evaluateMascotBackflip(0.81);
    const victory = evaluateMascotBackflip(0.92);

    const h = (comY: number) => GROUND_Y - comY;
    assert.ok(h(stand.comY) >= STANDING_COM_HEIGHT - 2);
    assert.ok(h(crouch.comY) < 42, `crouch height too tall: ${h(crouch.comY)}`);
    assert.ok(h(apex.comY) > 175, `apex height too low: ${h(apex.comY)}`);
    assert.ok(h(land.comY) < 42, `landing squash too tall: ${h(land.comY)}`);
    assert.ok(Math.abs(h(victory.comY) - STANDING_COM_HEIGHT) < 1.5);
  });

  it('pins bunny feet flat on crouch/land/victory and flips soles to show paw beans at apex', () => {
    const crouch = evaluateMascotBackflip(0.18);
    const apex = evaluateMascotBackflip(0.52);
    const land = evaluateMascotBackflip(0.79);
    const victory = evaluateMascotBackflip(0.9);

    assert.equal(crouch.soleTilt, 0);
    assert.equal(land.soleTilt, 0);
    assert.equal(victory.soleTilt, 0);
    assert.ok(Math.abs(crouch.frontAnkle.y - (GROUND_Y - 6)) < 1);
    assert.ok(Math.abs(land.frontAnkle.y - (GROUND_Y - 6)) < 1);
    assert.ok(Math.abs(victory.backAnkle.y - (GROUND_Y - 6)) < 1);

    assert.ok(apex.soleTilt >= 0.95, `expected tilted paw sole at apex, got ${apex.soleTilt}`);
    assert.ok(apex.swooshOpacity > 0.8);
  });

  it('clamps 2-bone IK cleanly without NaN even for extreme targets', () => {
    const ik = solveTwoBoneIK(
      { x: 100, y: 100 },
      { x: 100, y: 500 },
      24,
      24,
      { x: 1, y: 0 },
    );
    assert.ok(Number.isFinite(ik.knee.x) && Number.isFinite(ik.knee.y));
    assert.ok(Number.isFinite(ik.ankle.x) && Number.isFinite(ik.ankle.y));
    assert.ok(Math.hypot(ik.ankle.x - 100, ik.ankle.y - 100) <= 48.01);
  });

  it('generates distinct curved ear geometry across different tip bends', () => {
    const up = buildFlexibleEarPaths(-10, -40, 56, -110, -28);
    const whip = buildFlexibleEarPaths(-10, -40, 56, -110, 42);
    assert.notEqual(up.outerPath, whip.outerPath);
    assert.ok(up.outerPath.startsWith('M '));
    assert.ok(whip.innerPath.startsWith('M '));
  });

  it('keeps reduced-motion celebration upright without rotation', () => {
    for (const p of [0.1, 0.5, 0.85]) {
      const pose = evaluateReducedMotionPose(p);
      assert.equal(pose.bodyAngleDeg, 0);
      assert.equal(pose.phase, 'victory');
      assert.equal(pose.soleTilt, 0);
    }
  });
});
