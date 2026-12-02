import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ACHIEVEMENTS } from '../data/achievements';

export type NavTab =
  | 'dashboard'
  | 'encoder'
  | 'context'
  | 'decoder'
  | 'simulator'
  | 'attention'
  | 'arena'
  | 'numerical'
  | 'theory'
  | 'achievements';

export interface ActivityEntry {
  id: string;
  label: string;
  xp: number;
  timestamp: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  xp: number;
  accuracy: number;
  streak: number;
  isUser?: boolean;
}

export interface GameProgress {
  xp: number;
  completedLevels: string[]; // 'encoder' | 'context' | 'decoder' | 'simulator' | 'attention'
  completedChallenges: string[];
  totalAttempts: number;
  correctAttempts: number;
  numericalAttempts: number;
  numericalCorrect: number;
  currentStreak: number;
  bestStreak: number;
  bestArenaRunScore: number;
  timeSpentSeconds: number;
  unlockedAchievements: string[];
  completedTheoryTopics: string[];
  decoderModesUsed: string[]; // 'teacher' | 'autoregressive'
  recentActivity: ActivityEntry[];
}

const STORAGE_KEY = 'seq2quest_progress_v1';

const DEFAULT_PROGRESS: GameProgress = {
  xp: 0,
  completedLevels: [],
  completedChallenges: [],
  totalAttempts: 0,
  correctAttempts: 0,
  numericalAttempts: 0,
  numericalCorrect: 0,
  currentStreak: 0,
  bestStreak: 0,
  bestArenaRunScore: 0,
  timeSpentSeconds: 0,
  unlockedAchievements: [],
  completedTheoryTopics: [],
  decoderModesUsed: [],
  recentActivity: [],
};

const BENCHMARK_LEADERS: LeaderboardEntry[] = [
  { id: 'bot-1', name: 'Dr. Elman (RNN Pioneer)', xp: 1450, accuracy: 94, streak: 9 },
  { id: 'bot-2', name: 'Bahdanau_Lab', xp: 1120, accuracy: 91, streak: 7 },
  { id: 'bot-3', name: 'Sutskever_Node', xp: 780, accuracy: 86, streak: 5 },
  { id: 'bot-4', name: 'TanhExplorer', xp: 420, accuracy: 79, streak: 4 },
  { id: 'bot-5', name: 'GradientCadet', xp: 180, accuracy: 72, streak: 2 },
];

interface ToastNotification {
  id: string;
  title: string;
  subtitle: string;
  kind: 'xp' | 'achievement';
}

interface GameContextValue {
  progress: GameProgress;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  toasts: ToastNotification[];
  dismissToast: (id: string) => void;
  awardXp: (amount: number, label: string) => void;
  completeLabLevel: (levelId: string, label: string, xpReward?: number) => void;
  recordDecoderMode: (mode: 'teacher' | 'autoregressive') => void;
  recordAttempt: (options: {
    correct: boolean;
    xpEarned: number;
    challengeId?: string;
    isNumerical?: boolean;
    runScore?: number;
    label: string;
  }) => void;
  completeTheoryTopic: (topicId: string, topicTitle: string) => void;
  resetProgress: () => void;
  leaderboard: LeaderboardEntry[];
  accuracyPct: number;
  numericalAccuracyPct: number;
}

const GameContext = createContext<GameContextValue | null>(null);

function loadInitialProgress(): GameProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<GameProgress>;
    return { ...DEFAULT_PROGRESS, ...parsed };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [progress, setProgress] = useState<GameProgress>(loadInitialProgress);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  const pushToast = useCallback((toast: Omit<ToastNotification, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  // Track time spent (1s tick when visible)
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setProgress((prev) => ({
          ...prev,
          timeSpentSeconds: prev.timeSpentSeconds + 1,
        }));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Evaluate achievement unlocks whenever progress changes
  useEffect(() => {
    const unlocked = new Set(progress.unlockedAchievements);
    const newlyUnlocked: string[] = [];

    const check = (id: string, condition: boolean) => {
      if (condition && !unlocked.has(id)) {
        newlyUnlocked.push(id);
      }
    };

    check('first-forward-pass', progress.completedLevels.includes('encoder'));
    check('context-carrier', progress.completedLevels.includes('context'));
    check(
      'autoregressive-architect',
      progress.decoderModesUsed.includes('teacher') &&
        progress.decoderModesUsed.includes('autoregressive')
    );
    check('full-seq2seq-pilot', progress.completedLevels.includes('simulator'));
    check('attention-seeker', progress.completedLevels.includes('attention'));
    check('arena-rookie', progress.completedChallenges.length >= 1);
    check('streak-3', progress.bestStreak >= 3);
    check('streak-5', progress.bestStreak >= 5);
    check('math-wizard', progress.numericalCorrect >= 5);
    check('theory-scholar', progress.completedTheoryTopics.length >= 5);
    check('high-scorer', progress.xp >= 500);
    check(
      'master-of-sequences',
      ['encoder', 'context', 'decoder', 'simulator', 'attention'].every((l) =>
        progress.completedLevels.includes(l)
      ) && progress.xp >= 1000
    );

    if (newlyUnlocked.length > 0) {
      let bonusXp = 0;
      const newEntries: ActivityEntry[] = [];
      for (const id of newlyUnlocked) {
        const def = ACHIEVEMENTS.find((a) => a.id === id);
        if (def) {
          bonusXp += def.xpBonus;
          newEntries.push({
            id: `ach-${id}-${Date.now()}`,
            label: `Achievement Unlocked: ${def.title}`,
            xp: def.xpBonus,
            timestamp: Date.now(),
          });
          pushToast({
            kind: 'achievement',
            title: `Badge Unlocked: ${def.title}`,
            subtitle: `+${def.xpBonus} Bonus XP — ${def.description}`,
          });
        }
      }

      setProgress((prev) => ({
        ...prev,
        xp: prev.xp + bonusXp,
        unlockedAchievements: Array.from(new Set([...prev.unlockedAchievements, ...newlyUnlocked])),
        recentActivity: [...newEntries, ...prev.recentActivity].slice(0, 15),
      }));
    }
  }, [
    progress.completedLevels,
    progress.decoderModesUsed,
    progress.completedChallenges.length,
    progress.bestStreak,
    progress.numericalCorrect,
    progress.completedTheoryTopics.length,
    progress.xp,
    progress.unlockedAchievements,
    pushToast,
  ]);

  const awardXp = useCallback(
    (amount: number, label: string) => {
      if (amount <= 0) return;
      setProgress((prev) => ({
        ...prev,
        xp: prev.xp + amount,
        recentActivity: [
          { id: `xp-${Date.now()}`, label, xp: amount, timestamp: Date.now() },
          ...prev.recentActivity,
        ].slice(0, 15),
      }));
      pushToast({ kind: 'xp', title: `+${amount} XP`, subtitle: label });
    },
    [pushToast]
  );

  const completeLabLevel = useCallback(
    (levelId: string, label: string, xpReward = 60) => {
      setProgress((prev) => {
        const already = prev.completedLevels.includes(levelId);
        const earned = already ? 0 : xpReward;
        if (!already) {
          pushToast({ kind: 'xp', title: `+${earned} XP`, subtitle: `Completed ${label}` });
        }
        return {
          ...prev,
          xp: prev.xp + earned,
          completedLevels: already ? prev.completedLevels : [...prev.completedLevels, levelId],
          recentActivity: already
            ? prev.recentActivity
            : [
                { id: `lvl-${levelId}-${Date.now()}`, label: `Completed ${label}`, xp: earned, timestamp: Date.now() },
                ...prev.recentActivity,
              ].slice(0, 15),
        };
      });
    },
    [pushToast]
  );

  const recordDecoderMode = useCallback((mode: 'teacher' | 'autoregressive') => {
    setProgress((prev) => {
      if (prev.decoderModesUsed.includes(mode)) return prev;
      return {
        ...prev,
        decoderModesUsed: [...prev.decoderModesUsed, mode],
      };
    });
  }, []);

  const recordAttempt = useCallback(
    ({
      correct,
      xpEarned,
      challengeId,
      isNumerical,
      runScore,
      label,
    }: {
      correct: boolean;
      xpEarned: number;
      challengeId?: string;
      isNumerical?: boolean;
      runScore?: number;
      label: string;
    }) => {
      setProgress((prev) => {
        const newStreak = correct ? prev.currentStreak + 1 : 0;
        const bestStreak = Math.max(prev.bestStreak, newStreak);
        const completedChallenges =
          correct && challengeId && !prev.completedChallenges.includes(challengeId)
            ? [...prev.completedChallenges, challengeId]
            : prev.completedChallenges;

        const actualXp = correct ? xpEarned : 0;
        if (actualXp > 0) {
          pushToast({ kind: 'xp', title: `+${actualXp} XP`, subtitle: label });
        }

        return {
          ...prev,
          xp: prev.xp + actualXp,
          totalAttempts: prev.totalAttempts + 1,
          correctAttempts: prev.correctAttempts + (correct ? 1 : 0),
          numericalAttempts: prev.numericalAttempts + (isNumerical ? 1 : 0),
          numericalCorrect: prev.numericalCorrect + (isNumerical && correct ? 1 : 0),
          currentStreak: newStreak,
          bestStreak,
          bestArenaRunScore: Math.max(prev.bestArenaRunScore, runScore ?? 0),
          completedChallenges,
          recentActivity:
            actualXp > 0
              ? [{ id: `att-${Date.now()}`, label, xp: actualXp, timestamp: Date.now() }, ...prev.recentActivity].slice(
                  0,
                  15
                )
              : prev.recentActivity,
        };
      });
    },
    [pushToast]
  );

  const completeTheoryTopic = useCallback(
    (topicId: string, topicTitle: string) => {
      setProgress((prev) => {
        if (prev.completedTheoryTopics.includes(topicId)) return prev;
        const reward = 35;
        pushToast({ kind: 'xp', title: `+${reward} XP`, subtitle: `Lesson mastered: ${topicTitle}` });
        return {
          ...prev,
          xp: prev.xp + reward,
          completedTheoryTopics: [...prev.completedTheoryTopics, topicId],
          recentActivity: [
            {
              id: `th-${topicId}-${Date.now()}`,
              label: `Theory: ${topicTitle}`,
              xp: reward,
              timestamp: Date.now(),
            },
            ...prev.recentActivity,
          ].slice(0, 15),
        };
      });
    },
    [pushToast]
  );

  const resetProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const accuracyPct =
    progress.totalAttempts > 0
      ? Math.round((progress.correctAttempts / progress.totalAttempts) * 100)
      : 0;

  const numericalAccuracyPct =
    progress.numericalAttempts > 0
      ? Math.round((progress.numericalCorrect / progress.numericalAttempts) * 100)
      : 0;

  const leaderboard: LeaderboardEntry[] = [
    ...BENCHMARK_LEADERS,
    {
      id: 'user-self',
      name: 'You (Operator)',
      xp: progress.xp,
      accuracy: accuracyPct,
      streak: progress.bestStreak,
      isUser: true,
    },
  ].sort((a, b) => b.xp - a.xp);

  return (
    <GameContext.Provider
      value={{
        progress,
        activeTab,
        setActiveTab,
        toasts,
        dismissToast,
        awardXp,
        completeLabLevel,
        recordDecoderMode,
        recordAttempt,
        completeTheoryTopic,
        resetProgress,
        leaderboard,
        accuracyPct,
        numericalAccuracyPct,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
