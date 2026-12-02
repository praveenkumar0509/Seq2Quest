import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  Globe,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { THEORY_LESSONS, TheoryLesson } from '../data/theoryLessons';
import { LabCard } from '../components/NeuralCard';
import { useGame } from '../context/GameContext';

const TheoryAnimatedDiagram: React.FC<{ type: TheoryLesson['diagramType'] }> = ({ type }) => {
  const [decayFactor, setDecayFactor] = useState(0.55);

  if (type === 'vanishing-grad') {
    const steps = [1, 2, 3, 4, 5, 6];
    return (
      <div className="rounded-xl border border-slate-800 bg-[#060b16] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-amber-300">
            Interactive Gradient Decay Across 6 Time Steps
          </span>
          <label className="flex items-center gap-2 font-mono text-xs text-slate-300">
            Step Factor: <span className="text-cyan-300">{decayFactor.toFixed(2)}</span>
            <input
              type="range"
              min={0.2}
              max={1.15}
              step={0.05}
              value={decayFactor}
              onChange={(e) => setDecayFactor(parseFloat(e.target.value))}
              className="w-28 accent-cyan-400"
            />
          </label>
        </div>
        <div className="grid grid-cols-6 gap-2">
          {steps.map((t) => {
            const mag = Math.min(2.5, Math.pow(decayFactor, 6 - t));
            return (
              <div key={t} className="flex flex-col items-center">
                <div className="flex h-24 w-full items-end justify-center rounded-lg bg-slate-900/80 p-1.5">
                  <motion.div
                    animate={{ height: `${Math.max(6, Math.min(100, mag * 80))}%` }}
                    className={`w-full rounded ${
                      decayFactor > 1 ? 'bg-rose-500' : 'bg-gradient-to-t from-purple-600 to-cyan-400'
                    }`}
                  />
                </div>
                <span className="mt-1 font-mono text-[10px] text-slate-400">t={t}</span>
                <span className="font-mono text-[10px] font-bold text-slate-200">
                  {mag.toFixed(2)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (type === 'attention' || type === 'compare') {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#060b16] p-4">
        <div className="mb-3 text-xs font-semibold text-amber-300">
          Dynamic Attention Query Pulse (Encoder States → Weighted Sum c_t)
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {['The (0.08)', 'cat (0.72)', 'is (0.12)', 'sleeping (0.08)'].map((lbl, i) => (
            <motion.div
              key={lbl}
              animate={{
                borderColor: i === 1 ? ['#f59e0b', '#22d3ee', '#f59e0b'] : '#1e293b',
                scale: i === 1 ? [1, 1.05, 1] : 1,
              }}
              transition={{ repeat: Infinity, duration: 2.2 }}
              className={`rounded-xl border px-3 py-2 font-mono text-xs ${
                i === 1 ? 'bg-amber-500/20 text-amber-200' : 'bg-slate-900/70 text-slate-400'
              }`}
            >
              {lbl}
            </motion.div>
          ))}
          <ArrowRight className="h-4 w-4 text-purple-400" />
          <div className="rounded-xl border border-purple-400/50 bg-purple-950/35 px-3 py-2 font-mono text-xs text-purple-200">
            c_2 → predicts "gato"
          </div>
        </div>
      </div>
    );
  }

  if (type === 'teacher-forcing' || type === 'autoregressive') {
    const isTF = type === 'teacher-forcing';
    return (
      <div className="rounded-xl border border-slate-800 bg-[#060b16] p-4">
        <div className="mb-2 text-xs font-semibold text-cyan-300">
          {isTF
            ? 'Teacher Forcing: Ground-Truth Targets Feed Next Step'
            : 'Autoregressive Decoding: Previous Prediction Feeds Next Step'}
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          {['<SOS>', isTF ? 'Yo (Target)' : 'Yo (Pred)', isTF ? 'amo (Target)' : 'amo (Pred)'].map(
            (tok, idx) => (
              <React.Fragment key={tok}>
                <motion.div
                  animate={{ opacity: [0.65, 1, 0.65] }}
                  transition={{ repeat: Infinity, duration: 2, delay: idx * 0.4 }}
                  className={`rounded-lg border px-3 py-1.5 ${
                    isTF
                      ? 'border-purple-400/40 bg-purple-950/35 text-purple-200'
                      : 'border-cyan-400/40 bg-cyan-950/35 text-cyan-200'
                  }`}
                >
                  {tok} → Dec {idx + 1}
                </motion.div>
                {idx < 2 && <ArrowRight className="h-3.5 w-3.5 text-slate-500" />}
              </React.Fragment>
            )
          )}
        </div>
      </div>
    );
  }

  // Default animated pipeline diagram for RNN / Encoder / Decoder / Context / Apps
  return (
    <div className="rounded-xl border border-slate-800 bg-[#060b16] p-4">
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-cyan-300">
        <Cpu className="h-3.5 w-3.5" /> Animated Sequential Architecture Flow
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {['x₁ ("I")', 'x₂ ("love")', 'x₃ ("AI")'].map((tok, i) => (
          <React.Fragment key={tok}>
            <motion.div
              animate={{
                boxShadow: [
                  '0 0 0px rgba(6,182,212,0)',
                  '0 0 18px rgba(6,182,212,0.55)',
                  '0 0 0px rgba(6,182,212,0)',
                ],
              }}
              transition={{ repeat: Infinity, duration: 2.4, delay: i * 0.65 }}
              className="rounded-xl border border-cyan-500/40 bg-cyan-950/30 px-3.5 py-2 text-center font-mono text-xs text-cyan-100"
            >
              <div>{tok}</div>
              <div className="mt-1 text-[10px] text-purple-300">h_{i + 1}</div>
            </motion.div>
            {i < 2 && <ArrowRight className="h-4 w-4 text-cyan-400" />}
          </React.Fragment>
        ))}
        <ArrowRight className="h-4 w-4 text-purple-400" />
        <div className="rounded-xl border border-purple-400/50 bg-purple-950/30 px-3.5 py-2 font-mono text-xs font-bold text-purple-200">
          c = h₃ → Decoder
        </div>
      </div>
    </div>
  );
};

export const TheoryPage: React.FC = () => {
  const { progress, completeTheoryTopic } = useGame();
  const [selectedId, setSelectedId] = useState(THEORY_LESSONS[0].id);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);

  const lesson =
    THEORY_LESSONS.find((l) => l.id === selectedId) ?? THEORY_LESSONS[0];

  const handleSelectLesson = (id: string) => {
    setSelectedId(id);
    setPickedOption(null);
    setChecked(false);
  };

  const handleCheckMini = () => {
    if (pickedOption === null) return;
    setChecked(true);
    if (pickedOption === lesson.miniChallenge.correctIndex) {
      completeTheoryTopic(lesson.id, lesson.title);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-purple-300">
            Interactive Curriculum · 11 Core Topics
          </span>
          <h1 className="mt-1.5 text-2xl font-bold text-white md:text-3xl">
            Neural Network Theory
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Concise intuition, live animated architectures, key equations, real-world examples, and mini-challenges.
          </p>
        </div>

        <div className="rounded-xl border border-purple-500/30 bg-purple-950/20 px-4 py-2 font-mono text-xs font-semibold text-purple-200">
          Mastered: {progress.completedTheoryTopics.length} / {THEORY_LESSONS.length}
        </div>
      </div>

      {/* Layout: Topic List + Lesson Content */}
      <div className="grid gap-6 lg:grid-cols-4">
        {/* Sidebar Topic Picker */}
        <div className="space-y-1.5 rounded-2xl border border-slate-800 bg-[#0b1222]/90 p-3">
          {THEORY_LESSONS.map((item) => {
            const active = item.id === lesson.id;
            const mastered = progress.completedTheoryTopics.includes(item.id);
            return (
              <button
                key={item.id}
                onClick={() => handleSelectLesson(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                  active
                    ? 'bg-gradient-to-r from-cyan-500/20 to-purple-500/20 text-white border border-cyan-400/40'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                <span className="line-clamp-1">{item.title}</span>
                {mastered && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />}
              </button>
            );
          })}
        </div>

        {/* Lesson Detail */}
        <div className="space-y-5 lg:col-span-3">
          <LabCard
            title={lesson.title}
            subtitle={lesson.subtitle}
            badge="Interactive Visual Lesson"
            accent="cyan"
          >
            <div className="space-y-5">
              {/* Simple Explanation */}
              <div className="space-y-2.5 text-sm leading-relaxed text-slate-200">
                {lesson.explanation.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              {/* Animated Architecture */}
              <TheoryAnimatedDiagram type={lesson.diagramType} />

              {/* Real-world Example + Key Equations */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-4">
                  <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                    <Globe className="h-4 w-4" /> Real-World Example
                  </div>
                  <p className="text-sm text-slate-300">{lesson.realWorldExample}</p>
                </div>

                <div className="rounded-xl border border-purple-500/25 bg-purple-950/15 p-4">
                  <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-300">
                    <BookOpen className="h-4 w-4" /> Key Equations
                  </div>
                  <div className="space-y-2">
                    {lesson.equations.map((eq) => (
                      <div key={eq.label} className="rounded-lg bg-black/40 px-3 py-2">
                        <div className="text-[10px] text-slate-400">{eq.label}</div>
                        <div className="font-mono text-xs font-semibold text-cyan-200">
                          {eq.math}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Mini Challenge */}
              <div className="rounded-2xl border border-amber-500/30 bg-amber-950/15 p-4">
                <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                  <Sparkles className="h-4 w-4" /> Mini Concept Check (+35 XP)
                </div>
                <p className="text-sm font-medium text-white">{lesson.miniChallenge.question}</p>

                <div className="mt-3 space-y-2">
                  {lesson.miniChallenge.options.map((opt, idx) => {
                    const isPicked = pickedOption === idx;
                    const isRight = checked && idx === lesson.miniChallenge.correctIndex;
                    const isWrong =
                      checked && isPicked && idx !== lesson.miniChallenge.correctIndex;
                    return (
                      <button
                        key={idx}
                        disabled={checked && pickedOption === lesson.miniChallenge.correctIndex}
                        onClick={() => {
                          setPickedOption(idx);
                          setChecked(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                          isRight
                            ? 'border-emerald-400 bg-emerald-950/35 text-emerald-100'
                            : isWrong
                            ? 'border-rose-400 bg-rose-950/35 text-rose-100'
                            : isPicked
                            ? 'border-amber-400 bg-amber-500/20 text-white'
                            : 'border-slate-800 bg-[#070c18] text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <span>{opt}</span>
                        {isRight && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                        {isWrong && <XCircle className="h-4 w-4 text-rose-400" />}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    onClick={handleCheckMini}
                    disabled={pickedOption === null}
                    className="rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
                  >
                    Check Answer
                  </button>
                  {checked && (
                    <span
                      className={`text-xs font-medium ${
                        pickedOption === lesson.miniChallenge.correctIndex
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {pickedOption === lesson.miniChallenge.correctIndex
                        ? lesson.miniChallenge.feedback
                        : 'Not quite — try another option!'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </LabCard>
        </div>
      </div>
    </div>
  );
};
