import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Play, RotateCcw } from 'lucide-react';
import { MazeBoard } from '../components/MazeBoard';
import { GlassButton } from '../components/UI';
import {
  areOrthogonallyAdjacent,
  buildBlockedSets,
  findShortestPathBFS,
  nodeKey,
  validatePath,
} from '../game/engine';
import { TUTORIAL_LEVEL } from '../game/levels';
import { PageRoute } from '../game/types';

export function InstructionsPage({
  onNavigate,
  onTutorialComplete,
  tutorialCompleted,
}: {
  onNavigate: (route: PageRoute, opts?: { levelId?: string }) => void;
  onTutorialComplete: () => void;
  tutorialCompleted: boolean;
}) {
  const startK = nodeKey(TUTORIAL_LEVEL.start.row, TUTORIAL_LEVEL.start.col);
  const endK = nodeKey(TUTORIAL_LEVEL.end.row, TUTORIAL_LEVEL.end.col);
  const { blockedNodes } = useMemo(() => buildBlockedSets(TUTORIAL_LEVEL), []);
  const exampleSolution = useMemo(() => findShortestPathBFS(TUTORIAL_LEVEL) ?? [], []);

  const [path, setPath] = useState<string[]>([startK]);
  const [status, setStatus] = useState('Click an adjacent glowing open node to start your practice route.');
  const [solved, setSolved] = useState(false);
  const [invalidNode, setInvalidNode] = useState<string | null>(null);
  const [demoStep, setDemoStep] = useState(1);

  // Animated BFS example playback
  useEffect(() => {
    const id = window.setInterval(() => {
      setDemoStep((prev) => (prev >= exampleSolution.length ? 1 : prev + 1));
    }, 850);
    return () => window.clearInterval(id);
  }, [exampleSolution.length]);

  const handleSelectNode = (key: string) => {
    if (solved) return;
    if (blockedNodes.has(key)) {
      setInvalidNode(key);
      setStatus('Blocked barrier! Red X nodes cannot be entered — route around them.');
      window.setTimeout(() => setInvalidNode(null), 360);
      return;
    }
    const idx = path.indexOf(key);
    if (idx !== -1) {
      setPath((p) => p.slice(0, idx + 1));
      setStatus('Backtracked cleanly. Choose another adjacent move.');
      return;
    }
    const tail = path[path.length - 1];
    if (!areOrthogonallyAdjacent(tail, key)) {
      setInvalidNode(key);
      setStatus('No diagonal or long jumps. Select a node directly up, down, left, or right.');
      window.setTimeout(() => setInvalidNode(null), 360);
      return;
    }
    const next = [...path, key];
    setPath(next);
    if (key === endK) {
      const check = validatePath(TUTORIAL_LEVEL, next);
      if (check.valid) {
        setSolved(true);
        setStatus('Tutorial complete! You are ready for the campaign levels.');
        onTutorialComplete();
      }
    } else {
      setStatus(`Step ${next.length - 1} connected. Keep heading toward the pulsing Finish beacon.`);
    }
  };

  const steps = [
    {
      num: '01',
      title: 'Start at the Green Beacon',
      body: 'Every puzzle begins at the green Start node (S). From there, available orthogonal neighbors highlight automatically.',
    },
    {
      num: '02',
      title: 'Avoid Blocked Nodes & Sealed Bridges',
      body: 'Red X tiles cannot be entered. On higher tiers, red gate bars between two open nodes prevent stepping directly across that link.',
    },
    {
      num: '03',
      title: 'Draw a Continuous Line',
      body: 'Press and hold on the parent animal (or current tip), then drag smoothly across open tiles with your mouse or finger. Drag back to undo.',
    },
    {
      num: '04',
      title: 'Release & Watch the Reunion',
      body: 'Release on the waiting baby (or press Check Path) to validate your route and watch the parent travel along your drawn path!',
    },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-10">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold tracking-wide text-[#1769FF] dark:text-[#398BFF] mb-2">
          Hints &amp; Instructions
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102447] dark:text-[#F5F7FF] text-balance">
          Master path-finding in under a minute
        </h1>
        <p className="mt-3 text-base text-[#637795] dark:text-[#A6B1C8] leading-relaxed">
          Learn how connected nodes, blocked barriers, sealed corridors, and BFS hints work on a live practice grid before tackling the main campaign.
        </p>
      </div>

      {/* Step-by-step glass cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {steps.map((s) => (
          <div key={s.num} className="rr-glass-card rounded-3xl p-6">
            <span className="font-mono text-xs font-bold text-[#1769FF] dark:text-[#398BFF]">
              {s.num}.
            </span>
            <h2 className="mt-2.5 text-base font-bold text-[#102447] dark:text-[#F5F7FF]">
              {s.title}
            </h2>
            <p className="mt-2 text-sm text-[#637795] dark:text-[#A6B1C8] leading-relaxed">
              {s.body}
            </p>
          </div>
        ))}
      </div>

      {/* Interactive Tutorial + Animated BFS Example */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <section className="rr-glass-panel rounded-3xl p-6 sm:p-7 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#102447] dark:text-[#F5F7FF]">
                Interactive Practice Board
              </h2>
              <p className="text-sm text-[#637795] dark:text-[#A6B1C8] mt-1">
                Connect Start to Finish right here to test the controls.
              </p>
            </div>
            {(solved || tutorialCompleted) && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#139E74] dark:text-[#20C997] shrink-0">
                <CheckCircle2 className="w-4 h-4" />
                Cleared
              </span>
            )}
          </div>

          <MazeBoard
            level={TUTORIAL_LEVEL}
            selectedPath={path}
            invalidNode={invalidNode}
            isSuccess={solved}
            compact
            showCoords
            onSelectNode={handleSelectNode}
          />

          <p className="text-sm font-medium text-[#102447] dark:text-[#A6B1C8] text-center">
            {status}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <GlassButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setPath([startK]);
                setSolved(false);
                setStatus('Board reset. Trace from Start to Finish.');
              }}
            >
              <RotateCcw className="w-4 h-4" />
              Reset Practice
            </GlassButton>
            <GlassButton
              type="button"
              variant="primary"
              size="sm"
              onClick={() => onNavigate('play', { levelId: 'lvl-1' })}
            >
              <Play className="w-4 h-4 fill-current" />
              Start Level 1
            </GlassButton>
          </div>
        </section>

        <section className="rr-glass-panel rounded-3xl p-6 sm:p-7 space-y-5">
          <div>
            <h2 className="text-xl font-bold text-[#102447] dark:text-[#F5F7FF]">
              Animated Shortest-Path Example
            </h2>
            <p className="text-sm text-[#637795] dark:text-[#A6B1C8] mt-1">
              Watch how Breadth-First Search traces the optimal 6-move route automatically.
            </p>
          </div>

          <MazeBoard
            level={TUTORIAL_LEVEL}
            selectedPath={exampleSolution.slice(0, demoStep)}
            compact
            showCoords
            onSelectNode={() => {}}
          />

          <div className="pt-3 border-t border-[#DCEBFF] dark:border-white/[0.08] flex items-center justify-between text-xs text-[#637795] dark:text-[#A6B1C8]">
            <span className="font-mono tabular-nums">
              Animated step {demoStep} of {exampleSolution.length}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('levels')}
              className="inline-flex items-center gap-1 font-semibold text-[#1769FF] dark:text-[#398BFF] hover:underline cursor-pointer"
            >
              Browse All Levels
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
