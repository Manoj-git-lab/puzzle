import React, { useMemo, useRef, useState } from 'react';
import { ConnectPairIcon } from '../art/NewModeArt';
import { getAnimalStory } from '../../game/animalStories';
import { nodeKey, parseNodeKey } from '../../game/engine';
import { ConnectPairDef, PuzzleLevel } from '../../game/types';

interface ColorConnectBoardProps {
  level: PuzzleLevel;
  connectPaths: Record<string, string[]>;
  onChangePaths: (next: Record<string, string[]>) => void;
  onDrawingChange?: (drawing: boolean) => void;
  isPaused?: boolean;
  isSuccess?: boolean;
}

/**
 * Interactive Colour Connect puzzle board.
 * Draw non-crossing glowing paths joining every matching animal pair while filling 100% of tiles.
 */
export const ColorConnectBoard = React.memo(function ColorConnectBoard({
  level,
  connectPaths,
  onChangePaths,
  onDrawingChange,
  isPaused = false,
  isSuccess = false,
}: ColorConnectBoardProps) {
  const story = useMemo(() => getAnimalStory(level), [level]);
  const pairs = level.connectPairs ?? [];
  const [activePairId, setActivePairId] = useState<string | null>(null);
  const pathsRef = useRef(connectPaths);
  pathsRef.current = connectPaths;

  const endpointByKey = useMemo(() => {
    const map = new Map<string, ConnectPairDef>();
    for (const p of pairs) {
      map.set(nodeKey(p.start.row, p.start.col), p);
      map.set(nodeKey(p.end.row, p.end.col), p);
    }
    return map;
  }, [pairs]);

  const ownerByKey = useMemo(() => {
    const map = new Map<string, ConnectPairDef>();
    for (const p of pairs) {
      const path = connectPaths[p.id] ?? [];
      for (const k of path) map.set(k, p);
    }
    return map;
  }, [pairs, connectPaths]);

  const totalOpen = level.rows * level.cols - level.blocked.length;
  const filledCount = ownerByKey.size;
  const pctFilled = Math.round((filledCount / Math.max(1, totalOpen)) * 100);

  const cellSize = 78;
  const pad = 16;
  const width = level.cols * cellSize + pad * 2;
  const height = level.rows * cellSize + pad * 2;

  const centerOf = (k: string) => {
    const { row, col } = parseNodeKey(k);
    return {
      x: pad + col * cellSize + cellSize / 2,
      y: pad + row * cellSize + cellSize / 2,
    };
  };

  const hitTest = (clientX: number, clientY: number, el: HTMLElement): string | null => {
    const target = document.elementFromPoint(clientX, clientY);
    if (!target) return null;
    const btn = target.closest('[data-node-key]') as HTMLElement | null;
    if (btn && el.contains(btn)) return btn.getAttribute('data-node-key');
    return null;
  };

  const startFromCell = (key: string) => {
    const ep = endpointByKey.get(key);
    if (ep) {
      setActivePairId(ep.id);
      onDrawingChange?.(true);
      const next = { ...pathsRef.current, [ep.id]: [key] };
      onChangePaths(next);
      return;
    }
    // Allow continuing an existing partial trail cleanly
    const existing = ownerByKey.get(key);
    if (existing) {
      const curr = pathsRef.current[existing.id] ?? [];
      const idx = curr.indexOf(key);
      if (idx !== -1) {
        setActivePairId(existing.id);
        onDrawingChange?.(true);
        onChangePaths({ ...pathsRef.current, [existing.id]: curr.slice(0, idx + 1) });
      }
    }
  };

  const extendToCell = (key: string) => {
    if (!activePairId) return;
    const pair = pairs.find((p) => p.id === activePairId);
    if (!pair) return;
    const curr = pathsRef.current[activePairId] ?? [];
    if (curr.length === 0) return;

    // Backtrack if revisiting a cell on the same trail
    const backIdx = curr.indexOf(key);
    if (backIdx !== -1) {
      onChangePaths({ ...pathsRef.current, [activePairId]: curr.slice(0, backIdx + 1) });
      return;
    }

    const tail = curr[curr.length - 1];
    const ca = parseNodeKey(tail);
    const cb = parseNodeKey(key);
    if (Math.abs(ca.row - cb.row) + Math.abs(ca.col - cb.col) !== 1) return;

    // Stop if already completed onto the opposite endpoint
    const startK = nodeKey(pair.start.row, pair.start.col);
    const endK = nodeKey(pair.end.row, pair.end.col);
    if (curr.length >= 2 && (tail === startK || tail === endK)) return;

    // Block crossing into another pair's endpoint
    const ep = endpointByKey.get(key);
    if (ep && ep.id !== pair.id) return;

    // Trim any other pair's non-endpoint trail cleanly if dragged across
    const nextMap: Record<string, string[]> = { ...pathsRef.current };
    for (const other of pairs) {
      if (other.id === pair.id) continue;
      const otherPath = nextMap[other.id];
      if (!otherPath) continue;
      const cutIdx = otherPath.indexOf(key);
      if (cutIdx !== -1) {
        nextMap[other.id] = otherPath.slice(0, cutIdx);
      }
    }

    nextMap[activePairId] = [...curr, key];
    onChangePaths(nextMap);
  };

  const endDraw = () => {
    if (!activePairId) return;
    setActivePairId(null);
    onDrawingChange?.(false);
  };

  return (
    <div className="space-y-3">
      {/* Compact Fill Progress Bar */}
      <div className="rr-glass-control rounded-2xl px-4 py-2.5 flex items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {pairs.map((pair) => {
            const p = connectPaths[pair.id] ?? [];
            const startK = nodeKey(pair.start.row, pair.start.col);
            const endK = nodeKey(pair.end.row, pair.end.col);
            const done =
              p.length >= 2 &&
              ((p[0] === startK && p[p.length - 1] === endK) ||
                (p[0] === endK && p[p.length - 1] === startK));
            return (
              <span
                key={pair.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold"
                style={{
                  backgroundColor: `${pair.color}${done ? '28' : '16'}`,
                  color: pair.color,
                  border: `1px solid ${pair.color}${done ? '80' : '40'}`,
                }}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: pair.color }} />
                {pair.name}
                {done ? ' ✓' : ''}
              </span>
            );
          })}
        </div>
        <span className="text-xs font-mono font-bold tabular-nums text-[#1769FF] dark:text-[#398BFF] shrink-0">
          {pctFilled}% filled
        </span>
      </div>

      {/* Board Surface */}
      <div
        className={`relative rounded-3xl p-4 sm:p-6 bg-gradient-to-br ${story.theme.boardBgLight} dark:${story.theme.boardBgDark} border border-white/90 dark:border-white/10 shadow-[0_24px_60px_-24px_rgba(23,105,255,0.22)] flex items-center justify-center`}
      >
        <div
          role="application"
          aria-label={`${story.introTitle} colour connect board. Connect matching pairs and fill every tile.`}
          className="relative w-full max-w-[440px] select-none rounded-3xl bg-white/92 dark:bg-[#132038]/92 border-2 border-[#DCEBFF] dark:border-white/15 overflow-hidden"
          style={{
            aspectRatio: `${width} / ${height}`,
            touchAction: 'none',
          }}
          onPointerDown={(e) => {
            if (isPaused || isSuccess) return;
            const key = hitTest(e.clientX, e.clientY, e.currentTarget);
            if (key) startFromCell(key);
          }}
          onPointerMove={(e) => {
            if (!activePairId || isPaused || isSuccess) return;
            const key = hitTest(e.clientX, e.clientY, e.currentTarget);
            if (key) extendToCell(key);
          }}
          onPointerUp={endDraw}
          onPointerCancel={endDraw}
          onPointerLeave={endDraw}
        >
          {/* SVG Glowing Connected Pipes */}
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
            aria-hidden="true"
          >
            {pairs.map((pair) => {
              const path = connectPaths[pair.id] ?? [];
              if (path.length < 2) return null;
              const pts = path
                .map((k) => {
                  const p = centerOf(k);
                  return `${p.x},${p.y}`;
                })
                .join(' ');
              return (
                <g key={pair.id}>
                  <polyline
                    points={pts}
                    fill="none"
                    stroke={pair.color}
                    strokeWidth="26"
                    strokeOpacity="0.22"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <polyline
                    points={pts}
                    fill="none"
                    stroke={pair.color}
                    strokeWidth="16"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <polyline
                    points={pts}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="4"
                    strokeOpacity="0.45"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="10 10"
                    className="animate-rr-dash"
                  />
                </g>
              );
            })}
          </svg>

          {/* Grid Cells & Matching Animal Endpoints */}
          <div
            className="absolute grid z-20"
            style={{
              left: `${(pad / width) * 100}%`,
              top: `${(pad / height) * 100}%`,
              width: `${((level.cols * cellSize) / width) * 100}%`,
              height: `${((level.rows * cellSize) / height) * 100}%`,
              gridTemplateColumns: `repeat(${level.cols}, 1fr)`,
              gridTemplateRows: `repeat(${level.rows}, 1fr)`,
            }}
          >
            {Array.from({ length: level.rows }).map((_, r) =>
              Array.from({ length: level.cols }).map((__, c) => {
                const key = nodeKey(r, c);
                const ep = endpointByKey.get(key);
                const owner = ownerByKey.get(key);
                return (
                  <button
                    key={key}
                    type="button"
                    data-node="true"
                    data-no-fx="true"
                    data-no-ripple="true"
                    data-node-key={key}
                    data-testid={`connect-${r}-${c}`}
                    aria-label={ep ? `${ep.name} endpoint` : `Tile ${r + 1},${c + 1}${owner ? ` (${owner.name})` : ' empty'}`}
                    className="relative flex items-center justify-center rounded-xl border border-[#1769FF]/10 cursor-pointer"
                    style={{
                      backgroundColor: owner ? `${owner.color}12` : 'transparent',
                    }}
                  >
                    {ep && (
                      <span
                        className={`${
                          level.cols >= 6 ? 'w-8 h-8 sm:w-10 sm:h-10 rounded-xl' : 'w-11 h-11 sm:w-12 sm:h-12 rounded-2xl'
                        } flex items-center justify-center shadow-md ring-2 ring-white transition-transform ${
                          activePairId === ep.id ? 'scale-110' : ''
                        }`}
                        style={{
                          background: ep.color,
                          boxShadow: `0 8px 18px -6px ${ep.color}AA`,
                        }}
                      >
                        <ConnectPairIcon icon={ep.icon} size={level.cols >= 6 ? 20 : 26} />
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
