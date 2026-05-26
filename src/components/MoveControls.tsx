import { MoveName } from '../cube/CubeState';

const MOVE_GROUPS: { label: string; moves: [MoveName, MoveName] }[] = [
  { label: 'U', moves: ['U', "U'"] },
  { label: 'D', moves: ['D', "D'"] },
  { label: 'F', moves: ['F', "F'"] },
  { label: 'B', moves: ['B', "B'"] },
  { label: 'L', moves: ['L', "L'"] },
  { label: 'R', moves: ['R', "R'"] },
];

interface Props {
  onMove: (move: MoveName) => void;
  disabled?: boolean;
}

export function MoveControls({ onMove, disabled }: Props) {
  return (
    <div className="move-controls">
      {MOVE_GROUPS.map(({ label, moves }) => (
        <div key={label} className="move-pair">
          <button
            className="move-btn"
            onClick={() => onMove(moves[0])}
            disabled={disabled}
            aria-label={moves[0]}
          >
            {label}
          </button>
          <button
            className="move-btn move-btn-prime"
            onClick={() => onMove(moves[1])}
            disabled={disabled}
            aria-label={moves[1]}
          >
            {label}'
          </button>
        </div>
      ))}
    </div>
  );
}
