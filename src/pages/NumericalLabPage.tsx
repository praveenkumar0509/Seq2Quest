import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calculator,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { generateNumericalProblem } from '../data/numericalProblems';
import { LabCard } from '../components/NeuralCard';
import { useGame } from '../context/GameContext';

const LEVEL_TOPICS = [
  '1. RNN Hidden State',
  '2. Multi-Step RNN',
  '3. Encoder Output y_t',
  '4. Context Vector Norm',
  '5. Decoder State s_t',
  '6. Softmax Probabilities',
  '7. Attention Context',
];

export const NumericalLabPage: React.FC = () => {
  const { recordAttempt, progress, numericalAccuracyPct } = useGame();

  const [level, setLevel] = useState(1);
  const [seed, setSeed] = useState(0);
  const [selectedFormula, setSelectedFormula] = useState<number | null>(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [result, setResult] = useState<{
    formulaCorrect: boolean;
    numericCorrect: boolean;
    userVal: number;
  } | null>(null);

  const problem = useMemo(() => generateNumericalProblem(level, seed), [level, seed]);

  const resetInputs = () => {
    setSelectedFormula(null);
    setUserAnswer('');
    setResult(null);
  };

  const handleSelectLevel = (lvl: number) => {
    setLevel(lvl);
    resetInputs();
  };

  const handleNewVariant = () => {
    setSeed((s) => s + 1);
    resetInputs();
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (result) return;
    const val = parseFloat(userAnswer);
    if (Number.isNaN(val) || selectedFormula === null) return;

    const formulaCorrect = selectedFormula === problem.correctFormulaIndex;
    const numericCorrect = Math.abs(val - problem.correctAnswer) <= problem.tolerance;
    const allCorrect = formulaCorrect && numericCorrect;

    setResult({ formulaCorrect, numericCorrect, userVal: val });
    recordAttempt({
      correct: allCorrect,
      xpEarned: allCorrect ? problem.xpReward : numericCorrect ? Math.round(problem.xpReward * 0.5) : 0,
      isNumerical: true,
      label: `Numerical L${level}: ${problem.topic}`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Interactive Math Solver · Progressive Difficulty
          </span>
          <h1 className="mt-1.5 text-2xl font-bold text-white md:text-3xl">
            Numerical Practice Lab
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Identify the governing neural network equation, compute the value within numerical tolerance, and inspect every arithmetic step.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-[#0b1222] px-4 py-2.5 text-xs">
          <div>
            <span className="text-slate-400">Solved</span>
            <div className="font-mono text-base font-bold text-emerald-300">
              {progress.numericalCorrect}/{progress.numericalAttempts}
            </div>
          </div>
          <div className="h-7 w-px bg-slate-800" />
          <div>
            <span className="text-slate-400">Math Accuracy</span>
            <div className="font-mono text-base font-bold text-cyan-300">
              {progress.numericalAttempts > 0 ? `${numericalAccuracyPct}%` : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Progressive Level Selector */}
      <div className="flex flex-wrap gap-2">
        {LEVEL_TOPICS.map((label, idx) => {
          const lvl = idx + 1;
          return (
            <button
              key={lvl}
              onClick={() => handleSelectLevel(lvl)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                level === lvl
                  ? 'border-cyan-400 bg-cyan-500/20 text-white glow-cyan'
                  : 'border-slate-800 bg-[#0b1222] text-slate-400 hover:border-slate-600 hover:text-white'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Active Problem Card */}
      <LabCard
        title={problem.title}
        subtitle={problem.scenario}
        badge={`Difficulty ${problem.level} / 7 · ${problem.topic}`}
        accent="blue"
        rightSlot={
          <button
            onClick={handleNewVariant}
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-purple-500/15 px-3 py-1.5 text-xs font-semibold text-purple-200 hover:bg-purple-500/25"
          >
            <RefreshCw className="h-3.5 w-3.5" /> New Parameter Variant
          </button>
        }
      >
        <form onSubmit={handleVerify} className="space-y-6">
          {/* 1. Given Values with Descriptive Names */}
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
              Step 1 · Given Parameters
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {problem.givens.map((g) => (
                <div
                  key={g.symbol}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#060a14] px-3.5 py-2.5"
                >
                  <div>
                    <div className="text-xs text-slate-400">{g.label}</div>
                    <div className="font-mono text-xs font-semibold text-purple-300">
                      {g.symbol}
                    </div>
                  </div>
                  <div className="font-mono text-sm font-bold text-white">{g.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Identify Required Calculation Formula */}
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-purple-300">
              Step 2 · Identify the Required Formula
            </div>
            <div className="grid gap-2.5 md:grid-cols-2">
              {problem.formulaOptions.map((formula, idx) => {
                const picked = selectedFormula === idx;
                const isCorrectOpt = result && idx === problem.correctFormulaIndex;
                const isWrongOpt = result && picked && idx !== problem.correctFormulaIndex;
                return (
                  <button
                    type="button"
                    key={idx}
                    disabled={!!result}
                    onClick={() => setSelectedFormula(idx)}
                    className={`rounded-xl border px-3.5 py-3 text-left font-mono text-xs transition ${
                      isCorrectOpt
                        ? 'border-emerald-400 bg-emerald-950/35 text-emerald-100'
                        : isWrongOpt
                        ? 'border-rose-400 bg-rose-950/35 text-rose-100'
                        : picked
                        ? 'border-purple-400 bg-purple-500/20 text-white'
                        : 'border-slate-800 bg-[#060a14] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {formula}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Numerical Input */}
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
              Step 3 · Enter Your Calculated Value
            </div>
            <p className="mb-2.5 text-sm text-slate-200">{problem.questionText}</p>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="number"
                step="any"
                disabled={!!result}
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder={`Hint: ${problem.unitHint}`}
                className="w-64 rounded-xl border border-slate-700 bg-[#060a14] px-4 py-2.5 font-mono text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
              <span className="text-xs text-slate-400">
                Tolerance: ±{problem.tolerance} · Reward: +{problem.xpReward} XP
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {!result ? (
              <button
                type="submit"
                disabled={selectedFormula === null || userAnswer.trim() === ''}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg disabled:opacity-40"
              >
                <Calculator className="h-4 w-4" /> Validate Calculation
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleNewVariant}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white"
                >
                  <Sparkles className="h-4 w-4" /> Practice New Variant
                </button>
                {level < 7 && (
                  <button
                    type="button"
                    onClick={() => handleSelectLevel(level + 1)}
                    className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-200"
                  >
                    Advance to Level {level + 1} →
                  </button>
                )}
              </>
            )}
          </div>
        </form>

        {/* Step-by-Step Solution Reveal */}
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-6 rounded-2xl border p-5 ${
              result.formulaCorrect && result.numericCorrect
                ? 'border-emerald-500/40 bg-emerald-950/20'
                : 'border-amber-500/40 bg-amber-950/20'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-base font-bold">
                {result.formulaCorrect && result.numericCorrect ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    <span className="text-emerald-200">
                      Exact Match! Formula &amp; Numerical Calculation Verified
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-amber-400" />
                    <span className="text-amber-200">
                      {!result.formulaCorrect && !result.numericCorrect
                        ? 'Both Formula & Value Need Review'
                        : !result.formulaCorrect
                        ? 'Value Close, Check Formula Selection'
                        : 'Formula Right, Check Arithmetic'}
                    </span>
                  </>
                )}
              </div>
              <div className="font-mono text-sm">
                Final Result:{' '}
                <span className="rounded bg-black/40 px-2 py-0.5 font-bold text-cyan-300">
                  {problem.correctAnswer}
                </span>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-800 bg-[#050914] p-4">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
                Correct Formula &amp; Step-by-Step Walkthrough
              </div>
              <div className="mb-3 rounded-lg border border-purple-500/25 bg-purple-950/25 px-3 py-2 font-mono text-xs text-purple-200">
                {problem.formulaOptions[problem.correctFormulaIndex]}
              </div>
              <div className="space-y-1.5 font-mono text-xs text-slate-200">
                {problem.steps.map((s, i) => (
                  <div key={i}>{s}</div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </LabCard>
    </div>
  );
};
