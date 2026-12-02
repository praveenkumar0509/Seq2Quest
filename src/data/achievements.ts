export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  xpBonus: number;
  category: 'labs' | 'challenges' | 'math' | 'theory' | 'mastery';
  icon: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-forward-pass',
    title: 'First Forward Pass',
    description: 'Complete a full sequence pass in the Encoder Lab.',
    xpBonus: 50,
    category: 'labs',
    icon: 'Zap',
  },
  {
    id: 'context-carrier',
    title: 'Context Carrier',
    description: 'Transfer a final hidden state into the Decoder in the Context Vector Lab.',
    xpBonus: 60,
    category: 'labs',
    icon: 'ArrowRightLeft',
  },
  {
    id: 'autoregressive-architect',
    title: 'Autoregressive Architect',
    description: 'Run both Teacher Forcing and Autoregressive modes in the Decoder Lab.',
    xpBonus: 75,
    category: 'labs',
    icon: 'Cpu',
  },
  {
    id: 'full-seq2seq-pilot',
    title: 'Full Seq2Seq Pilot',
    description: 'Run a complete end-to-end simulation in the Seq2Seq Simulator.',
    xpBonus: 90,
    category: 'labs',
    icon: 'Network',
  },
  {
    id: 'attention-seeker',
    title: 'Attention Seeker',
    description: 'Inspect dynamic attention weights and weighted context in the Attention Lab.',
    xpBonus: 90,
    category: 'labs',
    icon: 'Sparkles',
  },
  {
    id: 'arena-rookie',
    title: 'Arena Initiate',
    description: 'Answer your first challenge in the Challenge Arena.',
    xpBonus: 40,
    category: 'challenges',
    icon: 'Swords',
  },
  {
    id: 'streak-3',
    title: 'Hot Streak x3',
    description: 'Achieve a 3-answer correct streak in Challenge Arena or Numerical Lab.',
    xpBonus: 80,
    category: 'challenges',
    icon: 'Flame',
  },
  {
    id: 'streak-5',
    title: 'Unstoppable Gradient',
    description: 'Reach a 5-answer correct streak without missing.',
    xpBonus: 150,
    category: 'challenges',
    icon: 'Rocket',
  },
  {
    id: 'math-wizard',
    title: 'Matrix Tactician',
    description: 'Solve 5 numerical RNN/Seq2Seq problems accurately.',
    xpBonus: 120,
    category: 'math',
    icon: 'Calculator',
  },
  {
    id: 'theory-scholar',
    title: 'Sequence Theorist',
    description: 'Complete 5 interactive lessons in Neural Network Theory.',
    xpBonus: 100,
    category: 'theory',
    icon: 'BookOpen',
  },
  {
    id: 'high-scorer',
    title: 'Lab Director',
    description: 'Reach 500 Total XP across all SEQ2QUEST activities.',
    xpBonus: 125,
    category: 'mastery',
    icon: 'Award',
  },
  {
    id: 'master-of-sequences',
    title: 'Master of Sequences',
    description: 'Complete all 5 Simulation Labs and unlock 1,000+ Total XP.',
    xpBonus: 250,
    category: 'mastery',
    icon: 'Crown',
  },
];

export const LEVEL_THRESHOLDS = [
  { level: 1, title: 'Sequence Novice', minXp: 0 },
  { level: 2, title: 'Hidden-State Explorer', minXp: 150 },
  { level: 3, title: 'Context Engineer', minXp: 350 },
  { level: 4, title: 'Decoder Tactician', minXp: 650 },
  { level: 5, title: 'Attention Specialist', minXp: 1050 },
  { level: 6, title: 'Seq2Seq Grandmaster', minXp: 1600 },
];

export function getLevelInfo(xp: number) {
  let current = LEVEL_THRESHOLDS[0];
  let next: (typeof LEVEL_THRESHOLDS)[number] | null = LEVEL_THRESHOLDS[1];

  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (xp >= LEVEL_THRESHOLDS[i].minXp) {
      current = LEVEL_THRESHOLDS[i];
      next = LEVEL_THRESHOLDS[i + 1] ?? null;
    }
  }

  const progressPct = next
    ? Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100))
    : 100;

  return {
    level: current.level,
    title: current.title,
    currentMinXp: current.minXp,
    nextMinXp: next?.minXp ?? current.minXp,
    nextTitle: next?.title ?? 'Max Rank Reached',
    progressPct,
  };
}
