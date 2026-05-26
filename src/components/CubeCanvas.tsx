import { useEffect, useRef } from 'react';
import { CubeRenderer } from '../cube/CubeRenderer';
import { CubeStateData } from '../cube/CubeState';

interface Props {
  cubeState: CubeStateData;
  onRendererReady: (renderer: CubeRenderer) => void;
}

export function CubeCanvas({ cubeState, onRendererReady }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CubeRenderer | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new CubeRenderer(canvas);
    renderer.buildCube(cubeState);
    rendererRef.current = renderer;
    onRendererReady(renderer);

    const handleResize = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      renderer.resize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
    />
  );
}
