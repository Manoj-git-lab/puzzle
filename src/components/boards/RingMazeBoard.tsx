import React, { useMemo, useRef, useState } from 'react';
import { RotateCcw, RotateCw } from 'lucide-react';
import { AnimalCharacter } from '../art/AnimalCharacters';
import { FortressKeepIcon } from '../art/NewModeArt';
import { getAnimalStory } from '../../game/animalStories';
import { edgeKey, nodeKey, parseNodeKey } from '../../game/engine';
import { isRingEdgeBlockedAtStep } from '../../game/solvers';
import { PuzzleLevel } from '../../game/types';

interface RingMazeBoardProps {
  level: PuzzleLevel;
  selectedPath: string[];
  hintNode?: string | null;
  invalidNode?: string | null;
  isPaused?: boolean;
  isJourneying?: boolean;
  overrideParentNode?: string | null;
  isSuccess?: boolean;
  onSelectNode: (key: string) => void;
  onDrawingChange?: (drawing: boolean) => void;
  onDrawRelease?: (finalPath: string[]) => void;
}

/**
 * Interactive concentric Ring Maze board.
 * Start on the outer rim and wind inward to the center sanctuary.
 * Supports mouse/touch drag, tap, and keyboard arrows (Up=inward, Down=outward, Left/Right=around).
 */
export const RingMazeBoard = React.memo(function RingMazeBoard({
  level,
  selectedPath,
  hintNode = null,
  invalidNode = null,
  isPaused = false,
  isJourneying = false,
  overrideParentNode = null,
  isSuccess = false,
  onSelectNode,
  onDrawingChange,
  onDrawRelease,
}: RingMazeBoardProps) {
  const story = useMemo(() => getAnimalStory(level), [level]);
  const rings = level.ringConfig?.rings ?? 3;
  const sectors = level.ringConfig?.sectors ?? 8;
  const startK = nodeKey(level.start.row, level.start.col);
  const endK = nodeKey(level.end.row, level.end.col);
  const activeParentK = overrideParentNode ?? selectedPath[selectedPath.length - 1] ?? startK;

  const [dragging, setDragging] = useState(false);
  const lastHoverRef = useRef<string | null>(null);
  const pathRef = useRef<string[]>(selectedPath);
  pathRef.current = selectedPath;

  const isSquare = level.ringConfig?.shape === 'square';
  const rotations = level.ringConfig?.rotations ?? [];
  const hasRotations = rotations.length > 0;
  const currentStep = Math.max(0, selectedPath.length - 1);

  const selectedPathSet = useMemo(() => new Set(selectedPath), [selectedPath]);

  const blockedEdges = useMemo(
    () => new Set((level.blockedEdges ?? []).map((e) => edgeKey(e.from, e.to))),
    [level.blockedEdges]
  );

  const isEdgeWall = (a: string, b: string) =>
    hasRotations
      ? isRingEdgeBlockedAtStep(level, a, b, currentStep, blockedEdges)
      : blockedEdges.has(edgeKey(a, b));

  // Polar layout geometry
  const size = 440;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 192;
  const centerR = 46;
  const bandW = (outerR - centerR) / rings;

  const ringOuterRadius = (r: number) => outerR - r * bandW;
  const ringInnerRadius = (r: number) => outerR - (r + 1) * bandW;
  const sectorStartAngle = (s: number) => (s / sectors) * Math.PI * 2 - Math.PI / 2;
  const sectorEndAngle = (s: number) => ((s + 1) / sectors) * Math.PI * 2 - Math.PI / 2;
  const sectorMidAngle = (s: number) => ((s + 0.5) / sectors) * Math.PI * 2 - Math.PI / 2;

  // Square fortress projection (maps angle cleanly onto square perimeter so 8 sectors align symmetrically)
  const squarePoint = (halfSize: number, angle: number) => {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const m = Math.max(Math.abs(dx), Math.abs(dy)) || 1;
    return {
      x: cx + (dx / m) * halfSize,
      y: cy + (dy / m) * halfSize,
    };
  };

  const ringPoint = (radius: number, angle: number) =>
    isSquare
      ? squarePoint(radius, angle)
      : { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius };

  const polar = ringPoint;

  const cellCenter = (key: string) => {
    const c = parseNodeKey(key);
    if (c.row === rings) return { x: cx, y: cy };
    const midR = (ringOuterRadius(c.row) + ringInnerRadius(c.row)) / 2;
    return ringPoint(midR, sectorMidAngle(c.col));
  };

  const arcWallPath = (radius: number, s: number) => {
    const p1 = ringPoint(radius, sectorStartAngle(s));
    const p2 = ringPoint(radius, sectorEndAngle(s));
    if (isSquare) return `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;
    return `M ${p1.x} ${p1.y} A ${radius} ${radius} 0 0 1 ${p2.x} ${p2.y}`;
  };

  const wedgePath = (r: number, s: number) => {
    const rOut = ringOuterRadius(r);
    const rIn = ringInnerRadius(r);
    const a1 = sectorStartAngle(s);
    const a2 = sectorEndAngle(s);
    const p1 = ringPoint(rOut, a1);
    const p2 = ringPoint(rOut, a2);
    const p3 = ringPoint(rIn, a2);
    const p4 = ringPoint(rIn, a1);
    if (isSquare) {
      return `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y} L ${p3.x} ${p3.y} L ${p4.x} ${p4.y} Z`;
    }
    return `M ${p1.x} ${p1.y} A ${rOut} ${rOut} 0 0 1 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${rIn} ${rIn} 0 0 0 ${p4.x} ${p4.y} Z`;
  };

  const glowPoints = useMemo(() => {
    return selectedPath
      .map((k) => {
        const p = cellCenter(k);
        return `${p.x},${p.y}`;
      })
      .join(' ');
  }, [selectedPath, rings, sectors, isSquare]);

  const hitTestCell = (clientX: number, clientY: number, svgEl: SVGSVGElement): string | null => {
    const rect = svgEl.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * size;
    const y = ((clientY - rect.top) / rect.height) * size;
    const dx = x - cx;
    const dy = y - cy;
    const dist = isSquare ? Math.max(Math.abs(dx), Math.abs(dy)) : Math.hypot(dx, dy);
    if (dist <= centerR) return nodeKey(rings, 0);
    if (dist > outerR + 12) return null;
    const ringIdx = Math.min(rings - 1, Math.max(0, Math.floor((outerR - dist) / bandW)));
    let angle = Math.atan2(dy, dx) + Math.PI / 2;
    if (angle < 0) angle += Math.PI * 2;
    const sectorIdx = Math.min(sectors - 1, Math.floor((angle / (Math.PI * 2)) * sectors));
    return nodeKey(ringIdx, sectorIdx);
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isPaused || isJourneying || isSuccess) return;
    const key = hitTestCell(e.clientX, e.clientY, e.currentTarget);
    if (!key) return;
    setDragging(true);
    onDrawingChange?.(true);
    lastHoverRef.current = key;
    onSelectNode(key);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging || isPaused || isJourneying || isSuccess) return;
    const key = hitTestCell(e.clientX, e.clientY, e.currentTarget);
    if (!key || key === lastHoverRef.current) return;
    lastHoverRef.current = key;
    onSelectNode(key);
  };

  const endDrag = () => {
    if (!dragging) return;
    setDragging(false);
    onDrawingChange?.(false);
    lastHoverRef.current = null;
    if (pathRef.current[pathRef.current.length - 1] === endK) {
      onDrawRelease?.(pathRef.current);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (isPaused || isJourneying || isSuccess) return;
    const tail = parseNodeKey(selectedPath[selectedPath.length - 1] ?? startK);
    if (tail.row === rings) return;
    let next: string | null = null;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      next = nodeKey(tail.row, (tail.col + 1) % sectors);
    } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      next = nodeKey(tail.row, (tail.col - 1 + sectors) % sectors);
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      next = tail.row < rings - 1 ? nodeKey(tail.row + 1, tail.col) : nodeKey(rings, 0);
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      if (tail.row > 0) next = nodeKey(tail.row - 1, tail.col);
    }
    if (!next) return;
    e.preventDefault();
    onSelectNode(next);
  };

  const parentPos = cellCenter(activeParentK);
  const babyPos = { x: cx, y: cy };
  const wallStroke = isSquare ? '#1E293B' : '#0F766E';

  return (
    <div className="space-y-2.5">
      {hasRotations && (
        <div className="rr-glass-control rounded-2xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2.5 text-[#334155] dark:text-[#CBD5E1]">
            {rotations.map((rule) => {
              const rem = rule.stepInterval - (currentStep % rule.stepInterval);
              const label = rule.ring === 0 ? 'Outer' : rule.ring === 1 ? 'Middle' : `Ring ${rule.ring + 1}`;
              return (
                <span key={rule.ring} className="inline-flex items-center gap-1 font-semibold">
                  {rule.direction === 1 ? (
                    <RotateCw className="w-3.5 h-3.5 text-[#1769FF]" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5 text-[#10B981]" />
                  )}
                  <span>
                    {label}: shifts in {rem}
                  </span>
                </span>
              );
            })}
          </div>
          <span className="font-mono font-bold tabular-nums text-[#1769FF] dark:text-[#398BFF]">
            Step {currentStep}
          </span>
        </div>
      )}

      <div
        className={`relative rounded-3xl p-4 sm:p-6 bg-gradient-to-br ${story.theme.boardBgLight} dark:${story.theme.boardBgDark} border border-white/90 dark:border-white/10 shadow-[0_24px_60px_-24px_rgba(23,105,255,0.22)] flex items-center justify-center`}
      >
        <div
          tabIndex={0}
          role="application"
          aria-label={`${story.introTitle} ${isSquare ? 'square rotating ring fortress' : 'concentric ring maze'}. Draw inward or use arrow keys.`}
          onKeyDown={handleKeyDown}
          className="relative w-full max-w-[440px] aspect-square outline-none select-none"
        >
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full h-full"
            style={{ touchAction: 'none' }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerLeave={endDrag}
          >

            {/* Soft circular or square fortress backdrop */}
            {isSquare ? (
              <rect
                x={cx - (outerR + 8)}
                y={cy - (outerR + 8)}
                width={(outerR + 8) * 2}
                height={(outerR + 8) * 2}
                rx="16"
                fill="#FFFFFF"
                fillOpacity="0.9"
                stroke="#CBD5E1"
                strokeWidth="2.5"
              />
            ) : (
              <circle cx={cx} cy={cy} r={outerR + 8} fill="#FFFFFF" fillOpacity="0.88" stroke="#DCEBFF" strokeWidth="2" />
            )}

            {/* Interactive ring wedges */}
            {Array.from({ length: rings }).map((_, r) =>
              Array.from({ length: sectors }).map((__, s) => {
                const key = nodeKey(r, s);
                const inPath = selectedPathSet.has(key);
                const isHint = hintNode === key;
                const isInvalid = invalidNode === key;
                const isStart = key === startK;
                return (
                  <path
                    key={key}
                    d={wedgePath(r, s)}
                    data-node="true"
                    data-testid={`ring-${r}-${s}`}
                    fill={
                      isInvalid
                        ? 'rgba(240,82,101,0.28)'
                        : isHint
                          ? 'rgba(254,243,199,0.95)'
                          : isStart
                            ? 'rgba(32,201,151,0.16)'
                            : inPath
                              ? 'rgba(220,235,255,0.68)'
                              : r % 2 === 0
                                ? isSquare
                                  ? 'rgba(241,245,249,0.92)'
                                  : 'rgba(248,251,255,0.9)'
                                : 'rgba(255,255,255,0.95)'
                    }
                    stroke={isSquare ? 'rgba(51,65,85,0.12)' : 'rgba(23,105,255,0.08)'}
                    strokeWidth="1"
                    className="cursor-pointer transition-colors"
                  />
                );
              })
            )}

            {/* Center sanctuary / Keep */}
            {isSquare ? (
              <rect
                x={cx - centerR}
                y={cy - centerR}
                width={centerR * 2}
                height={centerR * 2}
                rx="10"
                data-testid={`ring-${rings}-0`}
                fill={selectedPathSet.has(endK) ? 'rgba(32,201,151,0.22)' : 'rgba(16,185,129,0.12)'}
                stroke={story.theme.accentHex}
                strokeWidth="2.5"
                strokeOpacity="0.45"
              />
            ) : (
              <circle
                cx={cx}
                cy={cy}
                r={centerR}
                data-testid={`ring-${rings}-0`}
                fill={selectedPathSet.has(endK) ? 'rgba(32,201,151,0.22)' : 'rgba(23,105,255,0.10)'}
                stroke={story.theme.accentHex}
                strokeWidth="2"
                strokeOpacity="0.35"
              />
            )}

          {/* Glowing path trail (layered strokes avoid costly SVG blur filters) */}
          {selectedPath.length >= 2 && (
            <g className="pointer-events-none">
              <polyline
                points={glowPoints}
                fill="none"
                stroke={story.theme.pathEnd}
                strokeWidth="17"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.16"
              />
              <polyline
                points={glowPoints}
                fill="none"
                stroke={story.theme.pathEnd}
                strokeWidth="11"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.28"
              />
              <polyline
                points={glowPoints}
                fill="none"
                stroke={story.theme.pathStart}
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="9 5"
                className="animate-rr-dash"
              />
            </g>
          )}

          {/* Outer ring rim */}
          {isSquare ? (
            <rect
              x={cx - outerR}
              y={cy - outerR}
              width={outerR * 2}
              height={outerR * 2}
              rx="10"
              fill="none"
              stroke={wallStroke}
              strokeWidth="6"
              strokeOpacity="0.85"
            />
          ) : (
            <circle cx={cx} cy={cy} r={outerR} fill="none" stroke={story.theme.accentHex} strokeWidth="5.5" strokeOpacity="0.8" />
          )}

          {/* Blocked curved arc / straight fortress walls & radial walls (step-reactive for rotating rings!) */}
          {Array.from({ length: rings }).map((_, r) =>
            Array.from({ length: sectors }).map((__, s) => {
              const items: React.ReactNode[] = [];
              // Radial wall between (r,s) and (r, s+1)
              const sNext = (s + 1) % sectors;
              if (isEdgeWall(nodeKey(r, s), nodeKey(r, sNext))) {
                const ang = sectorEndAngle(s);
                const p1 = polar(ringInnerRadius(r), ang);
                const p2 = polar(ringOuterRadius(r), ang);
                items.push(
                  <line
                    key={`rad-${r}-${s}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={wallStroke}
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                );
              }
              // Arc/fortress wall between (r,s) and inner ring (r+1, s) or center
              const innerTarget = r + 1 < rings ? nodeKey(r + 1, s) : nodeKey(rings, 0);
              if (isEdgeWall(nodeKey(r, s), innerTarget)) {
                items.push(
                  <path
                    key={`arc-${r}-${s}`}
                    d={arcWallPath(ringInnerRadius(r), s)}
                    fill="none"
                    stroke={wallStroke}
                    strokeWidth="5.5"
                    strokeLinecap="round"
                  />
                );
              }
              return items;
            })
          )}
        </svg>

        {/* Baby / Keep waiting in the center */}
        {activeParentK !== endK && (
          <div
            className="absolute pointer-events-none flex items-center justify-center"
            style={{
              left: `${(babyPos.x / size) * 100}%`,
              top: `${(babyPos.y / size) * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            {isSquare ? (
              <div className="relative flex items-center justify-center">
                <FortressKeepIcon size={46} />
                <span className="absolute -bottom-1 -right-1">
                  <AnimalCharacter
                    species={story.species}
                    role="baby"
                    state={isSuccess ? 'celebrating' : 'idle'}
                    size={22}
                  />
                </span>
              </div>
            ) : (
              <AnimalCharacter
                species={story.species}
                role="baby"
                state={isSuccess ? 'celebrating' : 'idle'}
                size={44}
              />
            )}
          </div>
        )}

        {/* Active parent smoothly following around the rings */}
        <div
          className="absolute pointer-events-none transition-all duration-150 ease-out flex items-center justify-center"
          style={{
            left: `${(parentPos.x / size) * 100}%`,
            top: `${(parentPos.y / size) * 100}%`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <AnimalCharacter
            species={story.species}
            role="parent"
            state={isSuccess ? 'celebrating' : isJourneying ? 'walking' : 'idle'}
            size={44}
          />
        </div>
        </div>
      </div>
    </div>
  );
});
