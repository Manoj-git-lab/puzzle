import { AchievementDef } from './types';

export const ASSETS = {
  logo: '/assets/aistudio/image_a6340be7.png',
  heroMaze: '/src/assets/images/hero_maze_core_1798528106319.jpg',
  heroGlassLight: '/src/assets/images/hero_glass_maze_light_1798529316488.jpg',
  levelBeginner: '/src/assets/images/level_beginner_node_1798528107324.jpg',
  levelAdvanced: '/src/assets/images/level_advanced_vault_1798528107150.jpg',
  avatarHero: '/src/assets/images/player_avatar_hero_1798528108249.jpg',
} as const;

export const AVATAR_PRESETS = [
  { id: 'explorer', label: 'Visor Explorer', type: 'image' as const, src: ASSETS.avatarHero },
  { id: 'cobalt', label: 'Cobalt Vector', type: 'glyph' as const, from: '#1769FF', to: '#398BFF', letters: 'CV' },
  { id: 'violet', label: 'Ice Relay', type: 'glyph' as const, from: '#398BFF', to: '#72B0FF', letters: 'IR' },
  { id: 'emerald', label: 'Signal Pulse', type: 'glyph' as const, from: '#20C997', to: '#398BFF', letters: 'SP' },
  { id: 'aurora', label: 'Horizon Arc', type: 'glyph' as const, from: '#1769FF', to: '#20C997', letters: 'HA' },
  { id: 'crimson', label: 'Barrier Breaker', type: 'glyph' as const, from: '#F05265', to: '#398BFF', letters: 'BB' },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-route',
    title: 'First Connection',
    description: 'Complete your first verified route from Start to Finish.',
    category: 'Progression',
    target: 1,
    rewardPoints: 100,
    icon: 'compass',
  },
  {
    id: 'beginner-clear',
    title: 'Grid Apprentice',
    description: 'Solve all 3 Beginner tier puzzle relays.',
    category: 'Progression',
    target: 3,
    rewardPoints: 250,
    icon: 'layers',
  },
  {
    id: 'intermediate-clear',
    title: 'Conduit Tactician',
    description: 'Clear all 3 Intermediate tier puzzle boards.',
    category: 'Progression',
    target: 3,
    rewardPoints: 400,
    icon: 'target',
  },
  {
    id: 'advanced-clear',
    title: 'Vault Navigator',
    description: 'Conquer all 3 Advanced labyrinth puzzles.',
    category: 'Progression',
    target: 3,
    rewardPoints: 600,
    icon: 'shield',
  },
  {
    id: 'expert-clear',
    title: 'Grand Cartographer',
    description: 'Master all 3 Expert 8x8 precision grids.',
    category: 'Mastery',
    target: 3,
    rewardPoints: 900,
    icon: 'crown',
  },
  {
    id: 'perfect-three',
    title: 'Optimal Precision',
    description: 'Earn 3 stars on at least 5 campaign levels.',
    category: 'Mastery',
    target: 5,
    rewardPoints: 500,
    icon: 'star',
  },
  {
    id: 'pure-instinct',
    title: 'Zero Hint Run',
    description: 'Finish 3 puzzles without using a single hint.',
    category: 'Mastery',
    target: 3,
    rewardPoints: 300,
    icon: 'award',
  },
  {
    id: 'speed-runner',
    title: 'Swift Signal',
    description: 'Validate any puzzle route in 20 seconds or less.',
    category: 'Mastery',
    target: 1,
    rewardPoints: 200,
    icon: 'clock',
  },
  {
    id: 'daily-spark',
    title: 'Daily Dispatch',
    description: 'Complete the featured Daily Challenge route.',
    category: 'Exploration',
    target: 1,
    rewardPoints: 350,
    icon: 'zap',
  },
  {
    id: 'streak-keeper',
    title: 'Steady Momentum',
    description: 'Maintain an active 3-day puzzle streak.',
    category: 'Consistency',
    target: 3,
    rewardPoints: 300,
    icon: 'flame',
  },
];

export const FAQ_ITEMS = [
  {
    q: 'How does route validation work in RouteRiddle?',
    a: 'Every board is modeled as an unweighted graph. When you select Check Path, our validator verifies that your route starts at the green entry node, steps only between connected orthogonal neighbors, avoids every red blocked node and sealed bridge link, and reaches the Finish beacon. Hints use Breadth-First Search (BFS) to identify the shortest remaining legal route.',
  },
  {
    q: 'How are stars and scores calculated?',
    a: 'Each puzzle awards base points plus an efficiency bonus for matching or beating par moves and a time bonus based on your clear speed. Zero hints and par moves earn 3 stars. Within 2 moves of par and at most 1 hint earns 2 stars. Completing the route always awards at least 1 star.',
  },
  {
    q: 'Can I play using only a keyboard?',
    a: 'Yes. On the gameplay board, use Arrow keys or WASD to move focus across grid nodes and press Enter or Space to select them. Press U to undo, R to reset, H for a hint, and P or Escape to pause or resume.',
  },
  {
    q: 'Where are leaderboard scores stored?',
    a: 'Your scores, completed levels, and timeframe standings (Global, Weekly, and Monthly) are computed directly from your verified puzzle completions saved in this browser.',
  },
  {
    q: 'How do I unlock higher-tier levels?',
    a: 'Levels 1 and 2 plus the Daily Challenge are unlocked right away. Completing any campaign level unlocks the next consecutive level automatically and saves your best score, fastest time, and star rating locally.',
  },
];
