import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Cpu,
  Flame,
  Layers,
  Network,
  Sparkles,
  Swords,
  Target,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { NavTab, useGame } from '../context/GameContext';
import { ACHIEVEMENTS, getLevelInfo } from '../data/achievements';
import { LabCard } from '../components/NeuralCard';

const SIMULATION_LEVELS: {
  id: string;
  tab: NavTab;
  levelTag: string;
  title: string;
  desc: string;
  xp: number;
  accent: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'encoder',
    tab: 'encoder',
    levelTag: 'Level 1',
    title: 'Encoder Lab',
    desc: 'Step through RNN token encoding, edit weights, and inspect hidden state updates.',
    xp: 60,
    accent: 'from-cyan-500/20 to-blue-600/10 border-cyan-500/30',
    icon: Cpu,
  },
  {
    id: 'context',
    tab: 'context',
    levelTag: 'Level 2',
    title: 'Context Vector Lab',
    desc: 'Observe h_T transfer into the decoder and test fixed-vector information retention.',
    xp: 60,
    accent: 'from-blue-500/20 to-indigo-600/10 border-blue-500/30',
    icon: Layers,
  },
  {
    id: 'decoder',
    tab: 'decoder',
    levelTag: 'Level 3',
    title: 'Decoder Lab',
    desc: 'Compare Teacher Forcing vs Autoregressive decoding and override output tokens live.',
    xp: 75,
    accent: 'from-purple-500/20 to-fuchsia-600/10 border-purple-500/30',
    icon: Zap,
  },
  {
    id: 'simulator',
    tab: 'simulator',
    levelTag: 'Level 4',
    title: 'Complete Seq2Seq Simulator',
    desc: 'Configure dimensions, weights, activations, and vocabulary for full end-to-end runs.',
    xp: 90,
    accent: 'from-emerald-500/20 to-cyan-600/10 border-emerald-500/30',
    icon: Network,
  },
  {
    id: 'attention',
    tab: 'attention',
    levelTag: 'Level 5',
    title: 'Attention Mechanism Lab',
    desc: 'Compute alignment scores, softmax weights, and dynamic weighted context vectors.',
    xp: 90,
    accent: 'from-amber-500/20 to-purple-600/10 border-amber-500/30',
    icon: Sparkles,
  },
];

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

export const DashboardPage: React.FC = () => {
  const { progress, setActiveTab, accuracyPct } = useGame();
  const lvl = getLevelInfo(progress.xp);

  const chartData =
    progress.recentActivity.length > 0
      ? [...progress.recentActivity]
          .slice(0, 8)
          .reverse()
          .map((item, idx) => ({
            step: `#${idx + 1}`,
            xp: item.xp,
            label: item.label,
          }))
      : [
          { step: 'L1', xp: 60, label: 'Encoder Lab' },
          { step: 'L2', xp: 60, label: 'Context Lab' },
          { step: 'L3', xp: 75, label: 'Decoder Lab' },
          { step: 'L4', xp: 90, label: 'Full Seq2Seq' },
          { step: 'L5', xp: 90, label: 'Attention Lab' },
        ];

  const unlockedDefs = ACHIEVEMENTS.filter((a) => progress.unlockedAchievements.includes(a.id));

  return (
    <div className="space-y-6">
      {/* Hero / Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-cyan-500/25 bg-gradient-to-br from-[#0d172c] via-[#0a1020] to-[#130d26] p-6 md:p-8 shadow-2xl"
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-64 w-64 rounded-full bg-purple-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Neural Sequence Laboratory
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">
              Welcome to <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">SEQ2QUEST</span>
            </h1>
            <p className="mt-2 text-base font-medium text-cyan-200/90">
              Learn the Sequence. Control the Network. Master the Output.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Operate real RNN encoders, inspect hidden-state vectors, bridge context into autoregressive decoders, and unlock dynamic attention mechanics through hands-on simulation.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                onClick={() => setActiveTab('encoder')}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition hover:brightness-110"
              >
                Launch Level 1: Encoder Lab
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => setActiveTab('simulator')}
                className="inline-flex items-center gap-2 rounded-xl border border-purple-400/35 bg-purple-500/15 px-4 py-2.5 text-sm font-semibold text-purple-200 transition hover:bg-purple-500/25"
              >
                <Network className="h-4 w-4" />
                Open Full Seq2Seq Simulator
              </button>
              <button
                onClick={() => setActiveTab('arena')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-cyan-400/40"
              >
                <Swords className="h-4 w-4 text-amber-400" />
                Challenge Arena
              </button>
            </div>
          </div>

          {/* Rank & XP Progress Panel */}
          <div className="w-full max-w-sm rounded-2xl border border-slate-700/70 bg-[#060a14]/90 p-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Current Rank
                </div>
                <div className="mt-0.5 text-xl font-bold text-white">
                  Level {lvl.level} · {lvl.title}
                </div>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/40 bg-cyan-500/15 text-cyan-300 glow-cyan">
                <Trophy className="h-6 w-6" />
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-mono font-semibold text-cyan-300">{progress.xp} XP</span>
                <span className="text-slate-400">
                  Next: {lvl.nextTitle} ({lvl.nextMinXp} XP)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${lvl.progressPct}%` }}
                  transition={{ duration: 0.6 }}
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500"
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2">
                <span className="text-slate-400">Labs Done</span>
                <div className="mt-0.5 font-mono text-sm font-bold text-white">
                  {progress.completedLevels.length} / 5
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2">
                <span className="text-slate-400">Time in Lab</span>
                <div className="mt-0.5 font-mono text-sm font-bold text-white">
                  {formatDuration(progress.timeSpentSeconds)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Core Telemetry Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          {
            label: 'Total XP',
            value: `${progress.xp}`,
            sub: `Rank Lv.${lvl.level}`,
            icon: Zap,
            color: 'text-cyan-400',
          },
          {
            label: 'Challenges Solved',
            value: `${progress.completedChallenges.length}`,
            sub: 'Across 3 tiers',
            icon: CheckCircle2,
            color: 'text-emerald-400',
          },
          {
            label: 'Accuracy',
            value: progress.totalAttempts > 0 ? `${accuracyPct}%` : '—',
            sub: `${progress.correctAttempts}/${progress.totalAttempts} correct`,
            icon: Target,
            color: 'text-blue-400',
          },
          {
            label: 'Learning Streak',
            value: `${progress.currentStreak}`,
            sub: `Best: ${progress.bestStreak}`,
            icon: Flame,
            color: 'text-amber-400',
          },
          {
            label: 'Session Timer',
            value: formatDuration(progress.timeSpentSeconds),
            sub: `${progress.completedTheoryTopics.length}/11 lessons`,
            icon: Timer,
            color: 'text-purple-400',
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-800/90 bg-[#0b1222]/85 p-4 shadow-lg"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{stat.label}</span>
                <Icon className={`h-4 w-4 ${stat.color}`} />
              </div>
              <div className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
                {stat.value}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">{stat.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Simulation Levels Grid */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Available Simulation Levels</h2>
            <p className="text-sm text-slate-400">
              Progress sequentially from single-cell RNN encoding to full Attention-powered Seq2Seq.
            </p>
          </div>
          <button
            onClick={() => setActiveTab('numerical')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
          >
            <Calculator className="h-3.5 w-3.5" />
            Numerical Practice Lab
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {SIMULATION_LEVELS.map((item) => {
            const Icon = item.icon;
            const done = progress.completedLevels.includes(item.id);
            return (
              <motion.button
                key={item.id}
                whileHover={{ y: -2 }}
                onClick={() => setActiveTab(item.tab)}
                className={`group flex flex-col justify-between rounded-2xl border bg-gradient-to-br p-5 text-left transition ${item.accent}`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-200">
                      {item.levelTag}
                    </span>
                    {done ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" /> Completed
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] text-cyan-300">+{item.xp} XP</span>
                    )}
                  </div>
                  <div className="mt-4 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-black/35 text-cyan-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-bold text-white group-hover:text-cyan-200">
                      {item.title}
                    </h3>
                  </div>
                  <p className="mt-2.5 text-sm text-slate-300/85">{item.desc}</p>
                </div>

                <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                  Enter Laboratory <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                </div>
              </motion.button>
            );
          })}

          {/* Quick link card for Theory & Numerical */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0b1222]/90 p-5">
            <div>
              <span className="rounded-full border border-purple-500/30 bg-purple-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-purple-300">
                Training Modules
              </span>
              <h3 className="mt-3 text-lg font-bold text-white">Practice & Theory</h3>
              <p className="mt-1.5 text-sm text-slate-400">
                Sharpen equations in the Numerical Practice Lab or explore 11 interactive visual lessons.
              </p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                onClick={() => setActiveTab('numerical')}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 py-2.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
              >
                <Calculator className="h-3.5 w-3.5" />
                Math Lab
              </button>
              <button
                onClick={() => setActiveTab('theory')}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-purple-500/30 bg-purple-500/10 py-2.5 text-xs font-semibold text-purple-200 hover:bg-purple-500/20"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Theory ({progress.completedTheoryTopics.length}/11)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Split: XP Telemetry Chart + Recent Achievements */}
      <div className="grid gap-6 lg:grid-cols-3">
        <LabCard
          title={progress.recentActivity.length > 0 ? 'Recent XP Gains' : 'Lab Reward Curve'}
          subtitle={
            progress.recentActivity.length > 0
              ? 'Live XP earned across your recent simulations and challenges'
              : 'XP rewards available across Levels 1–5'
          }
          accent="blue"
          className="lg:col-span-2"
        >
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="xpGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="step" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090f1d',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="xp"
                  stroke="#22d3ee"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#xpGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </LabCard>

        <LabCard
          title="Recent Achievements"
          subtitle={`${unlockedDefs.length} of ${ACHIEVEMENTS.length} unlocked`}
          accent="purple"
          rightSlot={
            <button
              onClick={() => setActiveTab('achievements')}
              className="text-xs font-semibold text-purple-300 hover:text-purple-200"
            >
              View All →
            </button>
          }
        >
          {unlockedDefs.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 py-8 text-center">
              <Award className="mb-2 h-8 w-8 text-slate-600" />
              <p className="text-sm font-medium text-slate-300">No badges unlocked yet</p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Complete Level 1: Encoder Lab or answer a Challenge Arena question to earn your first badge!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {unlockedDefs.slice(-4).reverse().map((ach) => (
                <div
                  key={ach.id}
                  className="flex items-center justify-between rounded-xl border border-purple-500/25 bg-purple-950/20 px-3.5 py-2.5"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">{ach.title}</div>
                    <div className="text-xs text-slate-400">{ach.description}</div>
                  </div>
                  <span className="ml-2 shrink-0 rounded-lg bg-purple-500/20 px-2 py-1 font-mono text-xs font-semibold text-purple-200">
                    +{ach.xpBonus} XP
                  </span>
                </div>
              ))}
            </div>
          )}
        </LabCard>
      </div>
    </div>
  );
};
