import { useCallback } from 'react';
import { CubeCanvas } from './components/CubeCanvas';
import { MoveControls } from './components/MoveControls';
import { Timer } from './components/Timer';
import { CubeRenderer } from './cube/CubeRenderer';
import { useCube } from './hooks/useCube';

export default function App() {
  const {
    cubeState,
    moveCount,
    solved,
    elapsed,
    timerActive,
    rendererRef,
    doMove,
    doScramble,
    doReset,
  } = useCube();

  const handleRendererReady = useCallback((renderer: CubeRenderer) => {
    rendererRef.current = renderer;
  }, [rendererRef]);

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">uBitCube</h1>
        <div className="stats">
          <div className="stat">
            <span className="stat-label">Moves</span>
            <span className="stat-value">{moveCount}</span>
          </div>
          <Timer elapsed={elapsed} active={timerActive} />
        </div>
      </header>

      <main className="canvas-wrap">
        <CubeCanvas cubeState={cubeState} onRendererReady={handleRendererReady} />
        {solved && (
          <div className="solved-overlay">
            <div className="solved-card">
              <div className="solved-emoji">🎉</div>
              <div className="solved-text">Solved!</div>
              <div className="solved-time">{(elapsed / 1000).toFixed(1)}s — {moveCount} moves</div>
              <button className="btn btn-primary" onClick={doScramble}>Play Again</button>
            </div>
          </div>
        )}
      </main>

      <section className="controls-section">
        <div className="action-row">
          <button className="btn btn-scramble" onClick={doScramble}>Scramble</button>
          <button className="btn btn-reset" onClick={doReset}>Reset</button>
        </div>
        <MoveControls onMove={doMove} disabled={solved} />
        <p className="hint">Drag to rotate • Tap moves to turn faces</p>
      </section>
    </div>
  );
}
