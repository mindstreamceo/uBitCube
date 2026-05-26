interface Props {
  elapsed: number;
  active: boolean;
}

export function Timer({ elapsed, active }: Props) {
  const ms = elapsed;
  const secs = Math.floor(ms / 1000);
  const mins = Math.floor(secs / 60);
  const s = secs % 60;
  const tenths = Math.floor((ms % 1000) / 100);

  const display = mins > 0
    ? `${mins}:${String(s).padStart(2, '0')}.${tenths}`
    : `${s}.${tenths}s`;

  return (
    <div className={`timer ${active ? 'timer-active' : ''}`}>
      <span className="timer-label">Time</span>
      <span className="timer-value">{display}</span>
    </div>
  );
}
