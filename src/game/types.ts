export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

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

export interface PuzzleLevel {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  description: string;
  difficulty: Difficulty;
  rows: number;
  cols: number;
  start: GridCoord;
  end: GridCoord;
  blocked: GridCoord[];
  /** Optional explicit blocked edges between adjacent open nodes */
  blockedEdges?: BlockedEdge[];
  /** Optional glowing checkpoints along the rescue adventure */
  checkpoints?: GridCoord[];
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
}

export type ValidationStatus =
  | 'valid'
  | 'incomplete'
  | 'wrong_start'
  | 'blocked_node'
  | 'blocked_edge'
  | 'illegal_jump'
  | 'empty';

export interface ValidationResult {
  valid: boolean;
  status: ValidationStatus;
  message: string;
  invalidIndex?: number;
  optimalLength?: number;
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
}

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
  breakdown: ScoreBreakdown;
  movesUsed: number;
  parMoves: number;
  timeTaken: number;
  hintsUsed: number;
  isNewBest: boolean;
  unlockedNextLevel: PuzzleLevel | null;
  path: string[];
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
  registeredAccounts: Array<{
    email: string;
    passwordHash: string;
    username: string;
    avatarId: string;
  }>;
}

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'error' | 'warning';
  text: string;
}
