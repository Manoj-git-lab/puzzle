import React, { useRef, useState } from 'react';
import { Hand, Maximize2, PenTool, ZoomIn, ZoomOut } from 'lucide-react';

/**
 * Mobile-friendly Zoom & Pan wrapper for large grids and new puzzle modes.
 * - Default mode is Draw: one-finger/mouse drag goes straight to the maze board.
 * - Two-finger pinch zooms smoothly without triggering board drawing.
 * - Pan toggle lets users drag the zoomed board cleanly on phone or mouse, then snap back to Draw.
 */
export function BoardZoomPan({
  children,
  showControls = true,
  className = '',
}: {
  children: React.ReactNode;
  showControls?: boolean;
  className?: string;
}) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [panMode, setPanMode] = useState(false);

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; scale: number } | null>(null);
  const panStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const clampScale = (s: number) => Math.min(2.4, Math.max(0.85, Number(s.toFixed(2))));

  const handleReset = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    setPanMode(false);
  };

  const handleZoom = (delta: number) => {
    setScale((prev) => {
      const next = clampScale(prev + delta);
      if (next <= 1.01) setOffset({ x: 0, y: 0 });
      return next;
    });
  };

  const onPointerDownCapture = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two-finger pinch always zooms (cancels single-finger draw safely)
    if (pointersRef.current.size === 2) {
      const [a, b] = Array.from(pointersRef.current.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      pinchStartRef.current = { dist, scale };
      panStartRef.current = null;
      return;
    }

    if (panMode || e.button === 1) {
      e.stopPropagation();
      panStartRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const onPointerMoveCapture = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const [a, b] = Array.from(pointersRef.current.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const ratio = dist / Math.max(1, pinchStartRef.current.dist);
      setScale(clampScale(pinchStartRef.current.scale * ratio));
      e.stopPropagation();
      return;
    }

    if (panStartRef.current) {
      e.stopPropagation();
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      setOffset({
        x: Math.max(-220, Math.min(220, panStartRef.current.ox + dx)),
        y: Math.max(-220, Math.min(220, panStartRef.current.oy + dy)),
      });
    }
  };

  const onPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchStartRef.current = null;
    if (pointersRef.current.size === 0) panStartRef.current = null;
  };

  return (
    <div className={`space-y-2.5 ${className}`}>
      {showControls && (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <div className="rr-glass-control inline-flex items-center gap-1 rounded-xl p-1">
            <button
              type="button"
              data-no-ripple="true"
              onClick={() => setPanMode(false)}
              aria-pressed={!panMode}
              aria-label="Draw mode"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                !panMode
                  ? 'bg-[#1769FF] text-white'
                  : 'text-[#637795] dark:text-[#A6B1C8] hover:text-[#102447]'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>Draw</span>
            </button>
            <button
              type="button"
              data-no-ripple="true"
              onClick={() => setPanMode(true)}
              aria-pressed={panMode}
              aria-label="Pan mode"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                panMode
                  ? 'bg-[#1769FF] text-white'
                  : 'text-[#637795] dark:text-[#A6B1C8] hover:text-[#102447]'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              <span>Pan</span>
            </button>
          </div>

          <div className="rr-glass-control inline-flex items-center gap-1 rounded-xl p-1">
            <button
              type="button"
              data-no-ripple="true"
              onClick={() => handleZoom(-0.25)}
              aria-label="Zoom out"
              className="w-8 h-7 inline-flex items-center justify-center rounded-lg text-[#102447] dark:text-[#F5F7FF] hover:bg-[#DCEBFF]/60 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-mono font-semibold tabular-nums text-[#637795] dark:text-[#A6B1C8]">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              data-no-ripple="true"
              onClick={() => handleZoom(0.25)}
              aria-label="Zoom in"
              className="w-8 h-7 inline-flex items-center justify-center rounded-lg text-[#102447] dark:text-[#F5F7FF] hover:bg-[#DCEBFF]/60 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {(scale !== 1 || offset.x !== 0 || offset.y !== 0) && (
              <button
                type="button"
                data-no-ripple="true"
                onClick={handleReset}
                aria-label="Reset zoom"
                className="w-8 h-7 inline-flex items-center justify-center rounded-lg text-[#1769FF] hover:bg-[#DCEBFF]/60 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      <div
        className={`relative overflow-hidden rounded-3xl ${panMode ? 'cursor-grab active:cursor-grabbing' : ''}`}
        onPointerDownCapture={onPointerDownCapture}
        onPointerMoveCapture={onPointerMoveCapture}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onPointerLeave={onPointerEnd}
        style={{ touchAction: 'none' }}
      >
        <div
          className={`transition-transform duration-150 ease-out origin-center ${
            panMode ? 'pointer-events-none select-none' : ''
          }`}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
