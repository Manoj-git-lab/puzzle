import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Star,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { AnimalCharacter } from '../components/art/AnimalCharacters';
import { BiomeObstacle } from '../components/art/BiomeDecor';
import { BoardZoomPan } from '../components/boards/BoardZoomPan';
import { GameActionCircleButton } from '../components/GameActionCircleButton';
import { ActionButtonState, PathDrawingLoader } from '../components/effects/Motion';
import { GlassButton } from '../components/UI';

const ColorConnectBoard = lazy(() =>
  import('../components/boards/ColorConnectBoard').then((m) => ({ default: m.ColorConnectBoard }))
);
const LevelIntroModal = lazy(() =>
  import('../components/modals/LevelIntroModal').then((m) => ({ default: m.LevelIntroModal }))
);
const MazeBoard = lazy(() =>
  import('../components/boards/MazeBoard').then((m) => ({ default: m.MazeBoard }))
);
const RingMazeBoard = lazy(() =>
  import('../components/boards/RingMazeBoard').then((m) => ({ default: m.RingMazeBoard }))
);
const WallMazeBoard = lazy(() =>
  import('../components/boards/WallMazeBoard').then((m) => ({ default: m.WallMazeBoard }))
);
import { getAnimalStory } from '../game/animalStories';
import { audioEngine } from '../game/audio';
import {
  areOrthogonallyAdjacent,
  buildBlockedSets,
  calculateScore,
  edgeKey,
  findShortestPathBFS,
  formatTime,
  getNextHint,
  I18N,
  nodeKey,
  validatePath,
} from '../game/engine';
import {
  areNeighborsOnLevel,
  collectKeysAtNode,
  getGuardPositionAtStep,
  getPuzzleType,
  isPortalEdge,
  isRingEdgeBlockedAtStep,
  validateColorConnect,
} from '../game/solvers';
import {
  AppSettings,
  LevelProgress,
  PageRoute,
  PuzzleLevel,
  ScoreBreakdown,
  ToastMessage,
} from '../game/types';

interface GameplayPageProps {
  level: PuzzleLevel;
  levelProgress?: LevelProgress;
  settings: AppSettings;
  onToggleSound: () => void;
  onComplete: (payload: {
    level: PuzzleLevel;
    path: string[];
    connectPaths?: Record<string, string[]>;
    breakdown: ScoreBreakdown;
    movesUsed: number;
    timeTaken: number;
    hintsUsed: number;
  }) => void;
  onHintUsed: () => void;
  onNavigate: (route: PageRoute) => void;
  onNotify: (type: ToastMessage['type'], text: string) => void;
  unlockedLevelIds: string[];
  allCampaignLevels: PuzzleLevel[];
  onSwitchLevel: (levelId: string) => void;
  guestMode?: boolean;
}

export function GameplayPage({
  level,
  levelProgress,
  settings,
  onToggleSound,
  onComplete,
  onHintUsed,
  onNavigate,
  onNotify,
  unlockedLevelIds,
  allCampaignLevels,
  onSwitchLevel,
  guestMode = false,
}: GameplayPageProps) {
  const t = I18N[settings.language];
  const story = useMemo(() => getAnimalStory(level), [level]);
  const startK = useMemo(() => nodeKey(level.start.row, level.start.col), [level]);
  const endK = useMemo(() => nodeKey(level.end.row, level.end.col), [level]);
  const { blockedNodes, blockedEdges } = useMemo(() => buildBlockedSets(level), [level]);
  const optimalLength = useMemo(() => {
    if (getPuzzleType(level) === 'connect') return level.parMoves;
    const p = findShortestPathBFS(level);
    return p ? p.length - 1 : level.parMoves;
  }, [level]);

  const puzzleType = useMemo(() => getPuzzleType(level), [level]);
  const isConnect = puzzleType === 'connect';
  const showZoomPan = puzzleType !== 'grid' || level.rows >= 7 || level.cols >= 7;

  const [selectedPath, setSelectedPath] = useState<string[]>([startK]);
  const [connectPaths, setConnectPaths] = useState<Record<string, string[]>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintNode, setHintNode] = useState<string | null>(null);
  const [hintMessage, setHintMessage] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'idle' | 'info' | 'error' | 'success'; text: string }>({
    type: 'idle',
    text: 'Draw a safe path from the parent to its baby!',
  });
  const [invalidNode, setInvalidNode] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isJourneying, setIsJourneying] = useState(false);
  const [journeyNode, setJourneyNode] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [checkPathError, setCheckPathError] = useState(false);
  const [checkpointsHit, setCheckpointsHit] = useState<string[]>([]);
  const [nearMissNodes, setNearMissNodes] = useState<string[]>([]);
  const [showIntro, setShowIntro] = useState(!level.isTutorial);
  const [panelOpen, setPanelOpen] = useState(true);
  const completionTimerRef = useRef<number | null>(null);
  const journeyIntervalRef = useRef<number | null>(null);
  const nearMissTimerRef = useRef<number | null>(null);
  const checkErrorTimerRef = useRef<number | null>(null);
  const invalidNodeTimerRef = useRef<number | null>(null);
  const lastNearMissSoundRef = useRef(0);
  const pathRef = useRef<string[]>([startK]);

  useEffect(() => {
    pathRef.current = selectedPath;
  }, [selectedPath]);

  const clearTimers = useCallback(() => {
    if (completionTimerRef.current) {
      window.clearTimeout(completionTimerRef.current);
      completionTimerRef.current = null;
    }
    if (journeyIntervalRef.current) {
      window.clearInterval(journeyIntervalRef.current);
      journeyIntervalRef.current = null;
    }
    if (nearMissTimerRef.current) {
      window.clearTimeout(nearMissTimerRef.current);
      nearMissTimerRef.current = null;
    }
    if (checkErrorTimerRef.current) {
      window.clearTimeout(checkErrorTimerRef.current);
      checkErrorTimerRef.current = null;
    }
    if (invalidNodeTimerRef.current) {
      window.clearTimeout(invalidNodeTimerRef.current);
      invalidNodeTimerRef.current = null;
    }
  }, []);

  // Pause distracting ambient animations while the player is actively drawing
  useEffect(() => {
    if (isDrawing) {
      document.body.dataset.drawing = 'true';
    } else {
      delete document.body.dataset.drawing;
    }
    return () => {
      delete document.body.dataset.drawing;
    };
  }, [isDrawing]);

  useEffect(() => {
    clearTimers();
    const levelStory = getAnimalStory(level);
    const initial = [nodeKey(level.start.row, level.start.col)];
    pathRef.current = initial;
    setSelectedPath(initial);
    setConnectPaths({});
    setElapsedSeconds(0);
    setHintsUsed(0);
    setHintNode(null);
    setHintMessage(null);
    setInvalidNode(null);
    setIsPaused(false);
    setIsDrawing(false);
    setIsJourneying(false);
    setJourneyNode(null);
    setIsSuccess(false);
    setCheckPathError(false);
    setCheckpointsHit([]);
    setNearMissNodes([]);
    setShowIntro(!level.isTutorial);
    setFeedback({
      type: 'idle',
      text:
        puzzleType === 'connect'
          ? 'Join every matching animal pair with non-crossing paths and fill every tile!'
          : puzzleType === 'sneaky'
            ? 'Collect all food and sneak to the exit without bumping into the cats!'
            : puzzleType === 'ring'
              ? 'Wind from the outer ring inward to reach the center nest!'
              : puzzleType === 'maze3d'
                ? 'Guide the parent through the raised 3D canyon walls to its cubs!'
                : `Draw a safe path from the parent to its baby! Avoid ${levelStory.theme.obstacleLabel.toLowerCase()}.`,
    });
    document.body.dataset.state = 'playing';
  }, [level, clearTimers]);

  useEffect(() => {
    if (isPaused || isSuccess || isJourneying || showIntro) {
      document.body.dataset.state = isPaused
        ? 'paused'
        : isSuccess
          ? 'gameover'
          : isJourneying
            ? 'journeying'
            : 'intro';
      return;
    }
    document.body.dataset.state = 'playing';
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPaused, isSuccess, isJourneying, showIntro]);

  useEffect(() => {
    return () => {
      clearTimers();
      audioEngine.stopPendingEffects();
    };
  }, [clearTimers]);

  const flashInvalid = useCallback((key: string, message: string) => {
    audioEngine.playBlocked();
    setInvalidNode(key);
    setFeedback({ type: 'error', text: message });
    if (invalidNodeTimerRef.current) window.clearTimeout(invalidNodeTimerRef.current);
    invalidNodeTimerRef.current = window.setTimeout(() => {
      invalidNodeTimerRef.current = null;
      setInvalidNode((curr) => (curr === key ? null : curr));
    }, 400);
  }, []);

  const handleSelectNode = useCallback(
    (key: string, meta?: { viaDraw?: boolean }) => {
      if (isPaused || isSuccess || isJourneying) return;
      if (hintNode === key) setHintNode(null);

      if (blockedNodes.has(key)) {
        flashInvalid(key, 'That route is blocked!');
        return;
      }

      const current = pathRef.current;

      if (current.length === 0) {
        if (key !== startK) {
          flashInvalid(key, 'Begin drawing your path from the parent animal.');
          return;
        }
        if (meta?.viaDraw) audioEngine.playDrawTick(0);
        else audioEngine.playNodeSelect(0);
        const next = [key];
        pathRef.current = next;
        setSelectedPath(next);
        setFeedback({ type: 'info', text: 'Draw a safe path from the parent to its baby!' });
        return;
      }

      const existingIdx = current.indexOf(key);
      if (existingIdx !== -1) {
        if (existingIdx === current.length - 1) {
          if (!meta?.viaDraw && current.length > 1) {
            audioEngine.playUndo();
            const trimmed = current.slice(0, -1);
            pathRef.current = trimmed;
            setSelectedPath(trimmed);
            setCheckpointsHit((prev) => prev.filter((cp) => trimmed.includes(cp)));
            setFeedback({ type: 'info', text: 'Stepped back one node.' });
          }
          return;
        }
        audioEngine.playUndo();
        const trimmed = current.slice(0, existingIdx + 1);
        pathRef.current = trimmed;
        setSelectedPath(trimmed);
        setCheckpointsHit((prev) => prev.filter((cp) => trimmed.includes(cp)));
        setFeedback({ type: 'info', text: `Backtracked to step ${existingIdx}.` });
        return;
      }

      const tail = current[current.length - 1];
      if (!areNeighborsOnLevel(level, tail, key)) {
        flashInvalid(key, 'Draw step by step along adjacent open spaces.');
        return;
      }
      const jumpedPortal = isPortalEdge(level, tail, key);
      if (
        !jumpedPortal &&
        isRingEdgeBlockedAtStep(level, tail, key, current.length - 1, blockedEdges)
      ) {
        flashInvalid(
          key,
          level.ringConfig?.rotations?.length
            ? 'That fortress wall rotated closed on this step!'
            : 'There is a wall in the way!'
        );
        return;
      }
      // Enforce ordered keys & locked gates immediately during interactive drawing
      const gate = (level.gates ?? []).find((g) => edgeKey(g.from, g.to) === edgeKey(tail, key));
      if (gate) {
        let mask = 0;
        for (const stepNode of current) {
          mask = collectKeysAtNode(level, stepNode, mask);
        }
        const keyIdx = (level.keys ?? []).findIndex((k) => k.id === gate.keyId);
        if (keyIdx === -1 || (mask & (1 << keyIdx)) === 0) {
          const reqOrder = keyIdx >= 0 ? level.keys?.[keyIdx]?.order : undefined;
          flashInvalid(
            key,
            reqOrder !== undefined && reqOrder > 1
              ? `Gate locked! Collect keys in order (before Key ${reqOrder}).`
              : 'That gate is locked! Pick up the matching key first.'
          );
          return;
        }
      }
      // Warn immediately if stepping onto a sleeping or patrolling cat
      const nextStepIdx = current.length;
      for (const g of level.guards ?? []) {
        const gNext = getGuardPositionAtStep(g, nextStepIdx);
        const gPrev = getGuardPositionAtStep(g, nextStepIdx - 1);
        if (key === gNext || (g.kind === 'patrol' && tail === gNext && key === gPrev)) {
          flashInvalid(
            key,
            g.kind === 'sleeping'
              ? `Shh! ${g.name} is sleeping there — sneak around!`
              : `Watch out! ${g.name} is patrolling there!`
          );
          return;
        }
      }

      if (jumpedPortal) {
        audioEngine.playCheckpoint();
      } else if (meta?.viaDraw) {
        audioEngine.playDrawTick(current.length);
      } else {
        audioEngine.playNodeSelect(current.length);
      }

      const nextPath = [...current, key];
      pathRef.current = nextPath;
      setSelectedPath(nextPath);

      if (key === endK) {
        setFeedback({
          type: 'success',
          text: `${story.parentName} reached ${story.babyName}! Release or press Check Path to reunite them.`,
        });
      } else if (jumpedPortal) {
        setFeedback({
          type: 'info',
          text: `Teleported through a crystal portal! Step ${nextPath.length - 1}.`,
        });
      } else {
        setFeedback({
          type: 'info',
          text: `Step ${nextPath.length - 1}: Guiding ${story.parentName} closer to ${story.babyName}.`,
        });
      }
    },
    [
      isPaused,
      isSuccess,
      isJourneying,
      hintNode,
      blockedNodes,
      blockedEdges,
      level,
      startK,
      endK,
      flashInvalid,
      story.parentName,
      story.babyName,
    ]
  );

  const handleDrawObstacle = useCallback(
    (key: string, kind: 'node' | 'edge') => {
      if (isPaused || isSuccess || isJourneying) return;
      flashInvalid(
        key,
        kind === 'edge' ? 'That route is blocked! A bridge is sealed.' : 'That route is blocked!'
      );
    },
    [isPaused, isSuccess, isJourneying, flashInvalid]
  );

  const handleCheckpointHit = useCallback((key: string) => {
    audioEngine.playCheckpoint();
    setCheckpointsHit((prev) => (prev.includes(key) ? prev : [...prev, key]));
    setFeedback({ type: 'success', text: 'Sparkle checkpoint reached! Keep going to the baby.' });
  }, []);

  const handleNearMiss = useCallback((keys: string[]) => {
    setNearMissNodes(keys);
    const now = Date.now();
    if (now - lastNearMissSoundRef.current > 900) {
      lastNearMissSoundRef.current = now;
      audioEngine.playNearMiss();
    }
    if (nearMissTimerRef.current) window.clearTimeout(nearMissTimerRef.current);
    nearMissTimerRef.current = window.setTimeout(() => setNearMissNodes([]), 460);
  }, []);

  const handleUndo = useCallback(() => {
    if (isPaused || isSuccess || isJourneying) return;
    if (selectedPath.length <= 1) {
      setFeedback({ type: 'info', text: 'Already at the Start node.' });
      return;
    }
    audioEngine.playUndo();
    const trimmed = pathRef.current.slice(0, -1);
    pathRef.current = trimmed;
    setSelectedPath(trimmed);
    setCheckpointsHit((prev) => prev.filter((cp) => trimmed.includes(cp)));
    setHintNode(null);
    setFeedback({ type: 'info', text: 'Undid the last move.' });
  }, [isPaused, isSuccess, isJourneying, selectedPath]);

  const handleReset = useCallback(() => {
    if (isSuccess || isJourneying) return;
    audioEngine.playReset();
    pathRef.current = [startK];
    setSelectedPath([startK]);
    setConnectPaths({});
    setCheckpointsHit([]);
    setNearMissNodes([]);
    setHintNode(null);
    setHintMessage(null);
    setInvalidNode(null);
    setIsPaused(false);
    setFeedback({
      type: 'idle',
      text: isConnect
        ? 'Join every matching animal pair and fill every tile!'
        : 'Draw a safe path from the parent to its baby!',
    });
  }, [isSuccess, isJourneying, startK, isConnect]);

  const hintsRemaining =
    level.maxHints !== undefined ? Math.max(0, level.maxHints - hintsUsed) : null;

  const handleHint = useCallback(() => {
    if (isPaused || isSuccess || isJourneying) return;
    if (level.maxHints !== undefined && hintsUsed >= level.maxHints) {
      setFeedback({ type: 'info', text: `No hints left (${hintsUsed}/${level.maxHints} used). You’ve got this!` });
      return;
    }
    const hint = getNextHint(level, selectedPath);
    audioEngine.playHint();
    setHintsUsed((h) => h + 1);
    onHintUsed();
    setHintNode(hint.nextNode);
    setHintMessage(hint.message);
    setFeedback({ type: 'info', text: hint.message });
    if (hint.backtrackTo !== undefined && hint.backtrackTo < selectedPath.length - 1) {
      onNotify('warning', hint.message);
    }
  }, [isPaused, isSuccess, isJourneying, level, hintsUsed, selectedPath, onHintUsed, onNotify]);

  const handleTogglePause = useCallback(() => {
    if (isSuccess || isJourneying) return;
    setIsPaused((prev) => !prev);
  }, [isSuccess, isJourneying]);

  const startValidatedJourney = useCallback(
    (pathToRun: string[]) => {
      if (isPaused || isSuccess || isJourneying) return;
      const result = validatePath(level, pathToRun);
      if (!result.valid) {
        audioEngine.playBlocked();
        setCheckPathError(true);
        if (checkErrorTimerRef.current) window.clearTimeout(checkErrorTimerRef.current);
        checkErrorTimerRef.current = window.setTimeout(() => setCheckPathError(false), 950);
        const msg =
          result.status === 'incomplete'
            ? 'Almost there! Find a path to the baby.'
            : result.message;
        setFeedback({ type: result.status === 'incomplete' ? 'info' : 'error', text: msg });
        if (result.status !== 'incomplete') {
          onNotify('error', msg);
        }
        if (result.invalidIndex !== undefined && pathToRun[result.invalidIndex]) {
          setInvalidNode(pathToRun[result.invalidIndex]);
          if (invalidNodeTimerRef.current) window.clearTimeout(invalidNodeTimerRef.current);
          invalidNodeTimerRef.current = window.setTimeout(() => {
            invalidNodeTimerRef.current = null;
            setInvalidNode(null);
          }, 400);
        }
        return;
      }
      setCheckPathError(false);

      const movesUsed = Math.max(0, pathToRun.length - 1);
      const breakdown = calculateScore(level, movesUsed, elapsedSeconds, hintsUsed);

      // Animate the parent animal step-by-step along the exact drawn route
      setIsJourneying(true);
      setJourneyNode(pathToRun[0]);
      setFeedback({
        type: 'success',
        text: `${story.parentName} is following your path to ${story.babyName}!`,
      });

      const stepMs = Math.max(135, Math.min(240, Math.round(1700 / Math.max(1, movesUsed))));
      let stepIdx = 0;

      if (journeyIntervalRef.current) window.clearInterval(journeyIntervalRef.current);
      journeyIntervalRef.current = window.setInterval(() => {
        stepIdx += 1;
        if (stepIdx < pathToRun.length) {
          setJourneyNode(pathToRun[stepIdx]);
          audioEngine.playJourneyStep(stepIdx);
        }
        if (stepIdx >= pathToRun.length - 1) {
          if (journeyIntervalRef.current) {
            window.clearInterval(journeyIntervalRef.current);
            journeyIntervalRef.current = null;
          }
          setIsJourneying(false);
          setJourneyNode(pathToRun[pathToRun.length - 1]);
          setIsSuccess(true);
          audioEngine.playVictory();
          setFeedback({ type: 'success', text: `FAMILY REUNITED! ${story.reunionText}` });
          onNotify('success', `FAMILY REUNITED! +${breakdown.totalScore} points`);

          completionTimerRef.current = window.setTimeout(() => {
            onComplete({
              level,
              path: pathToRun,
              breakdown,
              movesUsed,
              timeTaken: elapsedSeconds,
              hintsUsed,
            });
          }, 950);
        }
      }, stepMs);
    },
    [
      isPaused,
      isSuccess,
      isJourneying,
      level,
      elapsedSeconds,
      hintsUsed,
      onNotify,
      onComplete,
      story.parentName,
      story.babyName,
      story.reunionText,
    ]
  );

  const handleCheckPath = useCallback(() => {
    if (isConnect) {
      if (isPaused || isSuccess) return;
      const res = validateColorConnect(level, connectPaths);
      if (!res.valid) {
        audioEngine.playBlocked();
        setCheckPathError(true);
        if (checkErrorTimerRef.current) window.clearTimeout(checkErrorTimerRef.current);
        checkErrorTimerRef.current = window.setTimeout(() => setCheckPathError(false), 950);
        setFeedback({ type: res.status === 'incomplete' || res.status === 'empty_tiles' ? 'info' : 'error', text: res.message });
        return;
      }
      setCheckPathError(false);
      const totalMoves = Object.values(connectPaths).reduce((sum, arr) => sum + Math.max(0, arr.length - 1), 0);
      const breakdown = calculateScore(level, totalMoves, elapsedSeconds, hintsUsed);
      setIsSuccess(true);
      audioEngine.playVictory();
      setFeedback({ type: 'success', text: `FAMILY REUNITED! ${story.reunionText}` });
      onNotify('success', `ALL PAIRS CONNECTED! +${breakdown.totalScore} points`);
      completionTimerRef.current = window.setTimeout(() => {
        onComplete({
          level,
          path: [],
          connectPaths,
          breakdown,
          movesUsed: totalMoves,
          timeTaken: elapsedSeconds,
          hintsUsed,
        });
      }, 900);
      return;
    }
    startValidatedJourney(selectedPath);
  }, [isConnect, isPaused, isSuccess, level, connectPaths, elapsedSeconds, hintsUsed, story.reunionText, onNotify, onComplete, startValidatedJourney, selectedPath]);

  const handleDrawRelease = useCallback(
    (reachedEnd: boolean, currentPathLength: number, finalPath: string[]) => {
      if (isPaused || isSuccess || isJourneying) return;
      const candidate = finalPath.length > 0 ? finalPath : pathRef.current;
      if (reachedEnd) {
        startValidatedJourney(candidate);
      } else if (currentPathLength > 1) {
        setFeedback({ type: 'info', text: 'Almost there! Find a path to the baby.' });
      }
    },
    [isPaused, isSuccess, isJourneying, startValidatedJourney]
  );

  const handleSimpleDrawRelease = useCallback(
    (fp: string[]) => handleDrawRelease(fp[fp.length - 1] === endK, fp.length, fp),
    [handleDrawRelease, endK]
  );

  const handleResume = useCallback(() => setIsPaused(false), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showIntro) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        e.preventDefault();
        handleTogglePause();
      } else if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'u' || e.key === 'U') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReset();
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        handleHint();
      } else if (e.key === 'Enter' && target?.dataset?.node === undefined) {
        if (selectedPath[selectedPath.length - 1] === endK) {
          e.preventDefault();
          handleCheckPath();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIntro, handleTogglePause, handleUndo, handleReset, handleHint, handleCheckPath, selectedPath, endK]);

  const movesUsed = isConnect
    ? Object.values(connectPaths).reduce((sum, arr) => sum + Math.max(0, arr.length - 1), 0)
    : Math.max(0, selectedPath.length - 1);
  const liveScorePreview = calculateScore(level, Math.max(movesUsed, optimalLength), elapsedSeconds, hintsUsed);
  const progressPct = Math.min(100, Math.round((movesUsed / Math.max(1, optimalLength)) * 100));
  const atFinish = isConnect
    ? validateColorConnect(level, connectPaths).valid
    : selectedPath[selectedPath.length - 1] === endK;
  const checkPathState: ActionButtonState = isSuccess
    ? 'success'
    : isJourneying
      ? 'loading'
      : checkPathError
        ? 'error'
        : 'idle';

  return (
    <main className="min-h-[calc(100vh-5rem)] rr-grid-bg">
      {showIntro && (
        <Suspense fallback={null}>
          <LevelIntroModal
            level={level}
            story={story}
            onStart={() => setShowIntro(false)}
            onSkip={() => setShowIntro(false)}
          />
        </Suspense>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('levels')}
              className="rr-glass-control inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium text-[#102447] dark:text-[#F5F7FF] hover:border-[#1769FF]/45 transition-colors shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Levels</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#637795] dark:text-[#A6B1C8]">
                <span>{level.isDaily ? 'Daily Rescue' : `${t.level} ${String(level.number).padStart(2, '0')}`}</span>
                <span aria-hidden="true">·</span>
                <span style={{ color: story.theme.accentHex }} className="font-semibold">
                  {story.familyTitle}
                </span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="hidden sm:inline">{story.biomeLabel}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#102447] dark:text-[#F5F7FF] truncate">
                {story.introTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowIntro(true)}
              aria-label="Replay level story introduction"
              className="rr-glass-control inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl text-sm font-medium text-[#102447] dark:text-[#A6B1C8] cursor-pointer"
            >
              <BookOpen className="w-4 h-4" style={{ color: story.theme.accentHex }} />
              <span className="hidden sm:inline">Story</span>
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={settings.soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
              className="rr-glass-control w-10 h-10 inline-flex items-center justify-center rounded-xl text-[#102447] dark:text-[#A6B1C8] cursor-pointer"
            >
              {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('instructions')}
              aria-label="Open instructions and hints guide"
              className="rr-glass-control inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl text-sm font-medium text-[#102447] dark:text-[#A6B1C8] cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
              <span className="hidden sm:inline">Guide</span>
            </button>
            <button
              type="button"
              onClick={handleTogglePause}
              aria-label={isPaused ? t.resume : t.pause}
              className="rr-glass-control inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl text-sm font-semibold text-[#102447] dark:text-[#F5F7FF] hover:border-[#1769FF]/45 cursor-pointer"
            >
              {isPaused ? <Play className="w-4 h-4 text-[#20C997]" /> : <Pause className="w-4 h-4 text-[#1769FF] dark:text-[#398BFF]" />}
              <span>{isPaused ? t.resume : t.pause}</span>
            </button>
          </div>
        </div>

        {guestMode && (
          <p
            data-testid="guest-notice"
            className="mb-4 text-xs font-medium text-[#637795] dark:text-[#A6B1C8]"
          >
            Guest progress is saved only in this browser and does not appear on the global leaderboard.
          </p>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive Maze Column */}
          <div className="lg:col-span-8 flex flex-col gap-5">
            {/* Floating Glass Metrics Strip */}
            <div className="rr-glass-card rounded-2xl grid grid-cols-4 gap-2 sm:gap-4 p-4">
              <div>
                <p className="text-[11px] font-medium text-[#637795] dark:text-[#A6B1C8]">{t.time}</p>
                <p data-testid="game-timer" className="text-base sm:text-xl font-mono font-bold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                  {formatTime(elapsedSeconds)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#637795] dark:text-[#A6B1C8]">{t.moves}</p>
                <p data-testid="game-moves" className="text-base sm:text-xl font-mono font-bold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                  {movesUsed}
                  <span className="text-xs font-normal text-[#637795] dark:text-[#A6B1C8]/70">/{optimalLength}</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#637795] dark:text-[#A6B1C8]">{t.score}</p>
                <p data-testid="game-score" className="text-base sm:text-xl font-mono font-bold tabular-nums text-[#1769FF] dark:text-[#398BFF]">
                  {liveScorePreview.totalScore}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#637795] dark:text-[#A6B1C8]">Hints</p>
                <p data-testid="game-hints" className="text-base sm:text-xl font-mono font-bold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                  {hintsUsed}
                  {level.maxHints !== undefined && (
                    <span className="text-xs font-normal text-[#637795] dark:text-[#A6B1C8]/70">/{level.maxHints}</span>
                  )}
                </p>
              </div>
            </div>

            <motion.div
              key={level.id}
              initial={{ opacity: 0, scale: 0.985, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="py-1"
            >
              <BoardZoomPan showControls={showZoomPan}>
                <Suspense fallback={<PathDrawingLoader label="Loading board..." compact />}>
                {puzzleType === 'connect' ? (
                  <ColorConnectBoard
                    level={level}
                    connectPaths={connectPaths}
                    onChangePaths={setConnectPaths}
                    onDrawingChange={setIsDrawing}
                    isPaused={isPaused}
                    isSuccess={isSuccess}
                  />
                ) : puzzleType === 'ring' ? (
                  <RingMazeBoard
                    level={level}
                    selectedPath={selectedPath}
                    hintNode={hintNode}
                    invalidNode={invalidNode}
                    isPaused={isPaused}
                    isJourneying={isJourneying}
                    overrideParentNode={journeyNode}
                    isSuccess={isSuccess}
                    onSelectNode={handleSelectNode}
                    onDrawingChange={setIsDrawing}
                    onDrawRelease={handleSimpleDrawRelease}
                  />
                ) : puzzleType === 'wall' || puzzleType === 'sneaky' || puzzleType === 'maze3d' ? (
                  <WallMazeBoard
                    level={level}
                    selectedPath={selectedPath}
                    hintNode={hintNode}
                    invalidNode={invalidNode}
                    isPaused={isPaused}
                    isJourneying={isJourneying}
                    overrideParentNode={journeyNode}
                    isSuccess={isSuccess}
                    is3D={puzzleType === 'maze3d'}
                    onSelectNode={handleSelectNode}
                    onDrawingChange={setIsDrawing}
                    onDrawRelease={handleSimpleDrawRelease}
                  />
                ) : (
                  <MazeBoard
                    level={level}
                    selectedPath={selectedPath}
                    hintNode={hintNode}
                    invalidNode={invalidNode}
                    isPaused={isPaused}
                    isJourneying={isJourneying}
                    overrideParentNode={journeyNode}
                    isSuccess={isSuccess}
                    checkpointsHit={checkpointsHit}
                    nearMissNodes={nearMissNodes}
                    showCoords={settings.showGridCoords}
                    highContrast={settings.highContrastNodes}
                    onSelectNode={handleSelectNode}
                    onDrawingChange={setIsDrawing}
                    onDrawObstacle={handleDrawObstacle}
                    onDrawRelease={handleDrawRelease}
                    onCheckpointHit={handleCheckpointHit}
                    onNearMiss={handleNearMiss}
                    onResume={handleResume}
                  />
                )}
                </Suspense>
              </BoardZoomPan>
            </motion.div>

            {/* Live Validation Glass Banner */}
            <div
              role="status"
              aria-live="polite"
              data-testid="game-feedback"
              className={`rounded-2xl border px-4 py-3 text-sm flex items-center justify-between gap-3 backdrop-blur-md transition-colors ${
                feedback.type === 'error'
                  ? 'border-[#F05265]/45 bg-[#FFEFF2]/90 dark:bg-[#F05265]/12 text-[#B81E32] dark:text-[#FF9AA7]'
                  : feedback.type === 'success'
                    ? 'border-[#20C997]/55 bg-[#E5FBF3]/95 dark:bg-[#20C997]/14 text-[#0D6E52] dark:text-[#7BF0C5]'
                    : feedback.type === 'info'
                      ? 'border-[#1769FF]/30 bg-[#F0F7FF]/90 dark:bg-[#1769FF]/12 text-[#102447] dark:text-[#DCEBFF]'
                      : 'rr-glass-control text-[#637795] dark:text-[#A6B1C8]'
              }`}
            >
              <span>{feedback.text}</span>
              {hintMessage && (
                <button
                  type="button"
                  onClick={() => {
                    setHintNode(null);
                    setHintMessage(null);
                  }}
                  aria-label="Clear hint clue"
                  className="text-current/70 hover:text-current shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Floating Glass Controls Bar */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
              <GlassButton
                variant={atFinish ? 'success' : 'primary'}
                onClick={handleCheckPath}
                disabled={isPaused || isSuccess || isJourneying}
                actionState={checkPathState}
                className="col-span-2 sm:flex-1 px-5 py-3 text-sm"
              >
                {checkPathState !== 'loading' && <CheckCircle2 className="w-4 h-4" />}
                <span>
                  {isSuccess
                    ? 'Reunited!'
                    : isJourneying
                      ? 'Traveling...'
                      : checkPathError
                        ? 'Try Again'
                        : t.checkPath}
                </span>
              </GlassButton>
              <div className="col-span-2 sm:col-span-1 flex items-center justify-center sm:justify-start gap-3">
                <GameActionCircleButton
                  variant="undo"
                  ariaLabel={t.undo}
                  tooltip={t.undo}
                  onClick={handleUndo}
                  disabled={isPaused || isSuccess || isJourneying || selectedPath.length <= 1}
                >
                  <Undo2 className="w-[19px] h-[19px]" aria-hidden="true" />
                </GameActionCircleButton>
                <GameActionCircleButton
                  variant="reset"
                  ariaLabel={t.reset}
                  tooltip={t.reset}
                  onClick={handleReset}
                  disabled={isSuccess || isJourneying}
                >
                  <RotateCcw className="w-[19px] h-[19px]" aria-hidden="true" />
                </GameActionCircleButton>
                <GameActionCircleButton
                  variant="hint"
                  ariaLabel={
                    hintsRemaining !== null ? `${t.hint} (${hintsRemaining} left)` : t.hint
                  }
                  tooltip={hintsRemaining !== null ? `${t.hint} (${hintsRemaining})` : t.hint}
                  onClick={handleHint}
                  disabled={isPaused || isSuccess || isJourneying || hintsRemaining === 0}
                >
                  <Lightbulb className="w-[19px] h-[19px]" aria-hidden="true" />
                </GameActionCircleButton>
              </div>
            </div>
          </div>

          {/* Steady Glass Side Info Panel */}
          <aside className="lg:col-span-4 rr-glass-panel rounded-3xl overflow-hidden">
            <button
              type="button"
              onClick={() => setPanelOpen((o) => !o)}
              aria-expanded={panelOpen}
              className="w-full px-6 py-4 flex items-center justify-between text-left border-b border-[#1769FF]/12 dark:border-white/[0.08] lg:cursor-default"
            >
              <span className="text-sm font-bold text-[#102447] dark:text-[#F5F7FF]">
                {story.familyTitle} Briefing
              </span>
              <span className="lg:hidden text-[#637795] dark:text-[#A6B1C8]">
                {panelOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </span>
            </button>

            <div className={`${panelOpen ? 'block' : 'hidden'} lg:block p-6 space-y-6`}>
              <div>
                <p className="text-sm text-[#637795] dark:text-[#A6B1C8] leading-relaxed">
                  {story.storyText}
                </p>
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-[#637795] dark:text-[#A6B1C8] mb-1.5">
                    <span>Route Progress vs Par</span>
                    <span className="font-mono font-bold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                      {atFinish ? 100 : progressPct}%
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#DCEBFF]/85 dark:bg-[#080D1B] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-200"
                      style={{
                        width: `${atFinish ? 100 : progressPct}%`,
                        backgroundImage: `linear-gradient(90deg, ${story.theme.pathStart}, ${story.theme.pathEnd})`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-[#1769FF]/12 dark:border-white/[0.08]">
                <h2 className="text-xs font-bold text-[#102447] dark:text-[#F5F7FF]">Rescue Legend</h2>
                <div className="grid grid-cols-2 gap-2.5 text-xs text-[#637795] dark:text-[#A6B1C8]">
                  <div className="flex items-center gap-2">
                    <AnimalCharacter species={story.species} role="parent" size={26} />
                    <span className="truncate">{story.parentName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <AnimalCharacter species={story.species} role="baby" size={24} />
                    <span className="truncate">{story.babyName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-[#1769FF] border border-white/80 shrink-0" />
                    <span>Selected Path</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {puzzleType === 'grid' ? (
                      <span className="w-6 h-6 rounded-md bg-[#FFEFF2] border border-[#F05265]/60 flex items-center justify-center overflow-hidden shrink-0">
                        <BiomeObstacle biome={story.biome} />
                      </span>
                    ) : (
                      <span
                        className="w-6 h-6 rounded-md border flex items-center justify-center shrink-0"
                        style={{
                          borderColor: `${story.theme.accentHex}66`,
                          backgroundColor: `${story.theme.accentHex}18`,
                        }}
                      >
                        <span
                          className="w-3.5 h-1 rounded-full"
                          style={{ backgroundColor: story.theme.accentHex }}
                        />
                      </span>
                    )}
                    <span className="truncate">{story.theme.obstacleLabel}</span>
                  </div>
                  {puzzleType === 'grid' && (
                    <div className="flex items-center gap-2 col-span-2">
                      <span className="w-5 h-5 rounded-md border border-dashed border-[#F05265] flex items-center justify-center shrink-0">
                        <span className="w-0.5 h-3.5 bg-[#F05265] rounded-full" />
                      </span>
                      <span>Sealed Bridge (cannot cross directly)</span>
                    </div>
                  )}
                  {Boolean(level.keys?.length) && (
                    <div className="flex items-center gap-2 col-span-2">
                      <span className="w-5 h-5 rounded-md border border-[#D97706]/50 bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <span>
                        {level.keys?.some((k) => k.order != null)
                          ? 'Ordered Keys (collect in number order)'
                          : 'Keys unlock matching gates'}
                      </span>
                    </div>
                  )}
                  {Boolean(level.portals?.length) && (
                    <div className="flex items-center gap-2 col-span-2">
                      <span className="w-5 h-5 rounded-full border-2 border-dashed border-[#14B8A6] text-[#0D9488] text-[9px] font-bold flex items-center justify-center shrink-0">
                        A
                      </span>
                      <span>Paired Portals (teleport between twins)</span>
                    </div>
                  )}
                  {Boolean(level.ringConfig?.rotations?.length) && (
                    <div className="flex items-center gap-2 col-span-2">
                      <span className="w-5 h-5 rounded-md border border-[#334155]/40 bg-[#E2E8F0] text-[#1E293B] text-[10px] font-bold flex items-center justify-center shrink-0">
                        ↻
                      </span>
                      <span>Rotating Rings (walls shift on step interval)</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-[#1769FF]/12 dark:border-white/[0.08] flex items-center justify-between text-xs">
                <span className="text-[#637795] dark:text-[#A6B1C8]">Personal Best</span>
                <span className="font-mono font-semibold tabular-nums text-[#102447] dark:text-[#F5F7FF]">
                  {levelProgress?.completed
                    ? `${levelProgress.bestScore} pts · ${levelProgress.bestMoves}m · ${formatTime(levelProgress.bestTime)}`
                    : 'Not completed yet'}
                </span>
              </div>

              {hintsUsed > 0 && (
                <div className="pt-4 border-t border-[#1769FF]/12 dark:border-white/[0.08]">
                  <p className="text-xs font-bold text-[#1769FF] dark:text-[#398BFF] mb-1">Clue</p>
                  <p className="text-xs text-[#637795] dark:text-[#A6B1C8] leading-relaxed">
                    {level.hintNote}
                  </p>
                </div>
              )}

              {level.checkpoints && level.checkpoints.length > 0 && (
                <div className="pt-4 border-t border-[#1769FF]/12 dark:border-white/[0.08] flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#637795] dark:text-[#A6B1C8]">
                    <Star className="w-3.5 h-3.5 fill-[#FBBF24] text-[#D97706]" />
                    Checkpoints
                  </span>
                  <span className="font-mono font-bold tabular-nums text-[#D97706] dark:text-[#FBBF24]">
                    {checkpointsHit.length}/{level.checkpoints.length}
                  </span>
                </div>
              )}

              {!level.isDaily && (
                <div className="pt-4 border-t border-[#1769FF]/12 dark:border-white/[0.08]">
                  <p className="text-xs font-bold text-[#102447] dark:text-[#F5F7FF] mb-2.5">Quick Switch</p>
                  <div className="grid grid-cols-5 gap-1.5">
                    {allCampaignLevels.map((lvl) => {
                      const unlocked = unlockedLevelIds.includes(lvl.id);
                      const active = lvl.id === level.id;
                      return (
                        <button
                          key={lvl.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onSwitchLevel(lvl.id)}
                          aria-label={`Switch to Level ${lvl.number}: ${lvl.title}${unlocked ? '' : ' (locked)'}`}
                          className={`h-8 rounded-lg text-xs font-mono tabular-nums transition-all ${
                            active
                              ? 'bg-[#1769FF] text-white font-bold shadow-[0_6px_14px_-4px_rgba(23,105,255,0.5)]'
                              : unlocked
                                ? 'bg-white dark:bg-[#080D1B] text-[#102447] dark:text-[#A6B1C8] hover:text-[#1769FF] border border-[#DCEBFF] dark:border-white/10 cursor-pointer'
                                : 'bg-[#F0F7FF]/55 dark:bg-[#080D1B]/40 text-[#637795]/45 dark:text-[#A6B1C8]/30 cursor-not-allowed'
                          }`}
                        >
                          {lvl.number}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-[#1769FF]/12 dark:border-white/[0.08] text-[11px] text-[#637795] dark:text-[#A6B1C8] leading-relaxed">
                Draw: Press &amp; drag from parent to baby · Keys: Arrow/WASD · Enter · U undo · R reset · H hint · P pause
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
