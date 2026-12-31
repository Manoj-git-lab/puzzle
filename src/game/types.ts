export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert' | 'Master';

export type PuzzleType = 'grid' | 'wall' | 'ring' | 'sneaky' | 'connect' | 'maze3d';

export type PageRoute =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'levels'
  | 'play'
  | 'instructions'
  | 'victory'
  | 'achievements'
  | 'leaderboard'
  | 'profile'
  | 'settings'
  | 'about';

export type NodeKind = 'start' | 'end' | 'open' | 'blocked';

export interface GridCoord {
  row: number;
  col: number;
}

export interface BlockedEdge {
  from: string;
  to: string;
}

export interface KeyDef {
  id: string;
  row: number;
  col: number;
  color: string;
  label?: string;
  /** Optional pickup sequence order (1, 2, 3...). Lower-order keys must be collected first. */
  order?: number;
}

export interface PortalDef {
  id: string;
  from: GridCoord;
  to: GridCoord;
  color: string;
  label?: string;
}

export interface GateDef {
  id: string;
  keyId: string;
  from: string;
  to: string;
  color: string;
}

export interface GuardDef {
  id: string;
  name: string;
  kind: 'sleeping' | 'patrol';
  /** Deterministic tile sequence; position at step t is patrol[t % patrol.length] (ping-pong baked in). */
  patrol: GridCoord[];
}

export interface RingRotationRule {
  /** Ring band index (0 = outermost ring). */
  ring: number;
  /** Rotates by 1 sector every stepInterval moves. */
  stepInterval: number;
  /** +1 clockwise, -1 counter-clockwise. */
  direction: 1 | -1;
}

export interface RingConfig {
  rings: number;
  sectors: number;
  /** Number of doors connecting the innermost ring to the center sanctuary (row === rings, col === 0). */
  centerDoors?: number;
  /** Circular (classic) or layered square fortress. */
  shape?: 'circle' | 'square';
  /** Optional deterministic step-based ring rotations. */
  rotations?: RingRotationRule[];
}

export type MasterThemeId =
  | 'honey'
  | 'frozen'
  | 'ring_fortress'
  | 'cat_cheese'
  | 'color_chaos'
  | 'crystal_labyrinth'
  | 'grand_finale';

export type ConnectIcon =
  | 'fox'
  | 'turtle'
  | 'bird'
  | 'bee'
  | 'bunny'
  | 'fish'
  | 'bear'
  | 'owl'
  | 'panda'
  | 'whale';

export interface ConnectPairDef {
  id: string;
  name: string;
  color: string;
  icon: ConnectIcon;
  start: GridCoord;
  end: GridCoord;
}

export interface DifficultyMetrics {
  score: number;
  deadEnds: number;
  branchingFactor: number;
  optimalMoves: number;
}

export interface PuzzleSubmission {
  path?: string[];
  connectPaths?: Record<string, string[]>;
}

export interface PuzzleLevel {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  description: string;
  difficulty: Difficulty;
  /** Puzzle mechanics variant (defaults to 'grid' for levels 1–20). */
  puzzleType?: PuzzleType;
  /** Optional seed for deterministic level generation. */
  seed?: number;
  /** Marks Stage 1 preview levels so reviewers can play them immediately before Stage 2+ batch unlock. */
  isStageSample?: boolean;
  /** Marks a Master-tier sample level built for review prior to generating all 25 Master levels. */
  isMasterSample?: boolean;
  /** Visual theme override for Master-tier level sets. */
  masterTheme?: MasterThemeId;
  /** Carves blocked outer corners visually into an irregular ice island silhouette. */
  irregularShape?: boolean;
  /** Maximum number of hints allowed on this level (undefined = unlimited). */
  maxHints?: number;
  rows: number;
  cols: number;
  start: GridCoord;
  end: GridCoord;
  blocked: GridCoord[];
  /** Optional explicit blocked edges (thin walls or sealed bridges) between adjacent open nodes */
  blockedEdges?: BlockedEdge[];
  /** Optional glowing checkpoints along the rescue adventure */
  checkpoints?: GridCoord[];
  /** Optional keys that unlock matching gates */
  keys?: KeyDef[];
  /** Optional locked gates between adjacent nodes requiring a matching keyId */
  gates?: GateDef[];
  /** Optional paired bidirectional teleport portals */
  portals?: PortalDef[];
  /** Optional collectible food coordinates (used in Sneaky mazes) */
  foods?: GridCoord[];
  /** Optional sleeping or patrolling cat guards / moving obstacles */
  guards?: GuardDef[];
  /** Optional strict move limit */
  moveLimit?: number;
  /** Optional concentric ring layout config */
  ringConfig?: RingConfig;
  /** Optional Color Connect endpoint pairs */
  connectPairs?: ConnectPairDef[];
  /** Target move count (edges) for 3-star efficiency */
  parMoves: number;
  /** Target seconds for full time bonus */
  targetTime: number;
  /** Base points awarded on completion */
  basePoints: number;
  /** Is this the special daily challenge? */
  isDaily?: boolean;
  /** Is this the guided tutorial mini-maze? */
  isTutorial?: boolean;
  /** Optional short tip revealed alongside hints */
  hintNote: string;
  /** Optional artwork key for level cards */
  artwork?: 'beginner' | 'advanced';
  /** Computed solver difficulty metrics */
  difficultyMetrics?: DifficultyMetrics;
}

export type ValidationStatus =
  | 'valid'
  | 'incomplete'
  | 'wrong_start'
  | 'blocked_node'
  | 'blocked_edge'
  | 'locked_gate'
  | 'illegal_jump'
  | 'move_limit'
  | 'caught_guard'
  | 'missing_food'
  | 'crossing_path'
  | 'empty_tiles'
  | 'empty';

export interface ValidationResult {
  valid: boolean;
  status: ValidationStatus;
  message: string;
  invalidIndex?: number;
  optimalLength?: number;
  pairId?: string;
}

export interface ScoreBreakdown {
  basePoints: number;
  efficiencyBonus: number;
  timeBonus: number;
  hintPenalty: number;
  totalScore: number;
  stars: 1 | 2 | 3;
}

export interface LevelProgress {
  completed: boolean;
  bestScore: number;
  bestMoves: number;
  bestTime: number;
  stars: 0 | 1 | 2 | 3;
  attempts: number;
}

export interface GameHistoryEntry {
  id: string;
  levelId: string;
  levelNumber: number;
  levelTitle: string;
  difficulty: Difficulty;
  score: number;
  moves: number;
  parMoves: number;
  timeSeconds: number;
  hintsUsed: number;
  stars: 1 | 2 | 3;
  completedAt: string;
  /** Exact route path saved locally so guest runs can be re-checked on the server upon sign-up */
  path?: string[];
  /** Exact colour-connect paths for server-side verification */
  connectPaths?: Record<string, string[]>;
  verified?: boolean;
}

export type PendingPlayTarget =
  | { kind: 'level'; levelId: string }
  | { kind: 'practice' }
  | { kind: 'next' }
  | { kind: 'daily' };

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  avatarId: string;
  isGuest: boolean;
  isAuthenticated: boolean;
  bio: string;
  joinedAt: string;
  streakDays: number;
  lastPlayedDate: string | null;
}

export type ThemeMode = 'dark' | 'light';
export type MotionMode = 'system' | 'full' | 'reduced';
export type LanguageCode = 'en' | 'es' | 'fr';

export interface AppSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  theme: ThemeMode;
  motion: MotionMode;
  language: LanguageCode;
  highContrastNodes: boolean;
  showGridCoords: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: 'Progression' | 'Mastery' | 'Consistency' | 'Exploration';
  target: number;
  rewardPoints: number;
  icon: 'compass' | 'zap' | 'shield' | 'award' | 'flame' | 'target' | 'star' | 'layers' | 'clock' | 'crown';
}

export interface VictorySnapshot {
  levelId: string;
  levelNumber: number;
  levelTitle: string;
  difficulty: Difficulty;
  puzzleType?: PuzzleType;
  breakdown: ScoreBreakdown;
  movesUsed: number;
  parMoves: number;
  timeTaken: number;
  hintsUsed: number;
  isNewBest: boolean;
  unlockedNextLevel: PuzzleLevel | null;
  path: string[];
  connectPaths?: Record<string, string[]>;
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  username: string;
  avatarId: string;
  points: number;
  completedLevels: number;
  change: number;
  isCurrentPlayer?: boolean;
  badge?: string;
}

export interface PersistedState {
  profile: UserProfile;
  progress: Record<string, LevelProgress>;
  unlockedLevelNumbers: number[];
  history: GameHistoryEntry[];
  settings: AppSettings;
  visitedPages: PageRoute[];
  hintsTotalUsed: number;
  tutorialCompleted: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'error' | 'warning';
  text: string;
}
