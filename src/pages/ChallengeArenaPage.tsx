import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Flame,
  RotateCcw,
  Swords,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { CHALLENGES, ChallengeItem, ChallengeTier } from '../data/challenges';
import { LabCard } from '../components/NeuralCard';
import { useGame } from '../context/GameContext';

export const ChallengeArenaPage: React.FC = () => {
  const { progress, recordAttempt, leaderboard, setActiveTab } = useGame();

  const [tier, setTier] = useState<ChallengeTier>('beginner');
  const [questionIdx, setQuestionIdx] = useState(0);
  const [timedMode, setTimedMode] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(45);
  const [runScore, setRunScore] = useState(0);

  // Per-question user input state
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [numericAnswer, setNumericAnswer] = useState('');
  const [orderList, setOrderList] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState<{
    correct: boolean;
    xpEarned: number;
    timedOut?: boolean;
  } | null>(null);

  const tierChallenges = useMemo(
    () => CHALLENGES.filter((c) => c.tier === tier),
    [tier]
  );

  const current: ChallengeItem = tierChallenges[questionIdx % tierChallenges.length];

  // Reset question inputs when question or tier changes
  useEffect(() => {
    setSelectedOption(null);
    setNumericAnswer('');
    setOrderList(current.orderItems ? [...current.orderItems] : []);
    setSubmitted(null);
    setSecondsLeft(tier === 'beginner' ? 35 : tier === 'intermediate' ? 45 : 60);
  }, [current, tier]);

  // Countdown timer when Timed Mode is active and question not yet submitted
  useEffect(() => {
    if (!timedMode || submitted) return;
    if (secondsLeft <= 0) {
      setSubmitted({ correct: false, xpEarned: 0, timedOut: true });
      recordAttempt({
        correct: false,
        xpEarned: 0,
        label: `Timed out on "${current.title}"`,
      });
      return;
    }
    const id = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [timedMode, submitted, secondsLeft, recordAttempt, current.title]);

  const multiplier = Number((1 + Math.min(progress.currentStreak, 5) * 0.25).toFixed(2));

  const moveOrderItem = (idx: number, dir: -1 | 1) => {
    if (submitted) return;
    const target = idx + dir;
    if (target < 0 || target >= orderList.length) return;
    const next = [...orderList];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    setOrderList(next);
  };

  const handleSubmit = () => {
    if (submitted) return;
    let isCorrect = false;

    if (current.type === 'mcq') {
      if (selectedOption === null) return;
      isCorrect = selectedOption === current.correctIndex;
    } else if (current.type === 'numeric') {
      const val = parseFloat(numericAnswer);
      if (Number.isNaN(val) || current.correctNumeric === undefined) return;
      isCorrect = Math.abs(val - current.correctNumeric) <= (current.tolerance ?? 0.02);
    } else if (current.type === 'order') {
      isCorrect =
        JSON.stringify(orderList) === JSON.stringify(current.correctOrder ?? []);
    }

    const speedBonus = timedMode && isCorrect && secondsLeft > 15 ? 15 : 0;
    const earned = isCorrect ? Math.round((current.baseXp + speedBonus) * multiplier) : 0;
    const nextRunScore = runScore + earned;
    if (isCorrect) setRunScore(nextRunScore);

    setSubmitted({ correct: isCorrect, xpEarned: earned });
    recordAttempt({
      correct: isCorrect,
      xpEarned: earned,
      challengeId: current.id,
      runScore: nextRunScore,
      label: isCorrect ? `Arena: ${current.title}` : `Missed: ${current.title}`,
    });
  };

  const nextQuestion = () => {
    setQuestionIdx((i) => (i + 1) % tierChallenges.length);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
            Game Mode · Competitive Training
          </span>
          <h1 className="mt-1.5 text-2xl font-bold text-white md:text-3xl">
            Challenge Arena
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Test your Sequence-to-Sequence mastery across Beginner, Intermediate, and Advanced missions with streak multipliers and timed bonuses.
          </p>
        </div>

        <button
          onClick={() => setActiveTab('numerical')}
          className="rounded-xl border border-cyan-500/35 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
        >
          Open Numerical Practice Lab →
        </button>
      </div>

      {/* Arena Status Bar */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0b1222]/90 p-4">
          <div className="text-xs text-slate-400">Run Score</div>
          <div className="mt-1 font-mono text-2xl font-bold text-cyan-300">{runScore} pts</div>
          <div className="text-[11px] text-slate-500">Best Run: {progress.bestArenaRunScore} pts</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0b1222]/90 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Streak Multiplier</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-300">{multiplier}×</div>
          <div className="text-[11px] text-slate-500">Current streak: {progress.currentStreak}</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0b1222]/90 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Timed Challenge</span>
            <Clock className="h-4 w-4 text-purple-400" />
          </div>
          <div className="mt-1 flex items-center justify-between">
            <span className="font-mono text-2xl font-bold text-white">
              {timedMode ? `${secondsLeft}s` : 'Untimed'}
            </span>
            <button
              onClick={() => setTimedMode((t) => !t)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                timedMode
                  ? 'border-purple-400/50 bg-purple-500/20 text-purple-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              {timedMode ? 'Timer ON' : 'Timer OFF'}
            </button>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0b1222]/90 p-4">
          <div className="text-xs text-slate-400">Tier Mastery</div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-300">
            {progress.completedChallenges.length} / {CHALLENGES.length}
          </div>
          <div className="text-[11px] text-slate-500">Unique challenges cleared</div>
        </div>
      </div>

      {/* Tier Selector */}
      <div className="flex flex-wrap gap-2">
        {(['beginner', 'intermediate', 'advanced'] as const).map((t) => {
          const clearedCount = CHALLENGES.filter(
            (c) => c.tier === t && progress.completedChallenges.includes(c.id)
          ).length;
          const totalCount = CHALLENGES.filter((c) => c.tier === t).length;
          return (
            <button
              key={t}
              onClick={() => {
                setTier(t);
                setQuestionIdx(0);
              }}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold capitalize transition ${
                tier === t
                  ? 'border-cyan-400 bg-cyan-500/20 text-white glow-cyan'
                  : 'border-slate-800 bg-[#0b1222] text-slate-400 hover:text-white'
              }`}
            >
              <Swords className="h-4 w-4" />
              {t}
              <span className="rounded-full bg-black/40 px-2 py-0.5 font-mono text-xs">
                {clearedCount}/{totalCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Arena + Leaderboard */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Challenge Card */}
        <LabCard
          title={current.title}
          badge={`${tier.toUpperCase()} · Challenge ${(questionIdx % tierChallenges.length) + 1}/${tierChallenges.length}`}
          accent={tier === 'beginner' ? 'cyan' : tier === 'intermediate' ? 'purple' : 'amber'}
          className="lg:col-span-2"
          rightSlot={
            <span className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/15 px-2.5 py-1 font-mono text-xs font-bold text-cyan-300">
              <Zap className="h-3.5 w-3.5" /> +{Math.round(current.baseXp * multiplier)} XP
            </span>
          }
        >
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">
            {current.prompt}
          </p>

          {current.contextCode && (
            <div className="mt-3 rounded-xl border border-slate-800 bg-[#050914] px-4 py-2.5 font-mono text-xs text-cyan-300">
              {current.contextCode}
            </div>
          )}

          {/* Question Type UI */}
          <div className="mt-5">
            {current.type === 'mcq' && current.options && (
              <div className="space-y-2.5">
                {current.options.map((opt, idx) => {
                  const isPicked = selectedOption === idx;
                  const isRight = submitted && idx === current.correctIndex;
                  const isWrong = submitted && isPicked && idx !== current.correctIndex;
                  return (
                    <button
                      key={idx}
                      disabled={!!submitted}
                      onClick={() => setSelectedOption(idx)}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition ${
                        isRight
                          ? 'border-emerald-400 bg-emerald-950/35 text-emerald-100'
                          : isWrong
                          ? 'border-rose-400 bg-rose-950/35 text-rose-100'
                          : isPicked
                          ? 'border-cyan-400 bg-cyan-500/20 text-white'
                          : 'border-slate-800 bg-[#070c18] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span>{opt}</span>
                      {isRight && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />}
                      {isWrong && <XCircle className="h-4 w-4 shrink-0 text-rose-400" />}
                    </button>
                  );
                })}
              </div>
            )}

            {current.type === 'numeric' && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-400">
                  Enter your numerical result (tolerance ±{current.tolerance ?? 0.015}):
                </label>
                <input
                  type="number"
                  step="any"
                  disabled={!!submitted}
                  value={numericAnswer}
                  onChange={(e) => setNumericAnswer(e.target.value)}
                  placeholder="e.g. 0.604"
                  className="w-full max-w-xs rounded-xl border border-slate-700 bg-[#060a14] px-4 py-2.5 font-mono text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            )}

            {current.type === 'order' && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-400">
                  Use the arrows to arrange the steps from first (top) to last (bottom):
                </div>
                {orderList.map((item, idx) => (
                  <div
                    key={item}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#070c18] px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-cyan-500/20 font-mono text-xs font-bold text-cyan-300">
                        {idx + 1}
                      </span>
                      <span className="text-sm text-slate-200">{item}</span>
                    </div>
                    <div className="flex gap-1">
                      <button
                        disabled={!!submitted || idx === 0}
                        onClick={() => moveOrderItem(idx, -1)}
                        className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        disabled={!!submitted || idx === orderList.length - 1}
                        onClick={() => moveOrderItem(idx, 1)}
                        className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action / Explanation */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {!submitted ? (
              <button
                onClick={handleSubmit}
                className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 hover:brightness-110"
              >
                Submit Answer
              </button>
            ) : (
              <button
                onClick={nextQuestion}
                className="rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg"
              >
                Next Challenge →
              </button>
            )}

            <button
              onClick={() => {
                setSelectedOption(null);
                setNumericAnswer('');
                setSubmitted(null);
                setSecondsLeft(45);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Retry
            </button>
          </div>

          {submitted && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-5 rounded-2xl border p-4 ${
                submitted.correct
                  ? 'border-emerald-500/40 bg-emerald-950/25'
                  : 'border-rose-500/40 bg-rose-950/25'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold">
                  {submitted.correct ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                      <span className="text-emerald-200">
                        Correct! +{submitted.xpEarned} XP awarded
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5 text-rose-400" />
                      <span className="text-rose-200">
                        {submitted.timedOut ? 'Time Expired!' : 'Not quite right'}
                      </span>
                    </>
                  )}
                </div>
                {current.type === 'numeric' && (
                  <span className="font-mono text-xs text-slate-300">
                    Exact Answer: <strong>{current.correctNumeric}</strong>
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-200">{current.explanation}</p>
            </motion.div>
          )}
        </LabCard>

        {/* Leaderboard */}
        <LabCard
          title="Lab Leaderboard"
          subtitle="Climb past benchmark AI pioneers"
          accent="purple"
          rightSlot={<Trophy className="h-5 w-5 text-amber-400" />}
        >
          <div className="space-y-2.5">
            {leaderboard.map((entry, idx) => (
              <div
                key={entry.id}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${
                  entry.isUser
                    ? 'border-cyan-400/50 bg-cyan-500/15 glow-cyan'
                    : 'border-slate-800 bg-[#070c18]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                      idx === 0
                        ? 'bg-amber-500/25 text-amber-300'
                        : idx === 1
                        ? 'bg-slate-400/20 text-slate-200'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-white">{entry.name}</div>
                    <div className="text-[11px] text-slate-400">
                      Acc: {entry.accuracy}% · Streak: {entry.streak}
                    </div>
                  </div>
                </div>
                <div className="font-mono text-sm font-bold text-cyan-300">{entry.xp} XP</div>
              </div>
            ))}
          </div>
        </LabCard>
      </div>
    </div>
  );
};
