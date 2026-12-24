import { type Exercise, MUSCLES } from './lib';
import { PICTOGRAMS } from './pictograms';

export const muscleOf = (e: Exercise) => MUSCLES.find((m) => m.id === e.muscle) ?? MUSCLES[0];

export function ExerciseIcon({ exercise, size = 48 }: { exercise: Exercise; size?: number }) {
  const p = PICTOGRAMS[exercise.movement] ?? PICTOGRAMS.custom;
  const { color } = muscleOf(exercise);
  return (
    <span className="habit-icon" style={{ width: size, height: size, background: color + '2e' }}>
      <svg
        viewBox="0 0 48 48"
        width={size * 0.8}
        height={size * 0.8}
        fill="none"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d={p.gear} stroke={color} />
        <path d={p.body} stroke="currentColor" />
        <circle cx={p.head[0]} cy={p.head[1]} r={4} fill="currentColor" />
      </svg>
    </span>
  );
}
