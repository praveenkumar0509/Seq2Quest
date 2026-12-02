import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Cpu,
  Crown,
  Flame,
  Lock,
  Network,
  Rocket,
  Sparkles,
  Swords,
  Trash2,
  Zap,
} from 'lucide-react';
import { ACHIEVEMENTS, getLevelInfo } from '../data/achievements';
import { LabCard } from '../components/NeuralCard';
import { useGame } from '../context/GameContext';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Zap,
  ArrowRightLeft,
  Cpu,
  Network,
  Sparkles,
  Swords,
  Flame,
  Rocket,
  Calculator,
  BookOpen,
  Award,
  Crown,
};

export const AchievementsPage: React.FC = () => {
  const { progress, accuracyPct, numericalAccuracyPct, resetProgress } = useGame();
  const [confirmReset, setConfirmReset] = useState(false);

  const lvl = getLevelInfo(progress.xp);
  const mins = Math.floor(progress.timeSpentSeconds / 60);
  const secs = progress.timeSpentSeconds % 60;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-purple-300">
            LocalStorage Persistence · Telemetry
          </span>
          <h1 className="mt-1.5 text-2xl font-bold text-white md:text-3xl">
            Progress &amp; Achievements
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Your entire SEQ2QUEST career is automatically saved in browser LocalStorage.
          </p>
        </div>

        <div>
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-950/20 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" /> Reset Progress
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/30 p-1.5">
              <span className="px-2 text-xs text-rose-200">Clear all XP &amp; badges?</span>
              <button
                onClick={() => {
                  resetProgress();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white"
              >
                Confirm
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="rounded-lg bg-slate-800 px-3 py-1 text-xs text-slate-300"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Career Metrics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total XP & Rank', val: `${progress.xp} XP`, sub: `Lv.${lvl.level} · ${lvl.title}` },
          {
            label: 'Completed Lab Levels',
            val: `${progress.completedLevels.length} / 5`,
            sub: 'Encoder → Attention',
          },
          {
            label: 'Overall Accuracy',
            val: progress.totalAttempts > 0 ? `${accuracyPct}%` : '—',
            sub: `${progress.correctAttempts} / ${progress.totalAttempts} attempts`,
          },
          {
            label: 'Time Spent',
            val: `${mins}m ${secs}s`,
            sub: 'Active session duration',
          },
          {
            label: 'Numerical Math Accuracy',
            val: progress.numericalAttempts > 0 ? `${numericalAccuracyPct}%` : '—',
            sub: `${progress.numericalCorrect} / ${progress.numericalAttempts} math problems`,
          },
          {
            label: 'Current Streak',
            val: `${progress.currentStreak}`,
            sub: `Best Streak: ${progress.bestStreak}`,
          },
          {
            label: 'Best Arena Run Score',
            val: `${progress.bestArenaRunScore} pts`,
            sub: `${progress.completedChallenges.length} challenges cleared`,
          },
          {
            label: 'Badges Unlocked',
            val: `${progress.unlockedAchievements.length} / ${ACHIEVEMENTS.length}`,
            sub: `${progress.completedTheoryTopics.length}/11 theory topics`,
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-800 bg-[#0b1222]/90 p-4"
          >
            <div className="text-xs text-slate-400">{card.label}</div>
            <div className="mt-1.5 font-mono text-2xl font-bold text-white">{card.val}</div>
            <div className="mt-0.5 text-[11px] text-slate-500">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Badge Showcase */}
      <LabCard
        title="Achievement Badges"
        subtitle="Earn bonus XP by completing labs, maintaining streaks, and mastering theory."
        accent="purple"
      >
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = progress.unlockedAchievements.includes(ach.id);
            const Icon = ICON_MAP[ach.icon] ?? Award;
            return (
              <div
                key={ach.id}
                className={`flex items-start gap-3.5 rounded-2xl border p-4 transition ${
                  unlocked
                    ? 'border-purple-400/50 bg-gradient-to-br from-purple-950/35 to-cyan-950/20 glow-purple'
                    : 'border-slate-800/80 bg-[#060a14] opacity-65'
                }`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                    unlocked
                      ? 'border-purple-400/50 bg-purple-500/20 text-purple-200'
                      : 'border-slate-700 bg-slate-900 text-slate-500'
                  }`}
                >
                  {unlocked ? <Icon className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-white">{ach.title}</h4>
                    {unlocked ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <span className="font-mono text-[11px] text-cyan-300">+{ach.xpBonus} XP</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{ach.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </LabCard>
    </div>
  );
};
