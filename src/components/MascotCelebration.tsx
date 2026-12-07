import { useEffect, type CSSProperties } from 'react';

export interface MascotCelebrationProps {
  triggerId: number;
  onComplete: () => void;
}

const SPARKS: Array<{ id: string; colorClass: string; style: CSSProperties }> = [
  {
    id: 'left',
    colorClass: 'bg-secondary-container',
    style: { '--spark-x': '-54px', '--spark-y': '-138px' } as CSSProperties,
  },
  {
    id: 'top',
    colorClass: 'bg-primary-container',
    style: { '--spark-x': '0px', '--spark-y': '-176px' } as CSSProperties,
  },
  {
    id: 'right',
    colorClass: 'bg-secondary-container',
    style: { '--spark-x': '56px', '--spark-y': '-134px' } as CSSProperties,
  },
];

/**
 * Clean non-blocking mascot rabbit backflip overlay triggered whenever a habit is checked off.
 */
export function MascotCelebration({ triggerId, onComplete }: MascotCelebrationProps) {
  useEffect(() => {
    if (triggerId <= 0) return;
    const timer = window.setTimeout(() => {
      onComplete();
    }, 1120);
    return () => window.clearTimeout(timer);
  }, [triggerId, onComplete]);

  if (triggerId <= 0) return null;

  return (
    <div
      key={triggerId}
      aria-hidden="true"
      className="fixed inset-0 z-50 pointer-events-none flex items-end justify-center pb-24 md:pb-12 overflow-hidden"
    >
      <div data-testid="mascot-celebration" className="relative flex flex-col items-center">
        {SPARKS.map((spark) => (
          <span
            key={spark.id}
            style={spark.style}
            className={`absolute bottom-14 w-2.5 h-2.5 ${spark.colorClass} animate-mascot-spark`}
          />
        ))}
        <img
          src="/mascot-rabbit.png"
          alt=""
          draggable={false}
          className="w-32 md:w-40 h-auto select-none animate-mascot-backflip will-change-transform"
        />
        <span className="w-24 md:w-28 h-2.5 rounded-full bg-primary-container/25 animate-mascot-shadow -mt-2" />
      </div>
    </div>
  );
}
