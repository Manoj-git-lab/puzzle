import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Box, Layers } from 'lucide-react';
import { AnimalCharacter } from '../art/AnimalCharacters';
import { CatGuardIcon, CheeseFoodIcon, HoneycombHiveIcon, IglooIcon, KeyBadgeIcon, PortalBadgeIcon } from '../art/NewModeArt';
import { getAnimalStory } from '../../game/animalStories';
import { edgeKey, nodeKey, parseNodeKey } from '../../game/engine';
import { canCollectKeyAtMask, collectKeysAtNode, getGuardPositionAtStep } from '../../game/solvers';
import { PuzzleLevel } from '../../game/types';

interface WallMazeBoardProps {
  level: PuzzleLevel;
  selectedPath: string[];
  hintNode?: string | null;
  invalidNode?: string | null;
  isPaused?: boolean;
  isJourneying?: boolean;
  overrideParentNode?: string | null;
  isSuccess?: boolean;
  is3D?: boolean;
  onSelectNode: (key: string) => void;
  onDrawingChange?: (drawing: boolean) => void;
  onDrawRelease?: (finalPath: string[]) => void;
}

/**
 * Interactive thin-wall, 3D raised-wall, and Sneaky Maze board.
 * Supports mouse/touch drag drawing, tap-to-step, keyboard arrows/WASD,
 * keys & animated opening gates, collectible cheese, and sleeping/patrolling cats.
 */
export const WallMazeBoard = React.memo(function WallMazeBoard({
  level,
  selectedPath,
  hintNode = null,
  invalidNode = null,
  isPaused = false,
  isJourneying = false,
  overrideParentNode = null,
  isSuccess = false,
  is3D = false,
  onSelectNode,
  onDrawingChange,
  onDrawRelease,
}: WallMazeBoardProps) {
  const story = useMemo(() => getAnimalStory(level), [level]);
  const [view3D, setView3D] = useState(is3D);
  const [dragging, setDragging] = useState(false);
  const lastHoverRef = useRef<string | null>(null);
  const pathRef = useRef<string[]>(selectedPath);
  pathRef.current = selectedPath;

  const startK = nodeKey(level.start.row, level.start.col);
  const endK = nodeKey(level.end.row, level.end.col);
  const activeParentK = overrideParentNode ?? selectedPath[selectedPath.length - 1] ?? startK;

  const blockedNodes = useMemo(
    () => new Set(level.blocked.map((c) => nodeKey(c.row, c.col))),
    [level.blocked]
  );
  const wallEdges = useMemo(
    () => new Set((level.blockedEdges ?? []).map((e) => edgeKey(e.from, e.to))),
    [level.blockedEdges]
  );

  // Determine collected keys (respecting ordered key sequence) along current path
  const keyMask = useMemo(() => {
    let mask = 0;
    for (const k of selectedPath) {
      mask = collectKeysAtNode(level, k, mask);
    }
    return mask;
  }, [level, selectedPath]);

  const collectedKeys = useMemo(() => {
    const set = new Set<string>();
    (level.keys ?? []).forEach((k, idx) => {
      if ((keyMask & (1 << idx)) !== 0) set.add(k.id);
    });
    return set;
  }, [level.keys, keyMask]);

  const portalByPos = useMemo(() => {
    const map = new Map<string, { id: string; color: string; label: string }>();
    for (const p of level.portals ?? []) {
      const label = p.label ?? 'A';
      map.set(nodeKey(p.from.row, p.from.col), { id: p.id, color: p.color, label });
      map.set(nodeKey(p.to.row, p.to.col), { id: p.id, color: p.color, label });
    }
    return map;
  }, [level.portals]);

  const collectedFoods = useMemo(() => {
    const set = new Set<string>();
    const visited = new Set(selectedPath);
    for (const f of level.foods ?? []) {
      const fk = nodeKey(f.row, f.col);
      if (visited.has(fk)) set.add(fk);
    }
    return set;
  }, [level.foods, selectedPath]);

  const gatesByEdge = useMemo(() => {
    const map = new Map<string, { id: string; keyId: string; color: string; open: boolean }>();
    for (const g of level.gates ?? []) {
      map.set(edgeKey(g.from, g.to), {
        id: g.id,
        keyId: g.keyId,
        color: g.color,
        open: collectedKeys.has(g.keyId),
      });
    }
    return map;
  }, [level.gates, collectedKeys]);

  // Deterministic guard positions at current step (and next-step preview arrow!)
  const stepIndex = Math.max(0, selectedPath.length - 1);
  const guardPositions = useMemo(() => {
    return (level.guards ?? []).map((g) => ({
      guard: g,
      pos: getGuardPositionAtStep(g, stepIndex),
      nextPos: getGuardPositionAtStep(g, stepIndex + 1),
    }));
  }, [level.guards, stepIndex]);

  const selectedPathSet = useMemo(() => new Set(selectedPath), [selectedPath]);

  const foodPosSet = useMemo(() => {
    const s = new Set<string>();
    for (const f of level.foods ?? []) s.add(nodeKey(f.row, f.col));
    return s;
  }, [level.foods]);

  const keyByPos = useMemo(() => {
    const m = new Map<string, { id: string; color: string; order?: number; idx: number }>();
    (level.keys ?? []).forEach((k, idx) => {
      m.set(nodeKey(k.row, k.col), { id: k.id, color: k.color, order: k.order, idx });
    });
    return m;
  }, [level.keys]);

  const guardByPos = useMemo(() => {
    const m = new Map<string, { kind: 'sleeping' | 'patrol'; name: string }>();
    for (const item of guardPositions) {
      m.set(item.pos, { kind: item.guard.kind, name: item.guard.name });
    }
    return m;
  }, [guardPositions]);

  const dangerNextSet = useMemo(() => {
    const s = new Set<string>();
    for (const gp of guardPositions) {
      if (gp.guard.kind === 'patrol' && gp.nextPos !== gp.pos) s.add(gp.nextPos);
    }
    return s;
  }, [guardPositions]);

  // Geometry in SVG units
  const cellSize = 72;
  const pad = 20;
  const width = level.cols * cellSize + pad * 2;
  const height = level.rows * cellSize + pad * 2;

  const cellCenter = (row: number, col: number) => ({
    x: pad + col * cellSize + cellSize / 2,
    y: pad + row * cellSize + cellSize / 2,
  });

  // Resolve facing direction for walking animal
  const facing = useMemo<'right' | 'left'>(() => {
    if (selectedPath.length < 2) return 'right';
    const curr = parseNodeKey(activeParentK);
    const idx = selectedPath.indexOf(activeParentK);
    const prev = idx > 0 ? parseNodeKey(selectedPath[idx - 1]) : curr;
    return curr.col < prev.col ? 'left' : 'right';
  }, [selectedPath, activeParentK]);

  const hitTestCell = (clientX: number, clientY: number, el: HTMLElement): string | null => {
    const target = document.elementFromPoint(clientX, clientY);
    if (!target) return null;
    const nodeBtn = target.closest('[data-node-key]') as HTMLElement | null;
    if (nodeBtn && el.contains(nodeBtn)) {
      return nodeBtn.getAttribute('data-node-key');
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPaused || isJourneying || isSuccess) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const key = hitTestCell(e.clientX, e.clientY, e.currentTarget);
    if (!key) return;
    setDragging(true);
    onDrawingChange?.(true);
    lastHoverRef.current = key;
    onSelectNode(key);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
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
    let next: { r: number; c: number } | null = null;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') next = { r: tail.row - 1, c: tail.col };
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') next = { r: tail.row + 1, c: tail.col };
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') next = { r: tail.row, c: tail.col - 1 };
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') next = { r: tail.row, c: tail.col + 1 };
    if (!next) return;
    if (next.r < 0 || next.r >= level.rows || next.c < 0 || next.c >= level.cols) return;
    e.preventDefault();
    onSelectNode(nodeKey(next.r, next.c));
  };

  const isWallBetween = (r1: number, c1: number, r2: number, c2: number) =>
    wallEdges.has(edgeKey(nodeKey(r1, c1), nodeKey(r2, c2)));

  const mTheme = level.masterTheme;
  const isHoney = mTheme === 'honey';
  const isFrozen = mTheme === 'frozen';
  const isCatCheese = mTheme === 'cat_cheese';
  const isCrystal = mTheme === 'crystal_labyrinth';
  const wallColor = isCrystal
    ? '#0D9488'
    : isHoney
      ? '#92400E'
      : isCatCheese
        ? '#B91C1C'
        : isFrozen
          ? '#0369A1'
          : is3D
            ? '#1D4ED8'
            : story.theme.accentHex;
  const wallTopColor = isCrystal ? '#5EEAD4' : view3D ? '#60A5FA' : wallColor;
  const wallSideColor = isCrystal ? '#115E59' : '#1E3A8A';
  const isBeeHive = story.species === 'bee';
  const isIgloo = isFrozen;

  return (
    <div className="space-y-3">
      {/* 3D Tilt Toggle for 3D Maze mode */}
      {is3D && (
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-xs font-medium text-[#637795] dark:text-[#A6B1C8]">
            {view3D ? 'Tilted 3D view with raised walls' : 'Flat top-down view'}
          </span>
          <button
            type="button"
            onClick={() => setView3D((v) => !v)}
            className="rr-glass-control inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#1769FF] dark:text-[#398BFF] cursor-pointer"
          >
            {view3D ? <Layers className="w-3.5 h-3.5" /> : <Box className="w-3.5 h-3.5" />}
            <span>{view3D ? 'Top View' : '3D View'}</span>
          </button>
        </div>
      )}

      <div
        className={`relative rounded-3xl ${view3D ? 'px-5 py-9 sm:px-8 sm:py-12' : 'p-4 sm:p-6'} bg-gradient-to-br ${story.theme.boardBgLight} dark:${story.theme.boardBgDark} border border-white/90 dark:border-white/10 shadow-[0_24px_60px_-24px_rgba(23,105,255,0.22)] flex items-center justify-center overflow-hidden`}
        style={{
          perspective: view3D ? '920px' : undefined,
        }}
      >
        <div
          tabIndex={0}
          role="application"
          aria-label={`${story.introTitle} maze board. Draw or use arrow keys to guide ${story.parentName}.`}
          onKeyDown={handleKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={endDrag}
          className="relative w-full max-w-[460px] select-none outline-none transition-transform duration-500 ease-out"
          style={{
            touchAction: 'none',
            transform: view3D ? 'rotateX(32deg) rotateZ(-2.5deg) scale(0.92)' : 'none',
            transformStyle: view3D ? 'preserve-3d' : undefined,
            boxShadow: view3D ? '0 28px 42px -14px rgba(16, 36, 71, 0.30)' : undefined,
            borderRadius: '24px',
          }}
        >
          {/* Base floor */}
          <div
            className={`relative rounded-3xl overflow-hidden ${
              isHoney
                ? 'bg-[#FFFDF2] dark:bg-[#1E1A12] border-2 border-[#D97706]/45'
                : isFrozen && level.irregularShape
                  ? 'bg-gradient-to-br from-[#BAE6FD]/45 via-[#E0F2FE]/40 to-[#7DD3FC]/35 dark:from-[#062035]/90 dark:to-[#0C3554]/80 border-2 border-[#38BDF8]/35'
                  : isCrystal
                    ? 'bg-[#ECFDFB]/95 dark:bg-[#07262A]/95 border-2 border-[#2DD4BF]/50'
                    : isCatCheese
                      ? 'bg-[#FFFDF9]/96 dark:bg-[#23161B]/95 border-2 border-[#DC2626]/35'
                      : 'bg-white/92 dark:bg-[#132038]/92 border-2 border-[#DCEBFF] dark:border-white/15'
            }`}
            style={{
              aspectRatio: `${width} / ${height}`,
              backgroundImage: isHoney
                ? 'linear-gradient(to right, rgba(217,119,6,0.13) 1px, transparent 1px), linear-gradient(to bottom, rgba(217,119,6,0.13) 1px, transparent 1px)'
                : undefined,
              backgroundSize: isHoney ? '18px 18px' : undefined,
            }}
          >
            {/* Interactive cell buttons */}
            <div
              className="absolute grid"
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
                  const isStart = key === startK;
                  const isEnd = key === endK;
                  const isBlocked = blockedNodes.has(key);
                  const isHint = hintNode === key;
                  const isInvalid = invalidNode === key;
                  const inPath = selectedPathSet.has(key);
                  const hasFood = foodPosSet.has(key);
                  const foodPicked = collectedFoods.has(key);
                  const keyItem = keyByPos.get(key);
                  const keyPicked = keyItem ? collectedKeys.has(keyItem.id) : false;
                  const keyLocked = keyItem && !keyPicked ? !canCollectKeyAtMask(level, keyItem.idx, keyMask) : false;
                  const portalHere = portalByPos.get(key);
                  const guardHere = guardByPos.get(key);
                  const isParentHere = activeParentK === key;
                  const isDangerNext = dangerNextSet.has(key);
                  const isIrregularVoid = isBlocked && Boolean(level.irregularShape);

                  return (
                    <button
                      key={key}
                      type="button"
                      data-node="true"
                      data-no-fx="true"
                      data-no-ripple="true"
                      data-node-key={key}
                      data-testid={`node-${r}-${c}`}
                      aria-label={`Tile ${r + 1},${c + 1}${isStart ? ' Start' : ''}${isEnd ? ' Destination' : ''}${isBlocked ? ' Blocked' : ''}${portalHere ? ` Portal ${portalHere.label}` : ''}${keyItem ? ` Key ${keyItem.order ?? ''}` : ''}${guardHere ? ` ${guardHere.name}` : ''}`}
                      onClick={(ev) => {
                        if (ev.detail === 0) onSelectNode(key);
                      }}
                      className={`relative flex items-center justify-center transition-colors focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-[#1769FF] ${
                        isIrregularVoid
                          ? 'bg-transparent pointer-events-none'
                          : isBlocked
                            ? 'bg-[#FFEFF2]/85 dark:bg-[#F05265]/18'
                            : isInvalid
                              ? 'bg-[#F05265]/25 animate-rr-shake'
                              : isHint
                                ? 'bg-[#FEF3C7]/90 dark:bg-[#F59E0B]/25'
                                : inPath
                                  ? isHoney
                                    ? 'bg-[#FEF3C7]/65 dark:bg-[#D97706]/22'
                                    : isCrystal
                                      ? 'bg-[#CCFBF1]/70 dark:bg-[#14B8A6]/22'
                                      : 'bg-[#DCEBFF]/45 dark:bg-[#1769FF]/18'
                                  : isDangerNext
                                    ? 'bg-[#FEF2F2]/75 dark:bg-[#F05265]/10'
                                    : isHoney
                                      ? 'bg-transparent hover:bg-[#FEF3C7]/45'
                                      : isFrozen
                                        ? 'bg-white/85 dark:bg-[#10283E]/85 hover:bg-[#E0F2FE]/80'
                                        : 'bg-white/75 dark:bg-[#14223B]/65 hover:bg-[#F0F7FF]'
                      }`}
                      style={{
                        border: isIrregularVoid
                          ? 'none'
                          : isHoney
                            ? '0.5px solid rgba(180, 83, 9, 0.14)'
                            : isCrystal
                              ? '0.5px solid rgba(13, 148, 136, 0.14)'
                              : '0.5px solid rgba(23, 105, 255, 0.08)',
                        borderRadius: isFrozen && !isIrregularVoid ? '6px' : undefined,
                      }}
                    >
                      {/* Start / end soft glows */}
                      {isStart && (
                        <span className="absolute inset-1.5 rounded-xl bg-[#20C997]/15 ring-1 ring-[#20C997]/40 pointer-events-none" />
                      )}
                      {isEnd && (
                        <span className="absolute inset-1.5 rounded-xl bg-[#1769FF]/12 ring-1 ring-[#1769FF]/35 pointer-events-none" />
                      )}
                      {isDangerNext && !guardHere && (
                        <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#F05265]/75 animate-pulse pointer-events-none" />
                      )}

                      {/* Irregular carved glacial ice void vs regular blocked crate */}
                      {isIrregularVoid ? (
                        <span className="text-[#0284C7]/28 text-lg select-none" aria-hidden="true">❄</span>
                      ) : isBlocked ? (
                        <span
                          className="w-8 h-8 rounded-lg bg-[#F05265]/18 border border-[#F05265]/40 flex items-center justify-center text-[#DC2626] font-bold text-xs"
                          aria-hidden="true"
                        >
                          ✕
                        </span>
                      ) : null}

                      {/* Shimmering crystal portal */}
                      {portalHere && !isParentHere && (
                        <PortalBadgeIcon color={portalHere.color} label={portalHere.label} size={36} />
                      )}

                      {/* Collectible cheese */}
                      {hasFood && !isParentHere && (
                        <CheeseFoodIcon size={34} collected={foodPicked} />
                      )}

                      {/* Key pickup (with sequence order badge!) */}
                      {keyItem && !keyPicked && !isParentHere && (
                        <KeyBadgeIcon
                          color={keyItem.color}
                          size={30}
                          order={keyItem.order}
                          locked={keyLocked}
                        />
                      )}

                      {/* Guard cat */}
                      {guardHere && !isParentHere && (
                        <CatGuardIcon kind={guardHere.kind} size={42} />
                      )}

                      {/* Waiting baby / hive / igloo at destination */}
                      {isEnd && !isParentHere && (
                        <div className="flex flex-col items-center justify-center pointer-events-none">
                          {isBeeHive ? (
                            <HoneycombHiveIcon size={40} />
                          ) : isIgloo ? (
                            <div className="relative flex items-center justify-center">
                              <IglooIcon size={42} />
                              <span className="absolute -bottom-0.5 -right-1">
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
                              size={42}
                            />
                          )}
                        </div>
                      )}

                      {/* Active parent animal */}
                      {isParentHere && (
                        <motion.div
                          layout={false}
                          initial={{ scale: 0.9 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                          className="relative z-10 pointer-events-none"
                          style={{
                            transform: view3D ? 'translateZ(12px) rotateX(-24deg)' : undefined,
                          }}
                        >
                          <AnimalCharacter
                            species={story.species}
                            role="parent"
                            facing={facing}
                            state={isSuccess ? 'celebrating' : isJourneying ? 'walking' : 'idle'}
                            size={46}
                          />
                        </motion.div>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* SVG Overlay: Glowing Path Trail, Patrol Arrows, Thin Walls (with 3D extruded look!), & Opening Gates */}
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="absolute inset-0 w-full h-full pointer-events-none z-10"
              aria-hidden="true"
            >

              {/* Next-step patrol hint dashed arrow for Sneaky mazes */}
              {guardPositions.map(({ guard, pos, nextPos }) => {
                if (guard.kind !== 'patrol' || pos === nextPos) return null;
                const a = parseNodeKey(pos);
                const b = parseNodeKey(nextPos);
                const pa = cellCenter(a.row, a.col);
                const pb = cellCenter(b.row, b.col);
                return (
                  <line
                    key={`patrol-${guard.id}`}
                    x1={pa.x}
                    y1={pa.y}
                    x2={pb.x}
                    y2={pb.y}
                    stroke="#F05265"
                    strokeWidth="2.5"
                    strokeDasharray="4 4"
                    strokeOpacity="0.6"
                  />
                );
              })}

              {/* Subtle dashed arc connecting paired portals */}
              {(level.portals ?? []).map((p) => {
                const a = cellCenter(p.from.row, p.from.col);
                const b = cellCenter(p.to.row, p.to.col);
                return (
                  <line
                    key={`plink-${p.id}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={p.color}
                    strokeWidth="2"
                    strokeDasharray="4 6"
                    strokeOpacity="0.32"
                  />
                );
              })}

              {/* Glowing continuous path trail (omit straight lines across portal jumps; layered strokes avoid costly SVG blur filters) */}
              {selectedPath.length >= 2 && (
                <g>
                  {selectedPath.slice(1).map((currK, i) => {
                    const prevK = selectedPath[i];
                    const ca = parseNodeKey(prevK);
                    const cb = parseNodeKey(currK);
                    const isTeleport = Math.abs(ca.row - cb.row) + Math.abs(ca.col - cb.col) > 1;
                    const pa = cellCenter(ca.row, ca.col);
                    const pb = cellCenter(cb.row, cb.col);
                    if (isTeleport) {
                      return (
                        <line
                          key={`tp-${i}`}
                          x1={pa.x}
                          y1={pa.y}
                          x2={pb.x}
                          y2={pb.y}
                          stroke="#2DD4BF"
                          strokeWidth="3.5"
                          strokeDasharray="4 6"
                          strokeOpacity="0.7"
                        />
                      );
                    }
                    return (
                      <g key={`seg-${i}`}>
                        <line
                          x1={pa.x}
                          y1={pa.y}
                          x2={pb.x}
                          y2={pb.y}
                          stroke={story.theme.pathEnd}
                          strokeWidth="18"
                          strokeLinecap="round"
                          strokeOpacity="0.16"
                        />
                        <line
                          x1={pa.x}
                          y1={pa.y}
                          x2={pb.x}
                          y2={pb.y}
                          stroke={story.theme.pathEnd}
                          strokeWidth="12"
                          strokeLinecap="round"
                          strokeOpacity="0.32"
                        />
                        <line
                          x1={pa.x}
                          y1={pa.y}
                          x2={pb.x}
                          y2={pb.y}
                          stroke={story.theme.pathStart}
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray="10 6"
                          className="animate-rr-dash"
                        />
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Outer border frame */}
              <rect
                x={pad}
                y={pad}
                width={level.cols * cellSize}
                height={level.rows * cellSize}
                rx="14"
                fill="none"
                stroke={wallColor}
                strokeWidth={view3D ? 8 : 5}
                strokeOpacity={view3D ? 0.9 : 0.72}
              />

              {/* Thin interior walls (raised bevel shadow in 3D & Crystal modes!) */}
              {Array.from({ length: level.rows }).map((_, r) =>
                Array.from({ length: level.cols }).map((__, c) => {
                  const elems: React.ReactNode[] = [];
                  // Right wall
                  if (c + 1 < level.cols && isWallBetween(r, c, r, c + 1)) {
                    const x = pad + (c + 1) * cellSize;
                    const y1 = pad + r * cellSize;
                    const y2 = y1 + cellSize;
                    if (view3D) {
                      elems.push(
                        <line key={`wr-sh-${r}-${c}`} x1={x + 4} y1={y1 + 5} x2={x + 4} y2={y2 + 5} stroke="#0F172A" strokeOpacity="0.22" strokeWidth="9" strokeLinecap="round" />,
                        <line key={`wr-side-${r}-${c}`} x1={x} y1={y1 + 3} x2={x} y2={y2 + 3} stroke={wallSideColor} strokeWidth="9" strokeLinecap="round" />,
                      );
                    }
                    elems.push(
                      <line key={`wr-${r}-${c}`} x1={x} y1={y1} x2={x} y2={y2} stroke={wallTopColor} strokeWidth={view3D ? 6 : 5} strokeLinecap="round" />
                    );
                  }
                  // Bottom wall
                  if (r + 1 < level.rows && isWallBetween(r, c, r + 1, c)) {
                    const y = pad + (r + 1) * cellSize;
                    const x1 = pad + c * cellSize;
                    const x2 = x1 + cellSize;
                    if (view3D) {
                      elems.push(
                        <line key={`wb-sh-${r}-${c}`} x1={x1 + 3} y1={y + 8} x2={x2 + 3} y2={y + 8} stroke="#0F172A" strokeOpacity="0.25" strokeWidth="9" strokeLinecap="round" />,
                        <line key={`wb-side-${r}-${c}`} x1={x1} y1={y + 4} x2={x2} y2={y + 4} stroke={wallSideColor} strokeWidth="9" strokeLinecap="round" />,
                      );
                    }
                    elems.push(
                      <line key={`wb-${r}-${c}`} x1={x1} y1={y} x2={x2} y2={y} stroke={wallTopColor} strokeWidth={view3D ? 6 : 5} strokeLinecap="round" />
                    );
                  }
                  return elems;
                })
              )}

              {/* Animated opening gates */}
              {Array.from(gatesByEdge.entries()).map(([ek, gate]) => {
                const [aStr, bStr] = ek.split('|');
                const a = parseNodeKey(aStr);
                const b = parseNodeKey(bStr);
                const horiz = a.row === b.row;
                const x1 = horiz ? pad + Math.max(a.col, b.col) * cellSize : pad + a.col * cellSize + 8;
                const x2 = horiz ? x1 : pad + (a.col + 1) * cellSize - 8;
                const y1 = horiz ? pad + a.row * cellSize + 8 : pad + Math.max(a.row, b.row) * cellSize;
                const y2 = horiz ? pad + (a.row + 1) * cellSize - 8 : y1;
                return (
                  <g
                    key={gate.id}
                    style={{
                      transformOrigin: `${x1}px ${y1}px`,
                      transform: gate.open ? 'rotate(-75deg) scale(0.85)' : 'rotate(0deg)',
                      opacity: gate.open ? 0.35 : 1,
                      transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease',
                    }}
                  >
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={gate.color} strokeWidth="7" strokeDasharray="6 3" strokeLinecap="round" />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
});
