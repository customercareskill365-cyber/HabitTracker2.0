export type BackflipPhase =
  | 'enter'
  | 'crouch'
  | 'launch'
  | 'tuck'
  | 'apex'
  | 'extend'
  | 'land'
  | 'victory';

export interface Vec2 {
  x: number;
  y: number;
}

export interface TwoBoneIKResult {
  knee: Vec2;
  ankle: Vec2;
}

export interface EarGeometry {
  outerPath: string;
  innerPath: string;
  tip: Vec2;
}

export interface MascotPose {
  phase: BackflipPhase;
  progress: number;
  opacity: number;
  /** World-space pelvis / center-of-mass origin */
  comX: number;
  comY: number;
  /** Whole-body rotation in degrees (negative = backward CCW flip) */
  bodyAngleDeg: number;
  /** Squash & stretch applied around pelvis origin */
  squashX: number;
  squashY: number;
  /** Head pitch relative to torso in degrees */
  headPitchDeg: number;
  /** Subtle 2.5D horizontal & vertical parallax offset for facial features */
  faceTurnX: number;
  faceTurnY: number;
  /** Mouth openness 0..1 */
  mouthOpen: number;
  /** 0 = flat grounded profile foot, 1 = tilted sole showing pink paw pads */
  soleTilt: number;
  /** Ground foot angle in degrees when planted/lifting */
  frontFootAngleDeg: number;
  backFootAngleDeg: number;
  /** World-space hip, knee, and ankle coordinates */
  frontHip: Vec2;
  frontKnee: Vec2;
  frontAnkle: Vec2;
  backHip: Vec2;
  backKnee: Vec2;
  backAnkle: Vec2;
  /** World-space shoulder, elbow, and paw coordinates */
  frontShoulder: Vec2;
  frontElbow: Vec2;
  frontPaw: Vec2;
  backShoulder: Vec2;
  backElbow: Vec2;
  backPaw: Vec2;
  /** World-space head pivot (torso-attached neck) and flexible ear paths in head-local coords */
  headPivot: Vec2;
  frontEar: EarGeometry;
  backEar: EarGeometry;
  /** Tail wag offset in degrees */
  tailAngleDeg: number;
  /** Visual motion FX */
  swooshOpacity: number;
  swooshAngleDeg: number;
  takeoffPuffProgress: number;
  landingPuffProgress: number;
  victorySparkProgress: number;
  /** Ground shadow scale & opacity */
  shadowScaleX: number;
  shadowOpacity: number;
}

export const MASCOT_DURATION_MS = 1480;
export const MASCOT_REDUCED_DURATION_MS = 760;

export const STAGE_WIDTH = 320;
export const STAGE_HEIGHT = 380;
export const STAGE_CX = 160;
export const GROUND_Y = 318;
export const STANDING_COM_HEIGHT = 50;

const THIGH_LEN = 26;
const SHIN_LEN = 26;
const UPPER_ARM_LEN = 18;
const FOREARM_LEN = 18;

const FOOT_SOLE_THICKNESS = 6;
const FRONT_GROUND_ANKLE_X = STAGE_CX - 10;
const BACK_GROUND_ANKLE_X = STAGE_CX + 18;
const GROUND_ANKLE_Y = GROUND_Y - FOOT_SOLE_THICKNESS;

const FRONT_HIP_LOCAL: Vec2 = { x: -11, y: 5 };
const BACK_HIP_LOCAL: Vec2 = { x: 11, y: 3 };
const FRONT_SHOULDER_LOCAL: Vec2 = { x: -19, y: -23 };
const BACK_SHOULDER_LOCAL: Vec2 = { x: 19, y: -24 };
const HEAD_PIVOT_LOCAL: Vec2 = { x: 2, y: -33 };

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - (1 - c) ** 3;
}

function easeInQuad(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c;
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function localToWorld(
  originX: number,
  originY: number,
  angleDeg: number,
  squashX: number,
  squashY: number,
  pt: Vec2,
): Vec2 {
  const sx = pt.x * squashX;
  const sy = pt.y * squashY;
  const r = degToRad(angleDeg);
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  return {
    x: originX + sx * cos - sy * sin,
    y: originY + sx * sin + sy * cos,
  };
}

/**
 * Analytical 2-bone law-of-cosines IK solver choosing the bend direction aligned
 * most closely with `preferForwardVec` so knees/elbows never invert mid-flip.
 */
export function solveTwoBoneIK(
  root: Vec2,
  target: Vec2,
  len1: number,
  len2: number,
  preferForwardVec: Vec2,
): TwoBoneIKResult {
  const rawDx = target.x - root.x;
  const rawDy = target.y - root.y;
  const rawDist = Math.hypot(rawDx, rawDy);

  const minReach = Math.abs(len1 - len2) + 2;
  const maxReach = len1 + len2 - 0.5;
  const dist = clamp(rawDist, minReach, maxReach);

  let ux = 0;
  let uy = 1;
  if (rawDist > 1e-4) {
    ux = rawDx / rawDist;
    uy = rawDy / rawDist;
  }

  const clampedTarget: Vec2 = {
    x: root.x + ux * dist,
    y: root.y + uy * dist,
  };

  const a = clamp((len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist), -len1, len1);
  const hSq = Math.max(0, len1 * len1 - a * a);
  const h = Math.sqrt(hSq);

  const midX = root.x + ux * a;
  const midY = root.y + uy * a;

  const perpAX = -uy;
  const perpAY = ux;
  const dotA = perpAX * preferForwardVec.x + perpAY * preferForwardVec.y;
  const sign = dotA >= 0 ? 1 : -1;

  return {
    knee: {
      x: midX + sign * perpAX * h,
      y: midY + sign * perpAY * h,
    },
    ankle: clampedTarget,
  };
}

/**
 * Builds crisp rounded comic spoon-ear SVG paths (charcoal outer silhouette + pink inner lining)
 * driven by base orientation and follow-through tip bend in degrees.
 */
export function buildFlexibleEarPaths(
  rootX: number,
  rootY: number,
  length: number,
  baseAngleDeg: number,
  tipBendDeg: number,
): EarGeometry {
  const a0 = degToRad(baseAngleDeg);
  const a1 = degToRad(baseAngleDeg + tipBendDeg * 0.45);
  const a2 = degToRad(baseAngleDeg + tipBendDeg);

  const p0: Vec2 = { x: rootX, y: rootY };
  const p1: Vec2 = {
    x: rootX + Math.cos(a0) * length * 0.36,
    y: rootY + Math.sin(a0) * length * 0.36,
  };
  const p2: Vec2 = {
    x: p1.x + Math.cos(a1) * length * 0.34,
    y: p1.y + Math.sin(a1) * length * 0.34,
  };
  const tip: Vec2 = {
    x: p2.x + Math.cos(a2) * length * 0.32,
    y: p2.y + Math.sin(a2) * length * 0.32,
  };

  const buildOffsetPoint = (pt: Vec2, angRad: number, width: number, side: 1 | -1): Vec2 => ({
    x: pt.x - Math.sin(angRad) * width * side,
    y: pt.y + Math.cos(angRad) * width * side,
  });

  const baseHalf = 6.5;
  const midHalf = 10.5;
  const upperHalf = 12.2;

  const l0 = buildOffsetPoint(p0, a0, baseHalf, -1);
  const l1 = buildOffsetPoint(p1, a1, midHalf, -1);
  const l2 = buildOffsetPoint(p2, a2, upperHalf, -1);

  const r0 = buildOffsetPoint(p0, a0, baseHalf, 1);
  const r1 = buildOffsetPoint(p1, a1, midHalf, 1);
  const r2 = buildOffsetPoint(p2, a2, upperHalf, 1);

  const tipCapL: Vec2 = {
    x: tip.x - Math.sin(a2) * 8.5 + Math.cos(a2) * 4.5,
    y: tip.y + Math.cos(a2) * 8.5 + Math.sin(a2) * 4.5,
  };
  const tipCapR: Vec2 = {
    x: tip.x + Math.sin(a2) * 8.5 + Math.cos(a2) * 4.5,
    y: tip.y - Math.cos(a2) * 8.5 + Math.sin(a2) * 4.5,
  };
  const tipApex: Vec2 = {
    x: tip.x + Math.cos(a2) * 6.5,
    y: tip.y + Math.sin(a2) * 6.5,
  };

  const f = (v: number): string => v.toFixed(1);

  const outerPath = [
    `M ${f(l0.x)} ${f(l0.y)}`,
    `C ${f(l1.x)} ${f(l1.y)}, ${f(l2.x)} ${f(l2.y)}, ${f(tipCapL.x)} ${f(tipCapL.y)}`,
    `Q ${f(tipApex.x)} ${f(tipApex.y)}, ${f(tipCapR.x)} ${f(tipCapR.y)}`,
    `C ${f(r2.x)} ${f(r2.y)}, ${f(r1.x)} ${f(r1.y)}, ${f(r0.x)} ${f(r0.y)}`,
    'Z',
  ].join(' ');

  // Inset coral-pink inner ear
  const iStart: Vec2 = {
    x: rootX + Math.cos(a0) * 10,
    y: rootY + Math.sin(a0) * 10,
  };
  const iTip: Vec2 = {
    x: tip.x - Math.cos(a2) * 5,
    y: tip.y - Math.sin(a2) * 5,
  };
  const il1 = buildOffsetPoint(p1, a1, 5.4, -1);
  const il2 = buildOffsetPoint(p2, a2, 6.4, -1);
  const ir1 = buildOffsetPoint(p1, a1, 5.4, 1);
  const ir2 = buildOffsetPoint(p2, a2, 6.4, 1);

  const innerPath = [
    `M ${f(iStart.x)} ${f(iStart.y)}`,
    `C ${f(il1.x)} ${f(il1.y)}, ${f(il2.x)} ${f(il2.y)}, ${f(iTip.x)} ${f(iTip.y)}`,
    `C ${f(ir2.x)} ${f(ir2.y)}, ${f(ir1.x)} ${f(ir1.y)}, ${f(iStart.x)} ${f(iStart.y)}`,
    'Z',
  ].join(' ');

  return { outerPath, innerPath, tip };
}

interface RawMotionSample {
  phase: BackflipPhase;
  opacity: number;
  comHeight: number;
  comOffsetX: number;
  bodyAngleDeg: number;
  squashX: number;
  squashY: number;
  headPitchDeg: number;
  faceTurnX: number;
  faceTurnY: number;
  mouthOpen: number;
  soleTilt: number;
  groundPin: number;
  frontFootAngleDeg: number;
  backFootAngleDeg: number;
  frontAnkleAirLocal: Vec2;
  backAnkleAirLocal: Vec2;
  frontArmAngleDeg: number;
  backArmAngleDeg: number;
  frontArmReach: number;
  backArmReach: number;
  earBendDeg: number;
  earBounceDeg: number;
  tailAngleDeg: number;
  swooshOpacity: number;
  swooshAngleDeg: number;
  takeoffPuffProgress: number;
  landingPuffProgress: number;
  victorySparkProgress: number;
}

function sampleMotionTimeline(progress: number): RawMotionSample {
  const p = clamp(progress, 0, 1);

  // Airborne parabolic arc spans p in [0.29, 0.74]
  const airStart = 0.29;
  const airEnd = 0.74;
  const uAir = clamp((p - airStart) / (airEnd - airStart), 0, 1);
  const parabolaComHeight =
    p >= airStart && p <= airEnd
      ? lerp(62, 50, uAir) + 4 * 130 * uAir * (1 - uAir)
      : STANDING_COM_HEIGHT;
  const airOffsetX = p >= airStart && p <= airEnd ? -8 * Math.sin(uAir * Math.PI) : 0;

  const takeoffPuffProgress = p >= 0.22 && p <= 0.44 ? (p - 0.22) / 0.22 : 0;
  const landingPuffProgress = p >= 0.74 && p <= 0.94 ? (p - 0.74) / 0.2 : 0;
  const victorySparkProgress = p >= 0.82 && p <= 0.99 ? (p - 0.82) / 0.17 : 0;

  if (p < 0.08) {
    // Phase 1: Enter standing
    const t = easeOutCubic(p / 0.08);
    return {
      phase: 'enter',
      opacity: clamp(p / 0.055, 0, 1),
      comHeight: lerp(42, STANDING_COM_HEIGHT, t),
      comOffsetX: 0,
      bodyAngleDeg: 0,
      squashX: lerp(0.86, 1, t),
      squashY: lerp(1.12, 1, t),
      headPitchDeg: lerp(6, 0, t),
      faceTurnX: 3.5,
      faceTurnY: -1,
      mouthOpen: lerp(0.35, 0.55, t),
      soleTilt: 0,
      groundPin: 1,
      frontFootAngleDeg: 0,
      backFootAngleDeg: 0,
      frontAnkleAirLocal: { x: -11, y: 45 },
      backAnkleAirLocal: { x: 14, y: 44 },
      frontArmAngleDeg: lerp(118, 108, t),
      backArmAngleDeg: lerp(68, 62, t),
      frontArmReach: 0.9,
      backArmReach: 0.9,
      earBendDeg: lerp(-18, 6, t),
      earBounceDeg: 0,
      tailAngleDeg: lerp(-8, 6, t),
      swooshOpacity: 0,
      swooshAngleDeg: 0,
      takeoffPuffProgress,
      landingPuffProgress,
      victorySparkProgress,
    };
  }

  if (p < 0.22) {
    // Phase 2: Anticipation Crouch — load springs, torso forward, arms pulled far back
    const t = smoothstep((p - 0.08) / 0.14);
    return {
      phase: 'crouch',
      opacity: 1,
      comHeight: lerp(STANDING_COM_HEIGHT, 35, t),
      comOffsetX: lerp(0, 3, t),
      bodyAngleDeg: lerp(0, 18, t),
      squashX: lerp(1, 1.14, t),
      squashY: lerp(1, 0.86, t),
      headPitchDeg: lerp(0, -14, t),
      faceTurnX: 4,
      faceTurnY: -2,
      mouthOpen: lerp(0.55, 0.22, t),
      soleTilt: 0,
      groundPin: 1,
      frontFootAngleDeg: 0,
      backFootAngleDeg: 0,
      frontAnkleAirLocal: { x: -10, y: 34 },
      backAnkleAirLocal: { x: 15, y: 33 },
      frontArmAngleDeg: lerp(108, 162, t),
      backArmAngleDeg: lerp(62, 118, t),
      frontArmReach: 0.94,
      backArmReach: 0.94,
      earBendDeg: lerp(6, -12, t),
      earBounceDeg: 0,
      tailAngleDeg: lerp(6, -18, t),
      swooshOpacity: 0,
      swooshAngleDeg: 0,
      takeoffPuffProgress,
      landingPuffProgress,
      victorySparkProgress,
    };
  }

  if (p < 0.29) {
    // Phase 3: Explosive Launch — snap open, arms whip overhead cleanly on left/right sides
    const t = easeOutCubic((p - 0.22) / 0.07);
    return {
      phase: 'launch',
      opacity: 1,
      comHeight: lerp(35, 62, t),
      comOffsetX: lerp(3, 0, t),
      bodyAngleDeg: lerp(18, -24, t),
      squashX: lerp(1.14, 0.87, t),
      squashY: lerp(0.86, 1.16, t),
      headPitchDeg: lerp(-14, -24, t),
      faceTurnX: lerp(4, 2, t),
      faceTurnY: lerp(-2, -6, t),
      mouthOpen: lerp(0.22, 1, t),
      soleTilt: lerp(0, 0.28, t),
      groundPin: lerp(1, 0, smoothstep(clamp((t - 0.35) / 0.65, 0, 1))),
      frontFootAngleDeg: lerp(0, -28, t),
      backFootAngleDeg: lerp(0, -22, t),
      frontAnkleAirLocal: { x: lerp(-10, -10, t), y: lerp(36, 48, t) },
      backAnkleAirLocal: { x: lerp(15, 16, t), y: lerp(35, 47, t) },
      // Front arm sweeps down/back -> wide out-left -> up-left (162 -> 224 = -136); Back sweeps through forward -> up-right (118 -> -56)
      frontArmAngleDeg: lerp(162, 224, t),
      backArmAngleDeg: lerp(118, -56, t),
      frontArmReach: lerp(0.94, 0.98, t),
      backArmReach: lerp(0.94, 0.98, t),
      // Ears bend opposite downward due to upward blast
      earBendDeg: lerp(-12, -38, t),
      earBounceDeg: lerp(0, 14, t),
      tailAngleDeg: lerp(-18, 12, t),
      swooshOpacity: lerp(0, 0.28, t),
      swooshAngleDeg: lerp(10, -25, t),
      takeoffPuffProgress,
      landingPuffProgress,
      victorySparkProgress,
    };
  }

  if (p < 0.46) {
    // Phase 4: Mid-air Knee Tuck & Accelerating Spin (-24 -> -148)
    const t = smoothstep((p - 0.29) / 0.17);
    const accelT = easeInQuad((p - 0.29) / 0.17);
    return {
      phase: 'tuck',
      opacity: 1,
      comHeight: parabolaComHeight,
      comOffsetX: airOffsetX,
      bodyAngleDeg: lerp(-24, -148, lerp(t, accelT, 0.4)),
      squashX: lerp(0.87, 1.05, t),
      squashY: lerp(1.16, 0.95, t),
      headPitchDeg: lerp(-24, -6, t),
      faceTurnX: lerp(2, 0, t),
      faceTurnY: lerp(-6, -3, t),
      mouthOpen: 1,
      soleTilt: lerp(0.28, 1, smoothstep(clamp(t / 0.72, 0, 1))),
      groundPin: 0,
      frontFootAngleDeg: lerp(-28, -42, t),
      backFootAngleDeg: lerp(-22, -26, t),
      // Pull knees & bunny feet joyfully forward/upward toward chest (staggered silhouette)
      frontAnkleAirLocal: { x: lerp(-10, 14, t), y: lerp(48, 28, t) },
      backAnkleAirLocal: { x: lerp(16, 28, t), y: lerp(47, 25, t) },
      frontArmAngleDeg: lerp(224, 198, t),
      backArmAngleDeg: lerp(-56, -24, t),
      frontArmReach: lerp(0.98, 0.92, t),
      backArmReach: lerp(0.98, 0.92, t),
      earBendDeg: lerp(-38, 44, t),
      earBounceDeg: lerp(14, -8, t),
      tailAngleDeg: lerp(12, 22, t),
      swooshOpacity: lerp(0.28, 0.88, t),
      swooshAngleDeg: lerp(-25, -145, t),
      takeoffPuffProgress,
      landingPuffProgress,
      victorySparkProgress,
    };
  }

  if (p < 0.58) {
    // Phase 5: Upside-Down Joyful Apex (-148 -> -245), big pink paw beans facing viewer!
    const t = (p - 0.46) / 0.12;
    return {
      phase: 'apex',
      opacity: 1,
      comHeight: parabolaComHeight,
      comOffsetX: airOffsetX,
      bodyAngleDeg: lerp(-148, -245, t),
      squashX: lerp(1.05, 1.01, t),
      squashY: lerp(0.95, 0.99, t),
      headPitchDeg: lerp(-6, 4, smoothstep(t)),
      faceTurnX: lerp(0, 2, t),
      faceTurnY: lerp(-3, 0, t),
      mouthOpen: 1,
      soleTilt: 1,
      groundPin: 0,
      frontFootAngleDeg: -38,
      backFootAngleDeg: -22,
      frontAnkleAirLocal: { x: lerp(14, 6, t), y: lerp(28, 33, t) },
      backAnkleAirLocal: { x: lerp(28, 22, t), y: lerp(25, 30, t) },
      frontArmAngleDeg: lerp(198, 208, t),
      backArmAngleDeg: lerp(-24, -18, t),
      frontArmReach: 0.94,
      backArmReach: 0.94,
      earBendDeg: lerp(44, 28, t),
      earBounceDeg: lerp(-8, -14, t),
      tailAngleDeg: lerp(22, 16, t),
      swooshOpacity: 1,
      swooshAngleDeg: lerp(-145, -248, t),
      takeoffPuffProgress,
      landingPuffProgress,
      victorySparkProgress,
    };
  }

  if (p < 0.74) {
    // Phase 6: Extend & Spot Floor (-245 -> -360), legs reach downward cleanly to ground anchors
    const t = easeOutCubic((p - 0.58) / 0.16);
    const groundReach = smoothstep(clamp((t - 0.55) / 0.45, 0, 1));
    return {
      phase: 'extend',
      opacity: 1,
      comHeight: parabolaComHeight,
      comOffsetX: airOffsetX,
      bodyAngleDeg: lerp(-245, -360, t),
      squashX: lerp(1.01, 0.91, t),
      squashY: lerp(0.99, 1.1, t),
      headPitchDeg: lerp(4, 16, Math.sin(t * Math.PI * 0.7)),
      faceTurnX: lerp(2, 3.5, t),
      faceTurnY: lerp(0, 3, Math.sin(t * Math.PI)),
      mouthOpen: 1,
      soleTilt: lerp(1, 0, smoothstep(clamp((t - 0.25) / 0.65, 0, 1))),
      groundPin: groundReach,
      frontFootAngleDeg: lerp(-38, 0, t),
      backFootAngleDeg: lerp(-22, 0, t),
      frontAnkleAirLocal: { x: lerp(6, -10, t), y: lerp(33, 47, t) },
      backAnkleAirLocal: { x: lerp(22, 17, t), y: lerp(30, 46, t) },
      frontArmAngleDeg: lerp(208, 138, t),
      backArmAngleDeg: lerp(-18, 42, t),
      frontArmReach: 0.95,
      backArmReach: 0.95,
      earBendDeg: lerp(28, -32, t),
      earBounceDeg: lerp(-14, 10, t),
      tailAngleDeg: lerp(16, -6, t),
      swooshOpacity: lerp(1, 0, smoothstep(clamp(t / 0.65, 0, 1))),
      swooshAngleDeg: lerp(-248, -350, t),
      takeoffPuffProgress,
      landingPuffProgress,
      victorySparkProgress,
    };
  }

  if (p < 0.82) {
    // Phase 7: Touchdown Cushioned Impact Squash — upright (-360 == 0), feet pinned flat
    const t = smoothstep((p - 0.74) / 0.08);
    return {
      phase: 'land',
      opacity: 1,
      comHeight: lerp(50, 35, t),
      comOffsetX: 0,
      bodyAngleDeg: lerp(-360, -353, t),
      squashX: lerp(0.91, 1.16, t),
      squashY: lerp(1.1, 0.84, t),
      headPitchDeg: lerp(10, 14, t),
      faceTurnX: 3.5,
      faceTurnY: 2,
      mouthOpen: lerp(1, 0.72, t),
      soleTilt: 0,
      groundPin: 1,
      frontFootAngleDeg: 0,
      backFootAngleDeg: 0,
      frontAnkleAirLocal: { x: -10, y: 34 },
      backAnkleAirLocal: { x: 17, y: 33 },
      frontArmAngleDeg: lerp(138, 150, t),
      backArmAngleDeg: lerp(42, 68, t),
      frontArmReach: 0.92,
      backArmReach: 0.92,
      // Delayed floppy ear follow-through whipping down past horizontal
      earBendDeg: lerp(-32, 36, t),
      earBounceDeg: lerp(10, -12, t),
      tailAngleDeg: lerp(-6, -16, t),
      swooshOpacity: 0,
      swooshAngleDeg: -360,
      takeoffPuffProgress,
      landingPuffProgress,
      victorySparkProgress,
    };
  }

  // Phase 8: Joyful "Ta-Da!" Victory Rebound & Graceful Exit (0.82 -> 1.00)
  const t = (p - 0.82) / 0.18;
  const reboundT = easeOutCubic(clamp(t / 0.45, 0, 1));
  const settleCom =
    t < 0.35
      ? lerp(35, 54, easeOutCubic(t / 0.35))
      : lerp(54, STANDING_COM_HEIGHT, smoothstep(clamp((t - 0.35) / 0.3, 0, 1)));
  const squashOsc =
    t < 0.35
      ? lerp(1.16, 0.96, easeOutCubic(t / 0.35))
      : lerp(0.96, 1, smoothstep(clamp((t - 0.35) / 0.3, 0, 1)));
  const fadeOut = p > 0.94 ? 1 - smoothstep((p - 0.94) / 0.06) : 1;

  return {
    phase: 'victory',
    opacity: fadeOut,
    comHeight: settleCom,
    comOffsetX: 0,
    bodyAngleDeg: lerp(-353, -360, reboundT),
    squashX: squashOsc,
    squashY: 2 - squashOsc,
    headPitchDeg: lerp(14, -6, reboundT),
    faceTurnX: lerp(3.5, 3, reboundT),
    faceTurnY: lerp(2, -1, reboundT),
    mouthOpen: lerp(0.72, 1, reboundT),
    soleTilt: 0,
    groundPin: 1,
    frontFootAngleDeg: 0,
    backFootAngleDeg: 0,
    frontAnkleAirLocal: { x: -10, y: STANDING_COM_HEIGHT },
    backAnkleAirLocal: { x: 18, y: STANDING_COM_HEIGHT },
    // Arms shoot up into triumphant symmetrical V-cheer! (front up-left 232=-128°, back up-right -46°)
    frontArmAngleDeg: lerp(150, 232, easeOutCubic(clamp(t / 0.4, 0, 1))),
    backArmAngleDeg: lerp(68, -46, easeOutCubic(clamp(t / 0.4, 0, 1))),
    frontArmReach: lerp(0.92, 1, reboundT),
    backArmReach: lerp(0.92, 1, reboundT),
    earBendDeg: lerp(36, 0, reboundT) + Math.sin(t * Math.PI * 3.2) * 14 * (1 - t),
    earBounceDeg: Math.sin(t * Math.PI * 2.5) * 6 * (1 - t),
    tailAngleDeg: lerp(-16, 10, reboundT),
    swooshOpacity: 0,
    swooshAngleDeg: -360,
    takeoffPuffProgress,
    landingPuffProgress,
    victorySparkProgress,
  };
}

function resolvePose(raw: RawMotionSample, progress: number): MascotPose {
  const comX = STAGE_CX + raw.comOffsetX;
  const comY = GROUND_Y - raw.comHeight;
  const angleRad = degToRad(raw.bodyAngleDeg);

  // Torso forward & down unit vectors for knee/elbow bend orientation
  const torsoForward: Vec2 = { x: Math.cos(angleRad), y: Math.sin(angleRad) };
  const torsoBack: Vec2 = { x: -torsoForward.x, y: -torsoForward.y };

  const frontHip = localToWorld(comX, comY, raw.bodyAngleDeg, raw.squashX, raw.squashY, FRONT_HIP_LOCAL);
  const backHip = localToWorld(comX, comY, raw.bodyAngleDeg, raw.squashX, raw.squashY, BACK_HIP_LOCAL);

  const frontAirAnkle = localToWorld(
    comX,
    comY,
    raw.bodyAngleDeg,
    raw.squashX,
    raw.squashY,
    raw.frontAnkleAirLocal,
  );
  const backAirAnkle = localToWorld(
    comX,
    comY,
    raw.bodyAngleDeg,
    raw.squashX,
    raw.squashY,
    raw.backAnkleAirLocal,
  );

  const frontTarget: Vec2 = {
    x: lerp(frontAirAnkle.x, FRONT_GROUND_ANKLE_X, raw.groundPin),
    y: lerp(frontAirAnkle.y, GROUND_ANKLE_Y, raw.groundPin),
  };
  const backTarget: Vec2 = {
    x: lerp(backAirAnkle.x, BACK_GROUND_ANKLE_X, raw.groundPin),
    y: lerp(backAirAnkle.y, GROUND_ANKLE_Y, raw.groundPin),
  };

  const frontLegIK = solveTwoBoneIK(frontHip, frontTarget, THIGH_LEN, SHIN_LEN, torsoForward);
  const backLegIK = solveTwoBoneIK(backHip, backTarget, THIGH_LEN, SHIN_LEN, torsoForward);

  const frontShoulder = localToWorld(
    comX,
    comY,
    raw.bodyAngleDeg,
    raw.squashX,
    raw.squashY,
    FRONT_SHOULDER_LOCAL,
  );
  const backShoulder = localToWorld(
    comX,
    comY,
    raw.bodyAngleDeg,
    raw.squashX,
    raw.squashY,
    BACK_SHOULDER_LOCAL,
  );

  const fArmRad = degToRad(raw.bodyAngleDeg + raw.frontArmAngleDeg);
  const bArmRad = degToRad(raw.bodyAngleDeg + raw.backArmAngleDeg);
  const armSpan = (UPPER_ARM_LEN + FOREARM_LEN) * raw.frontArmReach;
  const bArmSpan = (UPPER_ARM_LEN + FOREARM_LEN) * raw.backArmReach;

  const frontPawTarget: Vec2 = {
    x: frontShoulder.x + Math.cos(fArmRad) * armSpan,
    y: frontShoulder.y + Math.sin(fArmRad) * armSpan,
  };
  const backPawTarget: Vec2 = {
    x: backShoulder.x + Math.cos(bArmRad) * bArmSpan,
    y: backShoulder.y + Math.sin(bArmRad) * bArmSpan,
  };

  const frontArmIK = solveTwoBoneIK(
    frontShoulder,
    frontPawTarget,
    UPPER_ARM_LEN,
    FOREARM_LEN,
    torsoBack,
  );
  const backArmIK = solveTwoBoneIK(
    backShoulder,
    backPawTarget,
    UPPER_ARM_LEN,
    FOREARM_LEN,
    torsoBack,
  );

  const headPivot = localToWorld(
    comX,
    comY,
    raw.bodyAngleDeg,
    raw.squashX,
    raw.squashY,
    HEAD_PIVOT_LOCAL,
  );

  // Ears attach near top of head (in head-local coords, where head center is (0, -24))
  const frontEar = buildFlexibleEarPaths(-11, -43, 56, -118 + raw.earBounceDeg, raw.earBendDeg);
  const backEar = buildFlexibleEarPaths(10, -45, 53, -84 + raw.earBounceDeg * 0.7, raw.earBendDeg * 0.85);

  const heightAboveStand = Math.max(0, raw.comHeight - STANDING_COM_HEIGHT);
  const shadowScaleX = clamp(1.06 - heightAboveStand * 0.0042 + (raw.squashX - 1) * 0.55, 0.36, 1.2);
  const shadowOpacity = clamp((0.36 - heightAboveStand * 0.0014) * raw.opacity, 0, 0.42);

  return {
    phase: raw.phase,
    progress: clamp(progress, 0, 1),
    opacity: raw.opacity,
    comX,
    comY,
    bodyAngleDeg: raw.bodyAngleDeg,
    squashX: raw.squashX,
    squashY: raw.squashY,
    headPitchDeg: raw.headPitchDeg,
    faceTurnX: raw.faceTurnX,
    faceTurnY: raw.faceTurnY,
    mouthOpen: raw.mouthOpen,
    soleTilt: raw.soleTilt,
    frontFootAngleDeg: raw.frontFootAngleDeg,
    backFootAngleDeg: raw.backFootAngleDeg,
    frontHip,
    frontKnee: frontLegIK.knee,
    frontAnkle: frontLegIK.ankle,
    backHip,
    backKnee: backLegIK.knee,
    backAnkle: backLegIK.ankle,
    frontShoulder,
    frontElbow: frontArmIK.knee,
    frontPaw: frontArmIK.ankle,
    backShoulder,
    backElbow: backArmIK.knee,
    backPaw: backArmIK.ankle,
    headPivot,
    frontEar,
    backEar,
    tailAngleDeg: raw.tailAngleDeg,
    swooshOpacity: raw.swooshOpacity,
    swooshAngleDeg: raw.swooshAngleDeg,
    takeoffPuffProgress: raw.takeoffPuffProgress,
    landingPuffProgress: raw.landingPuffProgress,
    victorySparkProgress: raw.victorySparkProgress,
    shadowScaleX,
    shadowOpacity,
  };
}

/**
 * Pure deterministic evaluator for the 8-phase articulated rabbit backflip at `progress` ∈ [0, 1].
 */
export function evaluateMascotBackflip(progress: number): MascotPose {
  const p = clamp(progress, 0, 1);
  return resolvePose(sampleMotionTimeline(p), p);
}

/**
 * Gentle upright Victory "Ta-Da!" pose for users with `prefers-reduced-motion: reduce`.
 */
export function evaluateReducedMotionPose(progress: number): MascotPose {
  const p = clamp(progress, 0, 1);
  const fadeIn = p < 0.2 ? smoothstep(p / 0.2) : 1;
  const fadeOut = p > 0.78 ? 1 - smoothstep((p - 0.78) / 0.22) : 1;
  const bob = Math.sin(p * Math.PI * 2) * 3;
  return resolvePose(
    {
      phase: 'victory',
      opacity: fadeIn * fadeOut,
      comHeight: STANDING_COM_HEIGHT + Math.max(0, bob),
      comOffsetX: 0,
      bodyAngleDeg: 0,
      squashX: 1,
      squashY: 1,
      headPitchDeg: -4,
      faceTurnX: 3,
      faceTurnY: -1,
      mouthOpen: 1,
      soleTilt: 0,
      groundPin: 1,
      frontFootAngleDeg: 0,
      backFootAngleDeg: 0,
      frontAnkleAirLocal: { x: -10, y: STANDING_COM_HEIGHT },
      backAnkleAirLocal: { x: 18, y: STANDING_COM_HEIGHT },
      frontArmAngleDeg: -130 - bob * 2,
      backArmAngleDeg: -48 + bob * 2,
      frontArmReach: 0.98,
      backArmReach: 0.98,
      earBendDeg: Math.sin(p * Math.PI * 2) * 8,
      earBounceDeg: 0,
      tailAngleDeg: 8,
      swooshOpacity: 0,
      swooshAngleDeg: 0,
      takeoffPuffProgress: 0,
      landingPuffProgress: 0,
      victorySparkProgress: clamp((p - 0.15) / 0.65, 0, 1),
    },
    p,
  );
}
