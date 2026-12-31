import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Star, X } from 'lucide-react';
import { getAnimalStory, TravelMode } from '../../game/animalStories';
import {
  areOrthogonallyAdjacent,
  buildBlockedSets,
  edgeKey,
  nodeKey,
  parseNodeKey,
} from '../../game/engine';
import { PuzzleLevel } from '../../game/types';
import { AnimalAnimState, AnimalCharacter } from '../art/AnimalCharacters';
import { BiomeAmbientLayer, BIOME_FRAME_CLASSES, BiomeObstacle } from '../art/BiomeDecor';

function travelModeToAnim(mode: TravelMode): AnimalAnimState {
  switch (mode) {
    case 'run':
      return 'running';
    case 'waddle':
      return 'waddling';
    case 'slide':
      return 'sliding';
    case 'swim':
      return 'swimming';
    case 'fly':
      return 'flying';
    case 'hop':
      return 'hopping';
    case 'climb':
      return 'climbing';
    case 'swing':
      return 'swinging';
    default:
      return 'walking';
  }
}

interface DrawPoint {
  x: number;
  y: number;
}

interface SparkDot {
  id: number;
  x: number;
  y: number;
  color: string;
}

interface MazeBoardProps {
  level: PuzzleLevel;
  selectedPath: string[];
  hintNode?: string | null;
  invalidNode?: string | null;
  isPaused?: boolean;
  isSuccess?: boolean;
  isJourneying?: boolean;
  overrideParentNode?: string | null;
  checkpointsHit?: string[];
  nearMissNodes?: string[];
  showCoords?: boolean;
  highContrast?: boolean;
  compact?: boolean;
  onSelectNode: (key: string, meta?: { viaDraw?: boolean }) => void;
  onDrawStart?: () => void;
  onDrawingChange?: (drawing: boolean) => void;
  onDrawObstacle?: (key: string, kind: 'node' | 'edge') => void;
  onDrawRelease?: (reachedEnd: boolean, currentPathLength: number, finalPath: string[]) => void;
  onCheckpointHit?: (key: string) => void;
  onNearMiss?: (keys: string[]) => void;
  onResume?: () => void;
}

export const MazeBoard = React.memo(function MazeBoard({
  level,
  selectedPath,
  hintNode = null,
  invalidNode = null,
  isPaused = false,
  isSuccess = false,
  isJourneying = false,
  overrideParentNode = null,
  checkpointsHit = [],
  nearMissNodes = [],
  showCoords = false,
  highContrast = false,
  compact = false,
  onSelectNode,
  onDrawStart,
  onDrawingChange,
  onDrawObstacle,
  onDrawRelease,
  onCheckpointHit,
  onNearMiss,
  onResume,
}: MazeBoardProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [freehandPoints, setFreehandPoints] = useState<DrawPoint[]>([]);
  const [activeTip, setActiveTip] = useState<DrawPoint | null>(null);
  const [sparks, setSparks] = useState<SparkDot[]>([]);
  const [localObstacleFlash, setLocalObstacleFlash] = useState<string | null>(null);
  const [facing, setFacing] = useState<'right' | 'left'>('right');
  const [isMoving, setIsMoving] = useState(false);

  const prevParentRef = useRef<string | null>(null);
  const moveTimerRef = useRef<number | null>(null);
  const sparkSeqRef = useRef(0);
  const sparkClearTimerRef = useRef<number | null>(null);
  const obstacleClearTimerRef = useRef<number | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);

  // Refs synced to current path so fast pointer drags never drop/duplicate steps
  const localPathRef = useRef<string[]>(selectedPath);
  const checkpointsHitRef = useRef<Set<string>>(new Set(checkpointsHit));
  const lastNearMissRef = useRef<{ cell: string; at: number }>({ cell: '', at: 0 });
  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startKey: string | null;
    didAdvance: boolean;
    lastX: number;
    lastSparkAt: number;
    lastObstacleKey: string;
    lastObstacleAt: number;
  }>({
    active: false,
    pointerId: null,
    startKey: null,
    didAdvance: false,
    lastX: 0,
    lastSparkAt: 0,
    lastObstacleKey: '',
    lastObstacleAt: 0,
  });

  useEffect(() => {
    localPathRef.current = selectedPath;
  }, [selectedPath]);

  useEffect(() => {
    checkpointsHitRef.current = new Set(checkpointsHit);
  }, [checkpointsHit]);

  useEffect(() => {
    onDrawingChange?.(isDragging);
    return () => {
      if (isDragging) onDrawingChange?.(false);
    };
  }, [isDragging, onDrawingChange]);

  const story = useMemo(() => getAnimalStory(level), [level]);
  const startK = nodeKey(level.start.row, level.start.col);
  const endK = nodeKey(level.end.row, level.end.col);

  const { blockedNodes, blockedEdges } = useMemo(() => buildBlockedSets(level), [level]);

  const checkpointSet = useMemo(() => {
    const s = new Set<string>();
    (level.checkpoints ?? []).forEach((cp) => s.add(nodeKey(cp.row, cp.col)));
    return s;
  }, [level.checkpoints]);

  const nearMissSet = useMemo(() => new Set(nearMissNodes), [nearMissNodes]);
  const checkpointHitSet = useMemo(() => new Set(checkpointsHit), [checkpointsHit]);

  const pathIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    selectedPath.forEach((k, idx) => map.set(k, idx));
    return map;
  }, [selectedPath]);

  const currentTail = selectedPath.length > 0 ? selectedPath[selectedPath.length - 1] : null;
  const parentNodeKey = overrideParentNode ?? currentTail ?? startK;
  const parentCoord = useMemo(() => parseNodeKey(parentNodeKey), [parentNodeKey]);

  const babyDistance =
    Math.abs(parentCoord.row - level.end.row) + Math.abs(parentCoord.col - level.end.col);
  const babyNear = babyDistance <= 2;
  const parentAtBaby = parentNodeKey === endK;

  // Reset visual state when switching levels
  useEffect(() => {
    prevParentRef.current = startK;
    setFacing('right');
    setIsMoving(false);
    setIsDragging(false);
    setFreehandPoints([]);
    setActiveTip(null);
    setSparks([]);
    setLocalObstacleFlash(null);
    dragRef.current.active = false;
    dragRef.current.pointerId = null;
  }, [level.id, startK]);

  // Smooth directional turning & travel animation whenever the parent moves
  useEffect(() => {
    const prev = prevParentRef.current;
    if (prev && prev !== parentNodeKey) {
      const pCoord = parseNodeKey(prev);
      if (parentCoord.col < pCoord.col) setFacing('left');
      else if (parentCoord.col > pCoord.col) setFacing('right');

      setIsMoving(true);
      if (moveTimerRef.current) window.clearTimeout(moveTimerRef.current);
      moveTimerRef.current = window.setTimeout(
        () => setIsMoving(false),
        isJourneying ? 260 : 380
      );
    }
    prevParentRef.current = parentNodeKey;
  }, [parentNodeKey, parentCoord.col, isJourneying]);

  useEffect(() => {
    return () => {
      if (moveTimerRef.current) window.clearTimeout(moveTimerRef.current);
      if (sparkClearTimerRef.current) window.clearTimeout(sparkClearTimerRef.current);
      if (obstacleClearTimerRef.current) window.clearTimeout(obstacleClearTimerRef.current);
    };
  }, []);

  const parentAnimState: AnimalAnimState = isSuccess
    ? 'celebrating'
    : isMoving || isJourneying || isDragging
      ? travelModeToAnim(story.travelMode)
      : 'idle';

  const babyAnimState: AnimalAnimState = isSuccess
    ? 'celebrating'
    : isJourneying && babyDistance <= 3
      ? 'waving'
      : babyNear
        ? 'waving'
        : 'idle';

  const reachableNext = useMemo(() => {
    const set = new Set<string>();
    if (!currentTail) {
      set.add(startK);
      return set;
    }
    const { row, col } = parseNodeKey(currentTail);
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of dirs) {
      const nr = row + dr;
      const nc = col + dc;
      if (nr < 0 || nr >= level.rows || nc < 0 || nc >= level.cols) continue;
      const nk = nodeKey(nr, nc);
      if (blockedNodes.has(nk)) continue;
      if (blockedEdges.has(edgeKey(currentTail, nk))) continue;
      if (pathIndexMap.has(nk)) continue;
      set.add(nk);
    }
    return set;
  }, [currentTail, startK, level.rows, level.cols, blockedNodes, blockedEdges, pathIndexMap]);

  const cellUnit = 100;
  const vbWidth = level.cols * cellUnit;
  const vbHeight = level.rows * cellUnit;

  const polylinePoints = useMemo(() => {
    return selectedPath
      .map((k) => {
        const { row, col } = parseNodeKey(k);
        return `${col * cellUnit + 50},${row * cellUnit + 50}`;
      })
      .join(' ');
  }, [selectedPath]);

  const freehandSvgPoints = useMemo(
    () => freehandPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    [freehandPoints]
  );

  const hoverPreviewLine = useMemo(() => {
    if (isDragging || isJourneying || !hoveredKey || !currentTail || !reachableNext.has(hoveredKey)) {
      return null;
    }
    const from = parseNodeKey(currentTail);
    const to = parseNodeKey(hoveredKey);
    return {
      x1: from.col * cellUnit + 50,
      y1: from.row * cellUnit + 50,
      x2: to.col * cellUnit + 50,
      y2: to.row * cellUnit + 50,
    };
  }, [isDragging, isJourneying, hoveredKey, currentTail, reachableNext]);

  const triggerObstacleFlash = useCallback(
    (key: string, kind: 'node' | 'edge') => {
      const now = Date.now();
      if (dragRef.current.lastObstacleKey === key && now - dragRef.current.lastObstacleAt < 650) {
        return;
      }
      dragRef.current.lastObstacleKey = key;
      dragRef.current.lastObstacleAt = now;
      setLocalObstacleFlash(key);
      if (obstacleClearTimerRef.current) window.clearTimeout(obstacleClearTimerRef.current);
      obstacleClearTimerRef.current = window.setTimeout(
        () => setLocalObstacleFlash((curr) => (curr === key ? null : curr)),
        480
      );
      if (onDrawObstacle) {
        onDrawObstacle(key, kind);
      } else {
        onSelectNode(key, { viaDraw: true });
      }
    },
    [onDrawObstacle, onSelectNode]
  );

  const projectPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = gridContainerRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const relX = (clientX - rect.left) / rect.width;
      const relY = (clientY - rect.top) / rect.height;
      const clampedRelX = Math.max(0, Math.min(1, relX));
      const clampedRelY = Math.max(0, Math.min(1, relY));
      const svgX = clampedRelX * vbWidth;
      const svgY = clampedRelY * vbHeight;
      const inside = relX >= 0 && relX <= 1 && relY >= 0 && relY <= 1;
      const col = Math.min(level.cols - 1, Math.max(0, Math.floor(relX * level.cols)));
      const row = Math.min(level.rows - 1, Math.max(0, Math.floor(relY * level.rows)));
      const fracX = relX * level.cols - col;
      const fracY = relY * level.rows - row;
      return { svgX, svgY, row, col, key: nodeKey(row, col), inside, fracX, fracY };
    },
    [vbWidth, vbHeight, level.cols, level.rows]
  );

  const spawnSpark = useCallback(
    (x: number, y: number) => {
      const palette = ['#FFFFFF', '#398BFF', '#20C997', story.theme.accentHex];
      const next: SparkDot = {
        id: ++sparkSeqRef.current,
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        color: palette[sparkSeqRef.current % palette.length],
      };
      setSparks((prev) => [...prev.slice(-14), next]);
      if (sparkClearTimerRef.current) window.clearTimeout(sparkClearTimerRef.current);
      sparkClearTimerRef.current = window.setTimeout(() => setSparks([]), 520);
    },
    [story.theme.accentHex]
  );

  const checkNearMiss = useCallback(
    (k: string) => {
      if (!onNearMiss) return;
      const now = Date.now();
      if (lastNearMissRef.current.cell === k && now - lastNearMissRef.current.at < 700) return;
      const { row, col } = parseNodeKey(k);
      const adjBlocked: string[] = [];
      for (const [dr, dc] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        const nr = row + dr;
        const nc = col + dc;
        if (nr < 0 || nr >= level.rows || nc < 0 || nc >= level.cols) continue;
        const nk = nodeKey(nr, nc);
        if (blockedNodes.has(nk)) adjBlocked.push(nk);
      }
      if (adjBlocked.length > 0) {
        lastNearMissRef.current = { cell: k, at: now };
        onNearMiss(adjBlocked);
      }
    },
    [onNearMiss, level.rows, level.cols, blockedNodes]
  );

  const handleBoardPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isPaused || isSuccess || isJourneying) return;
      // Only primary mouse button (allow all touch/pen pointers)
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const proj = projectPointer(e.clientX, e.clientY);
      if (!proj || !proj.inside) return;

      const k = proj.key;
      const path = localPathRef.current;
      const tail = path.length > 0 ? path[path.length - 1] : null;

      if (blockedNodes.has(k)) {
        triggerObstacleFlash(k, 'node');
        return;
      }

      const startDrag = (startKey: string, initialDidAdvance: boolean) => {
        dragRef.current = {
          active: true,
          pointerId: e.pointerId,
          startKey,
          didAdvance: initialDidAdvance,
          lastX: proj.svgX,
          lastSparkAt: Date.now(),
          lastObstacleKey: '',
          lastObstacleAt: 0,
        };
        setIsDragging(true);
        setFreehandPoints([{ x: proj.svgX, y: proj.svgY }]);
        setActiveTip({ x: proj.svgX, y: proj.svgY });
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Pointer capture optional on synthetic/older browsers
        }
        onDrawStart?.();
      };

      // Pressing on start, current tail, or any already-selected node begins a continuous draw
      if (!tail) {
        if (k === startK) {
          localPathRef.current = [startK];
          onSelectNode(startK, { viaDraw: true });
          startDrag(startK, true);
        } else {
          onSelectNode(k);
        }
        return;
      }

      if (k === tail || path.includes(k)) {
        startDrag(k, false);
        return;
      }

      // Pressing directly on an open adjacent node steps immediately AND allows continuing the drag
      if (areOrthogonallyAdjacent(tail, k)) {
        if (blockedEdges.has(edgeKey(tail, k))) {
          triggerObstacleFlash(k, 'edge');
          return;
        }
        const nextPath = [...path, k];
        localPathRef.current = nextPath;
        onSelectNode(k, { viaDraw: true });
        if (checkpointSet.has(k) && !checkpointsHitRef.current.has(k)) {
          checkpointsHitRef.current.add(k);
          onCheckpointHit?.(k);
        }
        checkNearMiss(k);
        startDrag(k, true);
        return;
      }

      // Clicking a distant invalid cell triggers standard feedback
      onSelectNode(k);
    },
    [
      isPaused,
      isSuccess,
      isJourneying,
      projectPointer,
      blockedNodes,
      blockedEdges,
      startK,
      triggerObstacleFlash,
      onDrawStart,
      onSelectNode,
      checkpointSet,
      onCheckpointHit,
      checkNearMiss,
    ]
  );

  const handleBoardPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const proj = projectPointer(e.clientX, e.clientY);
      if (!proj) return;
      setHoveredKey(proj.inside ? proj.key : null);

      const drag = dragRef.current;
      if (!drag.active || isPaused || isSuccess || isJourneying) return;

      // Prevent accidental scroll while drawing on touch devices
      if (e.cancelable) e.preventDefault();

      // Update facing from live pointer horizontal direction
      const dx = proj.svgX - drag.lastX;
      if (dx > 5) {
        setFacing('right');
        drag.lastX = proj.svgX;
      } else if (dx < -5) {
        setFacing('left');
        drag.lastX = proj.svgX;
      }

      setActiveTip({ x: proj.svgX, y: proj.svgY });
      setFreehandPoints((prev) => {
        const last = prev[prev.length - 1];
        if (!last || Math.hypot(proj.svgX - last.x, proj.svgY - last.y) >= 4.5) {
          const next = [...prev, { x: proj.svgX, y: proj.svgY }];
          return next.length > 200 ? next.slice(next.length - 200) : next;
        }
        return prev;
      });

      const now = Date.now();
      if (now - drag.lastSparkAt > 55) {
        drag.lastSparkAt = now;
        spawnSpark(proj.svgX, proj.svgY);
      }

      if (!proj.inside) return;
      const k = proj.key;
      const path = localPathRef.current;
      const tail = path.length > 0 ? path[path.length - 1] : null;

      if (blockedNodes.has(k)) {
        triggerObstacleFlash(k, 'node');
        return;
      }

      if (!tail) return;
      if (k === tail) return;

      // Backtrack smoothly when pointer moves firmly back onto an earlier path tile
      const existingIdx = path.indexOf(k);
      if (existingIdx !== -1) {
        const distFromCenter = Math.hypot(proj.fracX - 0.5, proj.fracY - 0.5);
        if (distFromCenter < 0.36) {
          const trimmed = path.slice(0, existingIdx + 1);
          localPathRef.current = trimmed;
          drag.didAdvance = true;
          onSelectNode(k, { viaDraw: true });
        }
        return;
      }

      // Advance across open orthogonally adjacent nodes
      if (areOrthogonallyAdjacent(tail, k)) {
        if (blockedEdges.has(edgeKey(tail, k))) {
          triggerObstacleFlash(k, 'edge');
          return;
        }
        const nextPath = [...path, k];
        localPathRef.current = nextPath;
        drag.didAdvance = true;
        onSelectNode(k, { viaDraw: true });
        if (checkpointSet.has(k) && !checkpointsHitRef.current.has(k)) {
          checkpointsHitRef.current.add(k);
          onCheckpointHit?.(k);
        }
        checkNearMiss(k);
      }
    },
    [
      projectPointer,
      isPaused,
      isSuccess,
      isJourneying,
      spawnSpark,
      blockedNodes,
      blockedEdges,
      triggerObstacleFlash,
      onSelectNode,
      checkpointSet,
      onCheckpointHit,
      checkNearMiss,
    ]
  );

  const finishDrag = useCallback(
    (e?: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag.active) return;

      if (e && drag.pointerId !== null) {
        try {
          if (e.currentTarget.hasPointerCapture?.(drag.pointerId)) {
            e.currentTarget.releasePointerCapture(drag.pointerId);
          }
        } catch {
          // ignore release errors
        }
      }

      const path = localPathRef.current;
      const tail = path.length > 0 ? path[path.length - 1] : null;
      const wasClickBacktrack =
        !drag.didAdvance && drag.startKey && drag.startKey !== tail && path.includes(drag.startKey);

      drag.active = false;
      drag.pointerId = null;
      setIsDragging(false);
      setFreehandPoints([]);
      setActiveTip(null);

      if (wasClickBacktrack && drag.startKey) {
        const idx = path.indexOf(drag.startKey);
        if (idx !== -1) {
          localPathRef.current = path.slice(0, idx + 1);
          onSelectNode(drag.startKey);
        }
        return;
      }

      const reachedEnd = tail === endK;
      if (drag.didAdvance || reachedEnd) {
        onDrawRelease?.(reachedEnd, path.length, [...path]);
      }
    },
    [endK, onSelectNode, onDrawRelease]
  );

  const handleKeyNavigation = (e: React.KeyboardEvent, row: number, col: number) => {
    let nr = row;
    let nc = col;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') nr -= 1;
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') nr += 1;
    else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') nc -= 1;
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') nc += 1;
    else return;

    e.preventDefault();
    if (nr < 0 || nr >= level.rows || nc < 0 || nc >= level.cols) return;
    const targetBtn = boardRef.current?.querySelector<HTMLButtonElement>(
      `[data-node="${nodeKey(nr, nc)}"]`
    );
    targetBtn?.focus();
  };

  const maxBoardPx = compact
    ? 'max-w-[340px]'
    : level.cols >= 8
      ? 'max-w-[590px]'
      : level.cols >= 6
        ? 'max-w-[550px]'
        : 'max-w-[470px]';

  const characterPx = compact
    ? Math.max(26, Math.round(145 / Math.max(level.cols, level.rows)))
    : level.cols >= 8
      ? 40
      : level.cols >= 6
        ? 48
        : 56;

  return (
    <div className={`relative mx-auto w-full ${maxBoardPx} select-none`}>
      <div
        ref={boardRef}
        role="grid"
        aria-label={`${level.title} — ${story.familyTitle} in ${story.biomeLabel}, ${level.rows} rows by ${level.cols} columns`}
        style={{
          borderColor: isSuccess ? 'rgba(32,201,151,0.72)' : story.theme.borderTint,
        }}
        className={`relative rounded-[28px] p-3.5 sm:p-5 border backdrop-blur-[14px] transition-all duration-300 bg-gradient-to-br ${
          isSuccess
            ? 'from-white/96 via-[#ECFCF5]/95 to-[#E2F7EE]/95 dark:from-[#0E2528] dark:via-[#0D2129] dark:to-[#0A1F21] shadow-[0_24px_60px_-16px_rgba(32,201,151,0.4)]'
            : highContrast
              ? 'bg-white dark:bg-[#050811] border-2 border-[#1769FF]/50 dark:border-white/35 shadow-[0_20px_50px_-16px_rgba(23,105,255,0.22)]'
              : `${BIOME_FRAME_CLASSES[story.biome]} shadow-[0_22px_54px_-18px_rgba(23,105,255,0.2)]`
        }`}
      >
        {/* Biome ambient floating particles */}
        {!highContrast && <BiomeAmbientLayer biome={story.biome} />}

        <div
          ref={gridContainerRef}
          onPointerDown={handleBoardPointerDown}
          onPointerMove={handleBoardPointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onPointerLeave={() => {
            if (!dragRef.current.active) setHoveredKey(null);
          }}
          className={`relative w-full ${isDragging ? 'cursor-grabbing' : 'cursor-crosshair'}`}
          style={{
            aspectRatio: `${level.cols} / ${level.rows}`,
            touchAction: 'none',
          }}
        >
          {/* SVG Conduit Layer (cleanly sits behind opaque node buttons) */}
          <svg
            viewBox={`0 0 ${vbWidth} ${vbHeight}`}
            className="absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id={`rr-path-grad-${level.id}`}
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1="0"
                x2={vbWidth}
                y2={vbHeight}
              >
                <stop offset="0%" stopColor={isSuccess ? '#20C997' : story.theme.pathStart} />
                <stop offset="100%" stopColor={isSuccess ? '#398BFF' : story.theme.pathEnd} />
              </linearGradient>
            </defs>

            {/* Open corridors & red sealed bridge gates */}
            {Array.from({ length: level.rows }).map((_, r) =>
              Array.from({ length: level.cols }).map((__, c) => {
                const k = nodeKey(r, c);
                if (blockedNodes.has(k)) return null;
                const lines: React.ReactNode[] = [];
                if (c + 1 < level.cols) {
                  const nk = nodeKey(r, c + 1);
                  if (!blockedNodes.has(nk)) {
                    const sealed = blockedEdges.has(edgeKey(k, nk));
                    if (sealed) {
                      lines.push(
                        <g key={`se-h-${k}`}>
                          <line
                            x1={c * 100 + 82}
                            y1={r * 100 + 50}
                            x2={(c + 1) * 100 + 18}
                            y2={r * 100 + 50}
                            stroke="#F05265"
                            strokeWidth="6"
                            strokeDasharray="6 6"
                          />
                          <line
                            x1={c * 100 + 100}
                            y1={r * 100 + 26}
                            x2={c * 100 + 100}
                            y2={r * 100 + 74}
                            stroke="#F05265"
                            strokeWidth="8"
                            strokeLinecap="round"
                          />
                        </g>
                      );
                    } else {
                      lines.push(
                        <line
                          key={`e-h-${k}`}
                          x1={c * 100 + 50}
                          y1={r * 100 + 50}
                          x2={(c + 1) * 100 + 50}
                          y2={r * 100 + 50}
                          stroke="currentColor"
                          strokeWidth="3.5"
                          className="text-[#C7DDFB] dark:text-[#398BFF]/24"
                        />
                      );
                    }
                  }
                }
                if (r + 1 < level.rows) {
                  const nk = nodeKey(r + 1, c);
                  if (!blockedNodes.has(nk)) {
                    const sealed = blockedEdges.has(edgeKey(k, nk));
                    if (sealed) {
                      lines.push(
                        <g key={`se-v-${k}`}>
                          <line
                            x1={c * 100 + 50}
                            y1={r * 100 + 82}
                            x2={c * 100 + 50}
                            y2={(r + 1) * 100 + 18}
                            stroke="#F05265"
                            strokeWidth="6"
                            strokeDasharray="6 6"
                          />
                          <line
                            x1={c * 100 + 26}
                            y1={r * 100 + 100}
                            x2={c * 100 + 74}
                            y2={r * 100 + 100}
                            stroke="#F05265"
                            strokeWidth="8"
                            strokeLinecap="round"
                          />
                        </g>
                      );
                    } else {
                      lines.push(
                        <line
                          key={`e-v-${k}`}
                          x1={c * 100 + 50}
                          y1={r * 100 + 50}
                          x2={c * 100 + 50}
                          y2={(r + 1) * 100 + 50}
                          stroke="currentColor"
                          strokeWidth="3.5"
                          className="text-[#C7DDFB] dark:text-[#398BFF]/24"
                        />
                      );
                    }
                  }
                }
                return lines;
              })
            )}

            {/* Hover preview line */}
            {hoverPreviewLine && !isPaused && (
              <line
                {...hoverPreviewLine}
                stroke={story.theme.accentHex}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray="10 10"
                opacity="0.72"
              />
            )}

            {/* Selected glowing route polyline */}
            {selectedPath.length > 1 && (
              <>
                <polyline
                  points={polylinePoints}
                  fill="none"
                  stroke={`url(#rr-path-grad-${level.id})`}
                  strokeWidth="24"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.16"
                />
                <polyline
                  points={polylinePoints}
                  fill="none"
                  stroke={`url(#rr-path-grad-${level.id})`}
                  strokeWidth="17"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.3"
                />
                <polyline
                  points={polylinePoints}
                  fill="none"
                  stroke={`url(#rr-path-grad-${level.id})`}
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={polylinePoints}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="12 16"
                  opacity="0.92"
                  className="animate-rr-dash"
                />
              </>
            )}
          </svg>

          {/* Opaque Interactive Node Buttons */}
          <div
            key={level.id}
            className="absolute inset-0 grid z-20"
            style={{
              gridTemplateColumns: `repeat(${level.cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${level.rows}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: level.rows }).map((_, r) =>
              Array.from({ length: level.cols }).map((__, c) => {
                const k = nodeKey(r, c);
                const isStart = k === startK;
                const isEnd = k === endK;
                const isBlocked = blockedNodes.has(k);
                const stepIdx = pathIndexMap.get(k);
                const isSelected = stepIdx !== undefined;
                const isTail = currentTail === k;
                const isNextValid = reachableNext.has(k);
                const isHint = hintNode === k;
                const isInvalid = invalidNode === k || localObstacleFlash === k;
                const isCheckpoint = checkpointSet.has(k);
                const isCheckpointCleared = checkpointHitSet.has(k);
                const isNearMiss = nearMissSet.has(k);

                const statusLabel = isBlocked
                  ? `blocked ${story.theme.obstacleLabel.toLowerCase()}`
                  : isStart
                    ? `start node, ${story.parentName} starts here`
                    : isEnd
                      ? `destination node, ${story.babyName} is waiting here`
                      : isSelected
                        ? `selected step ${stepIdx + 1}`
                        : isHint
                          ? 'suggested hint node'
                          : isCheckpoint
                            ? isCheckpointCleared
                              ? 'checkpoint reached'
                              : 'bonus checkpoint'
                            : isNextValid
                              ? 'available connected move'
                              : 'open node';

                return (
                  <div
                    key={k}
                    role="gridcell"
                    style={{ animationDelay: `${Math.min((r + c) * 16, 140)}ms` }}
                    className="flex items-center justify-center p-[8%] animate-rr-tile-pop"
                  >
                    <button
                      type="button"
                      data-node={k}
                      data-testid={`node-${r}-${c}`}
                      disabled={isPaused || isJourneying}
                      aria-label={`Row ${r + 1}, Column ${c + 1}, ${statusLabel}`}
                      aria-pressed={isSelected}
                      onKeyDown={(e) => handleKeyNavigation(e, r, c)}
                      onClick={(e) => {
                        // Keyboard Enter/Space activation (mouse/touch handled cleanly by pointer events)
                        if (e.detail === 0 && !isPaused && !isJourneying && !isSuccess) {
                          onSelectNode(k);
                        }
                      }}
                      className={`relative w-full h-full rounded-2xl flex items-center justify-center transition-[transform,background-color,border-color,box-shadow] duration-150 focus-visible:z-30 ${
                        isBlocked ? 'cursor-not-allowed' : isDragging ? 'cursor-grabbing' : 'cursor-pointer'
                      } ${isInvalid ? 'animate-rr-shake' : ''} ${
                        isBlocked
                          ? isInvalid
                            ? 'bg-[#FFD6DE] dark:bg-[#491928] border-2 border-[#F05265] text-[#F05265] shadow-[0_0_24px_rgba(240,82,101,0.55)]'
                            : isNearMiss
                              ? 'bg-[#FFEFF2] dark:bg-[#2C1520] border-2 border-[#F59E0B] text-[#F05265] shadow-[0_0_18px_rgba(245,158,11,0.45)]'
                              : 'bg-[#FFEFF2] dark:bg-[#2C1520] border border-[#F05265]/50 dark:border-[#FF6B7D]/60 text-[#F05265] dark:text-[#FF6B7D] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-none'
                          : isStart
                            ? isSelected
                              ? 'bg-[#E5FBF3] dark:bg-[#143D32] border-2 border-[#20C997] text-[#118A67] dark:text-[#20C997] shadow-[0_8px_20px_-6px_rgba(32,201,151,0.4)]'
                              : 'bg-[#E5FBF3] dark:bg-[#143D32] border-2 border-[#20C997] text-[#118A67] dark:text-[#20C997] hover:scale-105'
                            : isEnd
                              ? isSelected
                                ? 'bg-[#E5FBF3] dark:bg-[#123A32] border-2 border-[#20C997] text-[#0D6E52] shadow-[0_12px_28px_-6px_rgba(32,201,151,0.58)] scale-[1.03]'
                                : 'bg-[#E8F2FF] dark:bg-[#0F273B] border-2 border-[#1769FF] dark:border-[#398BFF] text-[#1769FF] dark:text-[#398BFF] shadow-[0_10px_24px_-6px_rgba(23,105,255,0.34)] hover:scale-105'
                              : isSelected
                                ? isTail
                                  ? 'bg-[#DCEBFF] dark:bg-[#1D3968] border-2 border-[#1769FF] dark:border-[#398BFF] text-[#1769FF] shadow-[0_10px_24px_-4px_rgba(23,105,255,0.42)] scale-[1.03]'
                                  : isCheckpoint
                                    ? 'bg-gradient-to-br from-[#F59E0B] to-[#F97316] border-2 border-white text-white shadow-[0_8px_20px_-4px_rgba(245,158,11,0.55)]'
                                    : 'bg-[#2A7BFF] border border-white/85 text-white shadow-[0_6px_16px_-6px_rgba(23,105,255,0.45)]'
                                : isHint
                                  ? 'bg-[#DCEBFF] dark:bg-[#1E3460] border-2 border-[#1769FF] dark:border-[#398BFF] text-[#1769FF] dark:text-[#DCEBFF] shadow-[0_10px_22px_-6px_rgba(23,105,255,0.42)] scale-[1.03]'
                                  : isCheckpoint
                                    ? 'bg-[#FFFBEB] dark:bg-[#2F240D] border-2 border-[#F59E0B]/85 text-[#D97706] dark:text-[#FBBF24] shadow-[0_8px_18px_-6px_rgba(245,158,11,0.38)] hover:scale-105'
                                    : isNextValid
                                      ? highContrast
                                        ? 'bg-[#FFFFFF] dark:bg-[#172544] border-2 border-[#1769FF] dark:border-[#398BFF] text-[#102447] dark:text-white hover:scale-105 shadow-[0_6px_16px_-6px_rgba(23,105,255,0.22)]'
                                        : 'bg-[#FFFFFF] dark:bg-[#14223D] border-2 border-[#398BFF]/65 dark:border-[#398BFF]/55 text-[#1769FF] dark:text-[#F5F7FF] shadow-[0_6px_16px_-6px_rgba(23,105,255,0.2)] hover:border-[#1769FF] hover:bg-[#F0F7FF] dark:hover:bg-[#1B2F52] hover:scale-105'
                                      : highContrast
                                        ? 'bg-[#FFFFFF] dark:bg-[#0E172B] border border-[#102447]/30 dark:border-white/25 text-[#637795]'
                                        : 'bg-[#FFFFFF] dark:bg-[#111A2E] border border-[#DCEBFF] dark:border-white/[0.1] text-[#637795] dark:text-[#A6B1C8] shadow-[0_4px_12px_-6px_rgba(23,105,255,0.12)] hover:border-[#398BFF]/50'
                      }`}
                    >
                      {/* Pulsing glow ring on Destination, Hint, or active obstacle hit */}
                      {isEnd && !isSelected && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 rounded-2xl border-2 border-[#1769FF] dark:border-[#398BFF] animate-rr-pulse-ring pointer-events-none"
                        />
                      )}
                      {isHint && !isSelected && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 rounded-2xl border-2 border-[#398BFF] animate-rr-pulse-ring pointer-events-none"
                        />
                      )}
                      {isInvalid && isBlocked && (
                        <span
                          aria-hidden="true"
                          className="absolute -inset-1 rounded-2xl border-2 border-[#F05265] animate-ping pointer-events-none opacity-75"
                        />
                      )}
                      {isCheckpointCleared && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 rounded-2xl border-2 border-[#FBBF24] animate-rr-checkpoint-pop pointer-events-none"
                        />
                      )}

                      {isBlocked ? (
                        <span className="relative w-full h-full flex items-center justify-center">
                          <BiomeObstacle biome={story.biome} />
                          <span
                            aria-hidden="true"
                            className={`absolute rounded-full bg-[#F05265] text-white flex items-center justify-center shadow-sm ${
                              level.cols >= 7
                                ? 'top-0.5 right-0.5 w-3 h-3 sm:top-1 sm:right-1 sm:w-4 sm:h-4'
                                : 'top-1 right-1 w-4 h-4'
                            }`}
                          >
                            <X
                              className={`stroke-[3] ${
                                level.cols >= 7 ? 'w-2 h-2 sm:w-2.5 sm:h-2.5' : 'w-2.5 h-2.5'
                              }`}
                            />
                          </span>
                        </span>
                      ) : isStart ? (
                        parentNodeKey !== startK ? (
                          <span className="w-full h-full flex flex-col items-center justify-center leading-none gap-0.5">
                            <span className="text-[10px] sm:text-xs font-extrabold tracking-wide">
                              S
                            </span>
                            {!compact && level.cols <= 6 && (
                              <span className="text-[9px] font-semibold opacity-75">Start</span>
                            )}
                          </span>
                        ) : (
                          <span className="sr-only">Start</span>
                        )
                      ) : isEnd ? (
                        <span
                          className={`relative w-full h-full flex items-center justify-center transition-transform duration-300 ${
                            parentAtBaby ? 'translate-x-[18%] scale-90' : ''
                          }`}
                        >
                          <AnimalCharacter
                            species={story.species}
                            role="baby"
                            state={babyAnimState}
                            facing={parentCoord.col > level.end.col ? 'right' : 'left'}
                            size={Math.max(26, Math.round(characterPx * (parentAtBaby ? 0.8 : 0.96)))}
                          />
                        </span>
                      ) : isSelected ? (
                        isTail || parentNodeKey === k ? (
                          <span className="sr-only">Step {stepIdx}</span>
                        ) : isCheckpoint ? (
                          <Star className="w-4 h-4 sm:w-5 sm:h-5 fill-white text-white" aria-hidden="true" />
                        ) : (
                          <span className="font-mono tabular-nums text-xs sm:text-sm font-bold">
                            {stepIdx}
                          </span>
                        )
                      ) : isHint ? (
                        <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
                      ) : isCheckpoint ? (
                        <Star
                          className="w-4 h-4 sm:w-5 sm:h-5 fill-[#FBBF24] text-[#D97706] animate-pulse"
                          aria-hidden="true"
                        />
                      ) : (
                        <span
                          className={`rounded-full transition-colors ${
                            isNextValid
                              ? 'w-2.5 h-2.5 bg-[#1769FF] dark:bg-[#398BFF]'
                              : 'w-1.5 h-1.5 bg-[#A9C4EB] dark:bg-[#A6B1C8]/35'
                          }`}
                        />
                      )}

                      {showCoords && !isBlocked && !isStart && !isEnd && (
                        <span className="hidden sm:block absolute bottom-0.5 right-1 text-[8px] font-mono opacity-60">
                          {r},{c}
                        </span>
                      )}
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Live Freehand Glowing Drawing Line Overlay */}
          {(freehandPoints.length > 1 || activeTip || sparks.length > 0) && (
            <svg
              viewBox={`0 0 ${vbWidth} ${vbHeight}`}
              className="absolute inset-0 w-full h-full pointer-events-none z-25 overflow-visible"
              aria-hidden="true"
            >
              {freehandPoints.length > 1 && (
                <>
                  <polyline
                    points={freehandSvgPoints}
                    fill="none"
                    stroke="#398BFF"
                    strokeWidth="22"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.16"
                  />
                  <polyline
                    points={freehandSvgPoints}
                    fill="none"
                    stroke="#398BFF"
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.3"
                  />
                  <polyline
                    points={freehandSvgPoints}
                    fill="none"
                    stroke="#1769FF"
                    strokeWidth="7.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.95"
                  />
                  <polyline
                    points={freehandSvgPoints}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.9"
                  />
                </>
              )}

              {sparks.map((s) => (
                <circle
                  key={s.id}
                  cx={s.x}
                  cy={s.y}
                  r="4.5"
                  fill={s.color}
                  opacity="0.85"
                />
              ))}

              {activeTip && (
                <g>
                  <circle
                    cx={activeTip.x}
                    cy={activeTip.y}
                    r="18"
                    fill="#398BFF"
                    opacity="0.28"
                  />
                  <circle
                    cx={activeTip.x}
                    cy={activeTip.y}
                    r="7.5"
                    fill="#FFFFFF"
                    stroke="#1769FF"
                    strokeWidth="3.5"
                  />
                </g>
              )}
            </svg>
          )}

          {/* Smoothly traveling Parent Animal overlay (GPU-composited transform) */}
          <div
            aria-hidden="true"
            className={`absolute left-0 top-0 z-30 pointer-events-none flex items-center justify-center transition-transform ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isJourneying ? 'duration-200' : 'duration-300'
            }`}
            style={{
              width: `${100 / level.cols}%`,
              height: `${100 / level.rows}%`,
              transform: `translate3d(${parentCoord.col * 100 + (parentAtBaby ? -18 : 0)}%, ${parentCoord.row * 100}%, 0)`,
            }}
          >
            <div className={`transition-transform duration-300 ${parentAtBaby ? 'scale-85' : 'scale-100'}`}>
              <AnimalCharacter
                species={story.species}
                role="parent"
                state={parentAnimState}
                facing={facing}
                size={characterPx}
              />
            </div>

            {/* Joyful heart burst directly above the reunited family */}
            {(isSuccess || parentAtBaby) && (
              <span className="absolute -top-2 left-1/2 -translate-x-1/2 flex items-center gap-0.5 animate-rr-heart">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#F05265">
                  <path d="M12 21s-7-4.5-9.5-8.5C.5 9 2.5 5 6.5 5c2.2 0 3.7 1.2 5.5 3.1C13.8 6.2 15.3 5 17.5 5 21.5 5 23.5 9 21.5 12.5 19 16.5 12 21 12 21z" />
                </svg>
              </span>
            )}
          </div>

          {/* Pause Glass Overlay */}
          {isPaused && (
            <div className="absolute inset-0 z-40 rounded-2xl bg-white/80 dark:bg-[#080D1B]/86 backdrop-blur-lg flex flex-col items-center justify-center p-6 text-center animate-rr-fade-up">
              <p className="text-xl font-bold text-[#102447] dark:text-[#F5F7FF]">Game Paused</p>
              <p className="text-sm text-[#637795] dark:text-[#A6B1C8] mt-1 mb-5">Timer is frozen until you resume.</p>
              {onResume && (
                <button
                  type="button"
                  onClick={onResume}
                  className="rr-btn-primary px-6 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                >
                  Resume Puzzle
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
