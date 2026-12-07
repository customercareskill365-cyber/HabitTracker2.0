import { useEffect, useState } from 'react';
import {
  evaluateMascotBackflip,
  evaluateReducedMotionPose,
  GROUND_Y,
  MASCOT_DURATION_MS,
  MASCOT_REDUCED_DURATION_MS,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  type MascotPose,
  type Vec2,
} from '../utils/mascotBackflip';

export interface MascotCelebrationProps {
  triggerId: number;
  onComplete: () => void;
}

const INK = '#050507';
const WHITE_FUR = '#FDFCFC';
const WHITE_SHADE = '#E5EAF2';
const CHARCOAL_FUR = '#2D282E';
const PINK = '#FD9A9E';
const MOUTH_DARK = '#2A080A';
const COBALT = '#38BDF8';
const CYAN = '#00E3FD';

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

function lerpPt(a: Vec2, b: Vec2, t: number): Vec2 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

function diamondStarPath(cx: number, cy: number, rOuter: number, rInner: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const ang = (i * Math.PI) / 4;
    pts.push(`${i === 0 ? 'M' : 'L'} ${(cx + Math.cos(ang) * r).toFixed(1)} ${(cy + Math.sin(ang) * r).toFixed(1)}`);
  }
  return `${pts.join(' ')} Z`;
}

function BunnyPaw({ paw, elbow }: { paw: Vec2; elbow: Vec2 }) {
  const angDeg = radToDeg(Math.atan2(paw.y - elbow.y, paw.x - elbow.x));
  return (
    <g transform={`translate(${paw.x.toFixed(1)}, ${paw.y.toFixed(1)}) rotate(${angDeg.toFixed(1)})`}>
      {/* Dual-pass black ink outline around 3-bump mitten */}
      <ellipse cx={2} cy={0} rx={8.5} ry={7.8} fill={INK} stroke={INK} strokeWidth={5.5} />
      <circle cx={8.2} cy={-4} r={3.5} fill={INK} stroke={INK} strokeWidth={4.5} />
      <circle cx={9.8} cy={0} r={3.8} fill={INK} stroke={INK} strokeWidth={4.5} />
      <circle cx={8.2} cy={4} r={3.5} fill={INK} stroke={INK} strokeWidth={4.5} />
      {/* Crisp white fur fill */}
      <ellipse cx={2} cy={0} rx={8.2} ry={7.5} fill={WHITE_FUR} />
      <circle cx={8.2} cy={-4} r={3.3} fill={WHITE_FUR} />
      <circle cx={9.8} cy={0} r={3.6} fill={WHITE_FUR} />
      <circle cx={8.2} cy={4} r={3.3} fill={WHITE_FUR} />
      {/* Tiny finger creases */}
      <line x1={6} y1={-2} x2={9.8} y2={-2} stroke={INK} strokeWidth={1.5} strokeLinecap="round" />
      <line x1={6} y1={2} x2={9.8} y2={2} stroke={INK} strokeWidth={1.5} strokeLinecap="round" />
    </g>
  );
}

function BunnyFoot({
  ankle,
  knee,
  footAngleDeg,
  soleTilt,
  isFront,
}: {
  ankle: Vec2;
  knee: Vec2;
  footAngleDeg: number;
  soleTilt: number;
  isFront: boolean;
}) {
  // Grounded profile offset extends toe forward (+X) while bottom edge sits on GROUND_Y
  const shinAngle = radToDeg(Math.atan2(ankle.y - knee.y, ankle.x - knee.x));
  const airAngle = shinAngle - 90 + (isFront ? -18 : 16);
  const rotDeg = footAngleDeg + (airAngle - footAngleDeg) * soleTilt;

  // Morph smoothly between flat profile foot (rx=15.5, ry=6.8) and big oval bunny sole (rx=12.5, ry=19.5)
  const cx = 6.5 * (1 - soleTilt);
  const cy = 0.5 * (1 - soleTilt) + 3 * soleTilt;
  const rx = 15.5 + (12.5 - 15.5) * soleTilt;
  const ry = 6.8 + (19.5 - 6.8) * soleTilt;

  const padOpacity = Math.max(0, Math.min(1, (soleTilt - 0.22) / 0.48));
  const profileToesOpacity = Math.max(0, 1 - soleTilt * 2.2);

  return (
    <g transform={`translate(${ankle.x.toFixed(1)}, ${ankle.y.toFixed(1)}) rotate(${rotDeg.toFixed(1)})`}>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={INK} stroke={INK} strokeWidth={6.5} />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={WHITE_FUR} />

      {/* Grounded side-profile toe dimples */}
      {profileToesOpacity > 0.02 && (
        <g opacity={profileToesOpacity}>
          <path
            d={`M ${(cx - rx + 2).toFixed(1)} ${(cy + 2).toFixed(1)} Q ${cx.toFixed(1)} ${(cy + ry - 0.5).toFixed(1)} ${(cx + rx - 2).toFixed(1)} ${(cy + 1).toFixed(1)}`}
            fill={WHITE_SHADE}
          />
          <path
            d={`M ${(cx + rx - 4.5).toFixed(1)} ${(cy - 2).toFixed(1)} L ${(cx + rx - 0.5).toFixed(1)} ${(cy - 1).toFixed(1)}`}
            stroke={INK}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Mid-air sole pink heel pad + 3 pink toe beans */}
      {padOpacity > 0.02 && (
        <g opacity={padOpacity} transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)})`}>
          <ellipse cx={0} cy={4.5} rx={6.4} ry={7.8} fill={PINK} />
          <ellipse cx={-6.4} cy={-8.2} rx={2.5} ry={3.8} transform="rotate(-14 -6.4 -8.2)" fill={PINK} />
          <ellipse cx={0} cy={-10.4} rx={2.7} ry={4.2} fill={PINK} />
          <ellipse cx={6.4} cy={-8.2} rx={2.5} ry={3.8} transform="rotate(14 6.4 -8.2)" fill={PINK} />
        </g>
      )}
    </g>
  );
}

function LegLimb({
  hip,
  knee,
  ankle,
  footAngleDeg,
  soleTilt,
  isFront,
}: {
  hip: Vec2;
  knee: Vec2;
  ankle: Vec2;
  footAngleDeg: number;
  soleTilt: number;
  isFront: boolean;
}) {
  const cuffPoint = lerpPt(knee, ankle, 0.25);
  const hipMid = lerpPt(hip, knee, 0.55);

  return (
    <g>
      {/* Black ink contour */}
      <polyline
        points={`${hip.x.toFixed(1)},${hip.y.toFixed(1)} ${knee.x.toFixed(1)},${knee.y.toFixed(1)} ${ankle.x.toFixed(1)},${ankle.y.toFixed(1)}`}
        fill="none"
        stroke={INK}
        strokeWidth={24}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* White lower leg (sock) */}
      <line
        x1={cuffPoint.x.toFixed(1)}
        y1={cuffPoint.y.toFixed(1)}
        x2={ankle.x.toFixed(1)}
        y2={ankle.y.toFixed(1)}
        stroke={WHITE_FUR}
        strokeWidth={15.5}
        strokeLinecap="round"
      />
      {/* Charcoal upper leg / Dutch bunny markings */}
      <polyline
        points={`${hip.x.toFixed(1)},${hip.y.toFixed(1)} ${knee.x.toFixed(1)},${knee.y.toFixed(1)} ${cuffPoint.x.toFixed(1)},${cuffPoint.y.toFixed(1)}`}
        fill="none"
        stroke={CHARCOAL_FUR}
        strokeWidth={16}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1={hip.x.toFixed(1)}
        y1={hip.y.toFixed(1)}
        x2={hipMid.x.toFixed(1)}
        y2={hipMid.y.toFixed(1)}
        stroke={CHARCOAL_FUR}
        strokeWidth={16.5}
        strokeLinecap="round"
      />
      <BunnyFoot
        ankle={ankle}
        knee={knee}
        footAngleDeg={footAngleDeg}
        soleTilt={soleTilt}
        isFront={isFront}
      />
    </g>
  );
}

function ArmLimb({
  shoulder,
  elbow,
  paw,
}: {
  shoulder: Vec2;
  elbow: Vec2;
  paw: Vec2;
}) {
  const wrist = lerpPt(elbow, paw, 0.82);
  return (
    <g>
      <polyline
        points={`${shoulder.x.toFixed(1)},${shoulder.y.toFixed(1)} ${elbow.x.toFixed(1)},${elbow.y.toFixed(1)} ${wrist.x.toFixed(1)},${wrist.y.toFixed(1)}`}
        fill="none"
        stroke={INK}
        strokeWidth={19.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <BunnyPaw paw={paw} elbow={elbow} />
      <polyline
        points={`${shoulder.x.toFixed(1)},${shoulder.y.toFixed(1)} ${elbow.x.toFixed(1)},${elbow.y.toFixed(1)} ${wrist.x.toFixed(1)},${wrist.y.toFixed(1)}`}
        fill="none"
        stroke={CHARCOAL_FUR}
        strokeWidth={11.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

/**
 * High-craft 60fps articulated SVG Dutch/Panda mascot rabbit performing a full backflip.
 * Uses pure biomechanical pose keyframes + analytical 2-bone IK + flexible Bezier ears.
 */
export function MascotCelebration({ triggerId, onComplete }: MascotCelebrationProps) {
  const [pose, setPose] = useState<MascotPose | null>(null);

  useEffect(() => {
    if (triggerId <= 0) {
      setPose(null);
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reducedMotion ? MASCOT_REDUCED_DURATION_MS : MASCOT_DURATION_MS;
    const evaluate = reducedMotion ? evaluateReducedMotionPose : evaluateMascotBackflip;

    setPose(evaluate(0.02));

    let rafId = 0;
    let startTs: number | null = null;
    let finished = false;

    const finish = () => {
      if (finished) return;
      finished = true;
      setPose(null);
      onComplete();
    };

    const tick = (ts: number) => {
      if (finished) return;
      if (startTs === null) startTs = ts;
      const progress = Math.min(1, (ts - startTs) / duration);
      setPose(evaluate(progress));
      if (progress >= 1) {
        finish();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    const safetyTimer = window.setTimeout(finish, duration + 160);

    return () => {
      finished = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(safetyTimer);
    };
  }, [triggerId, onComplete]);

  if (triggerId <= 0 || pose === null) return null;

  const torsoTransform = `translate(${pose.comX.toFixed(1)}, ${pose.comY.toFixed(1)}) rotate(${pose.bodyAngleDeg.toFixed(1)}) scale(${pose.squashX.toFixed(3)}, ${pose.squashY.toFixed(3)})`;
  const headTransform = `translate(${pose.headPivot.x.toFixed(1)}, ${pose.headPivot.y.toFixed(1)}) rotate(${(pose.bodyAngleDeg + pose.headPitchDeg).toFixed(1)}) scale(${pose.squashX.toFixed(3)}, ${pose.squashY.toFixed(3)})`;

  // Torso pear silhouette (charcoal base with plush white belly panel)
  const torsoPath =
    'M -19 -25 C -24 -13 -24 6 -16 14 C -8 20 8 20 16 14 C 24 6 23 -13 19 -25 C 12 -33 -12 -33 -19 -25 Z';

  // Fluffy 4-scallop bunny tail
  const tailPath =
    'M -20 0 C -31 -7 -37 0 -33 8 C -38 14 -31 20 -23 16 C -17 20 -13 13 -16 5 Z';

  // Unified head + 2 crown tufts silhouette centered at (0, -24) inside headTransform
  const headPath =
    'M -13 -48 C -29 -44 -34 -28 -31 -14 C -27 -1 -14 5 1 5 C 17 5 29 -2 32 -15 C 35 -29 27 -44 13 -48 C 12 -54 7 -57 3 -51 C 1 -58 -6 -57 -7 -50 Z';

  // Mouth cavity sizing from mouthOpen [0..1]
  const mouthOpenH = 3.5 + pose.mouthOpen * 13.5;

  // Dynamic rotation speed swooshes around center of mass
  const swooshRad = degToRad(pose.swooshAngleDeg);
  const swooshRot = radToDeg(swooshRad);

  const puffScale = (t: number) => 0.4 + t * 1.1;

  return (
    <div
      key={triggerId}
      aria-hidden="true"
      className="fixed inset-0 z-50 pointer-events-none flex items-end justify-center pb-14 md:pb-6 overflow-hidden"
    >
      <div data-testid="mascot-celebration" className="relative flex items-end justify-center">
        <svg
          data-testid="mascot-rabbit-svg"
          data-phase={pose.phase}
          viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
          className="w-64 h-[304px] md:w-80 md:h-[380px] select-none overflow-visible"
        >
          <defs>
            <clipPath id={`mascot-torso-clip-${triggerId}`}>
              <path d={torsoPath} />
            </clipPath>
            <clipPath id={`mascot-mouth-clip-${triggerId}`}>
              <path
                d={`M -9 -12 Q 2 -14 13 -12 C 13 ${( -12 + mouthOpenH ).toFixed(1)}, -9 ${( -12 + mouthOpenH ).toFixed(1)}, -9 -12 Z`}
              />
            </clipPath>
          </defs>

          {/* 1. Ground Shadow & Takeoff/Landing Dust Puffs (Flat Zero-Blur Geometric) */}
          <ellipse
            cx={pose.comX.toFixed(1)}
            cy={GROUND_Y + 4}
            rx={(38 * pose.shadowScaleX).toFixed(1)}
            ry={6.5}
            fill={COBALT}
            opacity={pose.shadowOpacity.toFixed(3)}
          />

          {pose.takeoffPuffProgress > 0 && pose.takeoffPuffProgress < 1 && (
            <g opacity={(1 - pose.takeoffPuffProgress).toFixed(3)}>
              <ellipse
                cx={(160 - 20 - pose.takeoffPuffProgress * 28).toFixed(1)}
                cy={GROUND_Y - 1}
                rx={(10 * puffScale(pose.takeoffPuffProgress)).toFixed(1)}
                ry={5}
                fill={COBALT}
              />
              <ellipse
                cx={(160 + 22 + pose.takeoffPuffProgress * 28).toFixed(1)}
                cy={GROUND_Y - 1}
                rx={(10 * puffScale(pose.takeoffPuffProgress)).toFixed(1)}
                ry={5}
                fill={CYAN}
              />
            </g>
          )}

          {pose.landingPuffProgress > 0 && pose.landingPuffProgress < 1 && (
            <g opacity={(1 - pose.landingPuffProgress).toFixed(3)}>
              <ellipse
                cx={(160 - 24 - pose.landingPuffProgress * 36).toFixed(1)}
                cy={GROUND_Y}
                rx={(12 * puffScale(pose.landingPuffProgress)).toFixed(1)}
                ry={5.5}
                fill={COBALT}
              />
              <ellipse
                cx={(160 + 26 + pose.landingPuffProgress * 36).toFixed(1)}
                cy={GROUND_Y}
                rx={(12 * puffScale(pose.landingPuffProgress)).toFixed(1)}
                ry={5.5}
                fill={CYAN}
              />
            </g>
          )}

          <g opacity={pose.opacity.toFixed(3)}>
            {/* 2. Aerial Rotational Speed Swooshes */}
            {pose.swooshOpacity > 0.02 && (
              <g
                opacity={pose.swooshOpacity.toFixed(3)}
                transform={`translate(${pose.comX.toFixed(1)}, ${(pose.comY - 10).toFixed(1)}) rotate(${swooshRot.toFixed(1)})`}
              >
                <path
                  d="M -52 -52 A 74 74 0 0 1 50 -54"
                  fill="none"
                  stroke={INK}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
                <path
                  d="M -62 -36 A 76 76 0 0 1 32 -68"
                  fill="none"
                  stroke={COBALT}
                  strokeWidth={3.2}
                  strokeLinecap="round"
                />
                <path
                  d="M 52 50 A 74 74 0 0 1 -50 54"
                  fill="none"
                  stroke={INK}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
                <path
                  d="M 62 34 A 76 76 0 0 1 -28 70"
                  fill="none"
                  stroke={CYAN}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* 3. Back Plane (Tail + Back Arm + Back Leg) */}
            <g transform={torsoTransform}>
              <g transform={`rotate(${pose.tailAngleDeg.toFixed(1)} -21 6)`}>
                <path d={tailPath} fill={INK} stroke={INK} strokeWidth={7.5} strokeLinejoin="round" />
                <path d={tailPath} fill={WHITE_FUR} />
                <path
                  d="M -33 8 C -36 14 -29 19 -22 15 C -26 15 -31 12 -33 8 Z"
                  fill={WHITE_SHADE}
                />
              </g>
            </g>

            <ArmLimb
              shoulder={pose.backShoulder}
              elbow={pose.backElbow}
              paw={pose.backPaw}
            />

            <LegLimb
              hip={pose.backHip}
              knee={pose.backKnee}
              ankle={pose.backAnkle}
              footAngleDeg={pose.backFootAngleDeg}
              soleTilt={pose.soleTilt}
              isFront={false}
            />

            {/* 4. Body & Front Leg Plane */}
            <g transform={torsoTransform}>
              <path d={torsoPath} fill={INK} stroke={INK} strokeWidth={8.5} strokeLinejoin="round" />
            </g>

            {/* Front leg outline before torso fill so hip fur blends seamlessly! */}
            <LegLimb
              hip={pose.frontHip}
              knee={pose.frontKnee}
              ankle={pose.frontAnkle}
              footAngleDeg={pose.frontFootAngleDeg}
              soleTilt={pose.soleTilt}
              isFront
            />

            {/* Torso Fill (Charcoal Collar/Hips + Plump White Dutch Belly) */}
            <g transform={torsoTransform}>
              <path d={torsoPath} fill={CHARCOAL_FUR} />
              <g clipPath={`url(#mascot-torso-clip-${triggerId})`}>
                <ellipse cx={2} cy={-2} rx={18.5} ry={17} fill={WHITE_FUR} />
                <path d="M -14 6 Q 2 15 18 6 L 18 18 L -14 18 Z" fill={WHITE_SHADE} opacity={0.45} />
              </g>
            </g>

            {/* 5. Head, Flexible Ears & 2.5D Face Plane */}
            <g transform={headTransform}>
              {/* Back Ear Behind Head */}
              <path
                d={pose.backEar.outerPath}
                fill={INK}
                stroke={INK}
                strokeWidth={7.5}
                strokeLinejoin="round"
              />
              <path
                d={pose.frontEar.outerPath}
                fill={INK}
                stroke={INK}
                strokeWidth={7.5}
                strokeLinejoin="round"
              />
              <path d={headPath} fill={INK} stroke={INK} strokeWidth={8.5} strokeLinejoin="round" />

              {/* Ear Fills */}
              <path d={pose.backEar.outerPath} fill={CHARCOAL_FUR} />
              <path d={pose.backEar.innerPath} fill={PINK} />

              {/* Head White Fill + Subtle Chin Shade */}
              <path d={headPath} fill={WHITE_FUR} />
              <path
                d="M -22 -4 C -10 4 12 4 24 -5 C 12 1 -10 1 -22 -4 Z"
                fill={WHITE_SHADE}
              />

              {/* Front Ear Over Crown Contour */}
              <path
                d={pose.frontEar.outerPath}
                fill={CHARCOAL_FUR}
                stroke={INK}
                strokeWidth={3.6}
                strokeLinejoin="round"
              />
              <path d={pose.frontEar.innerPath} fill={PINK} />

              {/* 2.5D Animated Facial Features */}
              <g transform={`translate(${pose.faceTurnX.toFixed(1)}, ${pose.faceTurnY.toFixed(1)})`}>
                {/* Characteristic Dark Panda Eye Patch (Viewer Left) */}
                <ellipse
                  cx={-15.5}
                  cy={-23.5}
                  rx={10.8}
                  ry={11.6}
                  transform="rotate(-14 -15.5 -23.5)"
                  fill={CHARCOAL_FUR}
                />

                {/* Eyebrows */}
                <path
                  d="M -21 -37 Q -15 -41 -9 -37"
                  fill="none"
                  stroke={INK}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
                <path
                  d="M 10 -37 Q 16 -41 21 -36"
                  fill="none"
                  stroke={INK}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />

                {/* Left Joyful Laughing Eye inside Dark Panda Patch */}
                <path
                  d="M -21 -18.5 Q -15.5 -24 -10 -19 Q -15.5 -21.5 -21 -18.5 Z"
                  fill={WHITE_FUR}
                  opacity={0.9}
                />
                <path
                  d="M -21.5 -20.5 Q -15.5 -29.5 -9.5 -21"
                  fill="none"
                  stroke={INK}
                  strokeWidth={3.2}
                  strokeLinecap="round"
                />

                {/* Right Joyful Laughing Eye */}
                <path
                  d="M 9.5 -21.5 Q 16 -30.5 22.5 -22"
                  fill="none"
                  stroke={INK}
                  strokeWidth={3.8}
                  strokeLinecap="round"
                />

                {/* Coral-Pink Oval Nose + Shine */}
                <ellipse
                  cx={2.5}
                  cy={-17.5}
                  rx={4.1}
                  ry={2.8}
                  fill={PINK}
                  stroke={INK}
                  strokeWidth={1.8}
                />
                <circle cx={1.3} cy={-18.3} r={0.9} fill={WHITE_FUR} />

                {/* Cheek Whiskers */}
                <path
                  d="M -20 -15 Q -26 -16 -30 -14 M -19 -10.5 Q -25 -10 -29 -7.5"
                  fill="none"
                  stroke={INK}
                  strokeWidth={1.8}
                  strokeLinecap="round"
                />
                <path
                  d="M 21 -15.5 Q 26 -16.5 30 -14.5 M 20 -11 Q 25 -10.5 28.5 -8"
                  fill="none"
                  stroke={INK}
                  strokeWidth={1.8}
                  strokeLinecap="round"
                />

                {/* Wide Joyful Laughing Mouth w/ Single Buck Tooth & Coral Tongue */}
                <path
                  d={`M -9 -12 Q 2 -14 13 -12 C 13 ${( -12 + mouthOpenH ).toFixed(1)}, -9 ${( -12 + mouthOpenH ).toFixed(1)}, -9 -12 Z`}
                  fill={MOUTH_DARK}
                  stroke={INK}
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />
                <g clipPath={`url(#mascot-mouth-clip-${triggerId})`}>
                  <ellipse
                    cx={2.5}
                    cy={(-12 + mouthOpenH * 0.78).toFixed(1)}
                    rx={8}
                    ry={5.5}
                    fill={PINK}
                  />
                  <rect
                    x={-1.2}
                    y={-13.5}
                    width={6.8}
                    height={4.8}
                    rx={2.2}
                    fill={WHITE_FUR}
                    stroke={INK}
                    strokeWidth={1.3}
                  />
                </g>
                {/* Bunny Upper Lip Curve */}
                <path
                  d="M -8 -13 Q -2.5 -10 2.5 -14.5 Q 7.5 -10 12 -13"
                  fill="none"
                  stroke={INK}
                  strokeWidth={2.1}
                  strokeLinecap="round"
                />
              </g>
            </g>

            {/* 6. Front Arm & Paws Foreground */}
            <ArmLimb
              shoulder={pose.frontShoulder}
              elbow={pose.frontElbow}
              paw={pose.frontPaw}
            />
          </g>

          {/* 7. Upright Victory Cheer Sparks */}
          {pose.victorySparkProgress > 0 && pose.victorySparkProgress < 1 && (
            <g opacity={(1 - pose.victorySparkProgress ** 2).toFixed(3)}>
              <path
                d={diamondStarPath(
                  104 - pose.victorySparkProgress * 22,
                  198 - pose.victorySparkProgress * 24,
                  7.5,
                  2.4,
                )}
                fill={COBALT}
              />
              <path
                d={diamondStarPath(
                  216 + pose.victorySparkProgress * 22,
                  196 - pose.victorySparkProgress * 24,
                  7.5,
                  2.4,
                )}
                fill={CYAN}
              />
              <path
                d={diamondStarPath(
                  126 - pose.victorySparkProgress * 14,
                  158 - pose.victorySparkProgress * 28,
                  5.5,
                  1.8,
                )}
                fill={CYAN}
              />
              <path
                d={diamondStarPath(
                  196 + pose.victorySparkProgress * 14,
                  158 - pose.victorySparkProgress * 28,
                  5.5,
                  1.8,
                )}
                fill={COBALT}
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
