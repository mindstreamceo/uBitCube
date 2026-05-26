import { useState, useCallback, useRef } from 'react';
import {
  CubeStateData,
  MoveName,
  createSolvedState,
  applyMove,
  scramble as scrambleFn,
  isSolved,
} from '../cube/CubeState';
import { CubeRenderer } from '../cube/CubeRenderer';

// Map move names to axis/layer/direction for animation
const MOVE_ANIM: Record<MoveName, { axis: 'x' | 'y' | 'z'; layer: number; direction: number }> = {
  'U':  { axis: 'y', layer:  1, direction:  1 },
  "U'": { axis: 'y', layer:  1, direction: -1 },
  'D':  { axis: 'y', layer: -1, direction: -1 },
  "D'": { axis: 'y', layer: -1, direction:  1 },
  'F':  { axis: 'z', layer:  1, direction:  1 },
  "F'": { axis: 'z', layer:  1, direction: -1 },
  'B':  { axis: 'z', layer: -1, direction: -1 },
  "B'": { axis: 'z', layer: -1, direction:  1 },
  'L':  { axis: 'x', layer: -1, direction: -1 },
  "L'": { axis: 'x', layer: -1, direction:  1 },
  'R':  { axis: 'x', layer:  1, direction:  1 },
  "R'": { axis: 'x', layer:  1, direction: -1 },
};

export function useCube() {
  const [cubeState, setCubeState] = useState<CubeStateData>(createSolvedState);
  const [moveCount, setMoveCount] = useState(0);
  const [solved, setSolved] = useState(false);
  const [timerActive, setTimerActive] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const rendererRef = useRef<CubeRenderer | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const stateRef = useRef<CubeStateData>(createSolvedState());
  const animatingRef = useRef(false);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setTimerActive(false);
  }, []);

  const startTimer = useCallback(() => {
    stopTimer();
    startTimeRef.current = Date.now();
    setElapsed(0);
    timerRef.current = setInterval(() => {
      setElapsed(Date.now() - startTimeRef.current);
    }, 100);
    setTimerActive(true);
  }, [stopTimer]);

  const doMove = useCallback((move: MoveName) => {
    if (animatingRef.current) return;
    const renderer = rendererRef.current;
    const current = stateRef.current;
    const next = applyMove(current, move);
    stateRef.current = next;

    setMoveCount(c => {
      const newCount = c + 1;
      if (newCount === 1 && !timerRef.current) {
        startTimer();
      }
      return newCount;
    });

    if (renderer) {
      const { axis, layer, direction } = MOVE_ANIM[move];
      animatingRef.current = true;
      renderer.animateMove(axis, layer, direction, next, () => {
        animatingRef.current = false;
        setCubeState(next);
        if (isSolved(next)) {
          stopTimer();
          setSolved(true);
        }
      });
    } else {
      setCubeState(next);
      if (isSolved(next)) {
        stopTimer();
        setSolved(true);
      }
    }
  }, [startTimer, stopTimer]);

  const doScramble = useCallback(() => {
    stopTimer();
    setTimerActive(false);
    setSolved(false);
    const { state: newState } = scrambleFn(createSolvedState(), 20);
    stateRef.current = newState;
    setCubeState(newState);
    setMoveCount(0);
    setElapsed(0);
    rendererRef.current?.buildCube(newState);
  }, [stopTimer]);

  const doReset = useCallback(() => {
    stopTimer();
    setTimerActive(false);
    setSolved(false);
    const fresh = createSolvedState();
    stateRef.current = fresh;
    setCubeState(fresh);
    setMoveCount(0);
    setElapsed(0);
    rendererRef.current?.buildCube(fresh);
  }, [stopTimer]);

  return {
    cubeState,
    moveCount,
    solved,
    timerActive,
    elapsed,
    rendererRef,
    doMove,
    doScramble,
    doReset,
  };
}
