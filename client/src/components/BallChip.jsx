import { ballStyle } from '../utils/cricket.js';

export default function BallChip({ ball }) {
  const style = ballStyle(ball);
  return (
    <span className={`grid size-9 shrink-0 place-items-center rounded-full font-score text-lg font-bold ${style.className}`}>
      <span aria-hidden="true">{style.label}</span>
      <span className="sr-only">{style.name}</span>
    </span>
  );
}
