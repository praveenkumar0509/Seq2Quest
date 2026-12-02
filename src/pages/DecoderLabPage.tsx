import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Cpu,
  GraduationCap,
  Info,
  RotateCcw,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatNum, runDecoder, runEncoder } from '../engine/rnnMath';
import { getTokenEmbedding, TOY_PRESETS } from '../engine/vocab';
import { LabCard, VectorDisplay } from '../components/NeuralCard';
import { useGame } from '../context/GameContext';

export const DecoderLabPage: React.FC = () => {
  const { completeLabLevel, recordDecoderMode, setActiveTab, progress } = useGame();

  const [presetId, setPresetId] = useState(TOY_PRESETS[0].id);
  const [teacherForcing, setTeacherForcing] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [userOverrides, setUserOverrides] = useState<Record<number, string>>({});

  const preset = useMemo(
    () => TOY_PRESETS.find((p) => p.id === presetId) ?? TOY_PRESETS[0],
    [presetId]
  );

  // Record usage of both modes for achievement tracking
  useEffect(() => {
    recordDecoderMode(teacherForcing ? 'teacher' : 'autoregressive');
  }, [teacherForcing, recordDecoderMode]);

  // Run 4D encoder for this preset to obtain context vector c
  const encoderTraces = useMemo(() => {
    return runEncoder(
      preset.inputTokens,
      preset.inputTokens.map((t) => getTokenEmbedding(t, 4)),
      [0, 0, 0, 0],
      {
        W_xh: [
          [0.45, 0.1, -0.05, 0.05],
          [0.05, 0.45, 0.1, -0.05],
          [-0.05, 0.05, 0.45, 0.1],
          [0.1, -0.05, 0.05, 0.45],
        ],
        W_hh: [
          [0.3, 0, 0, 0],
          [0, 0.3, 0, 0],
          [0, 0, 0.3, 0],
          [0, 0, 0, 0.3],
        ],
        b_h: [0, 0, 0, 0],
        W_hy: [
          [1, 0, 0, 0],
          [0, 1, 0, 0],
        ],
        b_y: [0, 0],
        activation: 'tanh',
      }
    );
  }, [preset]);

  const contextVector = encoderTraces[encoderTraces.length - 1]?.hCurr ?? [0, 0, 0, 0];

  const decoderTraces = useMemo(
    () =>
      runDecoder(
        preset.targetTokens.length,
        contextVector,
        preset.alignedDecoder.params,
        preset.alignedDecoder.vocab,
        (tok) => getTokenEmbedding(tok, 4),
        {
          teacherForcing,
          targetTokens: preset.targetTokens,
          userOverrides,
        }
      ),
    [preset, contextVector, teacherForcing, userOverrides]
  );

  useEffect(() => {
    if (currentStep >= decoderTraces.length) {
      completeLabLevel('decoder', 'Level 3: Decoder Lab', 75);
    }
  }, [currentStep, decoderTraces.length, completeLabLevel]);

  const activeTrace = decoderTraces[Math.min(currentStep - 1, decoderTraces.length - 1)];

  const probChartData = useMemo(() => {
    if (!activeTrace) return [];
    return preset.alignedDecoder.vocab.map((tok, idx) => ({
      token: tok,
      probability: Number((activeTrace.softmax.probs[idx] * 100).toFixed(1)),
      logit: Number(activeTrace.logits[idx].toFixed(2)),
      isPredicted: tok === activeTrace.predictedToken,
      isSelected: tok === activeTrace.selectedToken,
    }));
  }, [activeTrace, preset]);

  const handleSelectOverride = (token: string) => {
    setUserOverrides((prev) => ({
      ...prev,
      [currentStep]: token,
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-purple-300">
            Level 3 · Sequential Decoder Laboratory
          </span>
          <h1 className="mt-1.5 text-2xl font-bold text-white md:text-3xl">
            Decoder Lab — Autoregressive &amp; Teacher Forcing
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Control each decoding step, inspect Softmax probability distributions, and test how selecting a different token alters downstream steps.
          </p>
        </div>

        {progress.completedLevels.includes('decoder') && (
          <button
            onClick={() => setActiveTab('simulator')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-600 px-4 py-2 text-xs font-semibold text-white shadow-lg"
          >
            Proceed to Level 4: Full Simulator <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Toy Vocabulary Educational Transparency Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-cyan-500/25 bg-cyan-950/20 px-4 py-3 text-xs text-cyan-100/90">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
        <div>
          <strong className="text-cyan-300">Educational Toy Vocabulary Projection:</strong> These decoder weights are pre-aligned for the curated demo sequences below so real matrix operations (<code className="text-purple-300">s_t = tanh(W_xh x_t + W_hh s_(t-1) + W_ch c + b_h)</code> and <code className="text-purple-300">softmax(W_hy s_t + b_y)</code>) produce the expected translations step-by-step.
        </div>
      </div>

      {/* Mode + Preset + Step Controls */}
      <LabCard
        title="Decoding Mode & Sequence Preset"
        subtitle={`Input: "${preset.inputText}" → Expected Target: "${preset.targetTokens.filter((t) => t !== '<EOS>').join(' ')}"`}
        accent="purple"
        rightSlot={
          <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 p-1">
            <button
              onClick={() => {
                setTeacherForcing(false);
                setUserOverrides({});
                setCurrentStep(1);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                !teacherForcing
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Zap className="h-3.5 w-3.5" /> Autoregressive
            </button>
            <button
              onClick={() => {
                setTeacherForcing(true);
                setUserOverrides({});
                setCurrentStep(1);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                teacherForcing
                  ? 'bg-purple-500/25 text-purple-200 border border-purple-400/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5" /> Teacher Forcing
            </button>
          </div>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {TOY_PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setPresetId(p.id);
                  setUserOverrides({});
                  setCurrentStep(1);
                }}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  p.id === preset.id
                    ? 'border-purple-400 bg-purple-500/20 text-white'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
              disabled={currentStep <= 1}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> Prev Step
            </button>
            <button
              onClick={() => setCurrentStep((s) => Math.min(decoderTraces.length, s + 1))}
              disabled={currentStep >= decoderTraces.length}
              className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-purple-500 to-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              Next Step <ChevronRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                setUserOverrides({});
                setCurrentStep(1);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>

        {/* Timeline of generated steps */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          {decoderTraces.map((tr) => {
            const isActive = tr.step === currentStep;
            const isPast = tr.step < currentStep;
            const matchesExpected = tr.selectedToken === tr.expectedToken;
            return (
              <button
                key={tr.step}
                onClick={() => setCurrentStep(tr.step)}
                className={`rounded-xl border px-3.5 py-2 text-left transition ${
                  isActive
                    ? 'border-purple-400 bg-purple-500/20 glow-purple'
                    : isPast
                    ? matchesExpected
                      ? 'border-emerald-500/40 bg-emerald-950/25'
                      : 'border-amber-500/45 bg-amber-950/25'
                    : 'border-slate-800 bg-slate-900/60 opacity-65'
                }`}
              >
                <div className="font-mono text-[10px] text-slate-400">
                  Step {tr.step} · In: {tr.inputToken}
                </div>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="text-sm font-bold text-white">{tr.selectedToken}</span>
                  {userOverrides[tr.step] && (
                    <span className="rounded bg-amber-500/25 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                      OVERRIDE
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-400">
                  Argmax: <span className="text-cyan-300">{tr.predictedToken}</span>
                </div>
              </button>
            );
          })}
        </div>
      </LabCard>

      {/* Active Step Deep Dive */}
      {activeTrace && (
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Left: State & Token Inputs/Outputs */}
          <LabCard
            title={`Step ${activeTrace.step} Decoder Cell`}
            subtitle={
              teacherForcing
                ? 'Teacher Forcing active: ground-truth token feeds the next step even if you override or predict wrong.'
                : 'Autoregressive mode: your selected/predicted token feeds directly into the next step!'
            }
            accent="blue"
            className="lg:col-span-2"
          >
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/25 p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                    Previous Output Token
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-white">
                    {activeTrace.inputToken}
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/25 p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                    Model Predicted Token
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-white">
                    {activeTrace.predictedToken}
                  </div>
                </div>
              </div>

              <VectorDisplay label={`Previous Decoder State s_${activeTrace.step - 1}`} vector={activeTrace.sPrev} color="blue" />
              <VectorDisplay label="Encoder Context Vector c" vector={activeTrace.contextVector} color="purple" />
              <VectorDisplay label={`Updated Decoder State s_${activeTrace.step}`} vector={activeTrace.sCurr} color="emerald" />

              {/* Interactive Token Override */}
              <div className="rounded-xl border border-amber-500/30 bg-amber-950/15 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Control Next Output Token (Step {activeTrace.step})
                  </span>
                  <Cpu className="h-4 w-4 text-amber-300" />
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  Click any vocabulary token below to force it as Step {activeTrace.step}’s output and observe how Step {activeTrace.step + 1} reacts!
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {preset.alignedDecoder.vocab.map((tok) => {
                    const isSelected = activeTrace.selectedToken === tok;
                    return (
                      <button
                        key={tok}
                        onClick={() => handleSelectOverride(tok)}
                        className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition ${
                          isSelected
                            ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                            : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400/50'
                        }`}
                      >
                        {tok}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </LabCard>

          {/* Right: Output Probability Distribution (Recharts) */}
          <LabCard
            title={`Output Probability Distribution (Step ${activeTrace.step})`}
            subtitle="Softmax(W_hy · s_t + b_y) across the output vocabulary"
            accent="cyan"
            className="lg:col-span-3"
          >
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={probChartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis type="number" domain={[0, 100]} unit="%" stroke="#94a3b8" fontSize={11} />
                  <YAxis type="category" dataKey="token" stroke="#e2e8f0" fontSize={12} width={95} />
                  <Tooltip
                    formatter={(val: number) => [`${val}%`, 'Probability']}
                    contentStyle={{
                      backgroundColor: '#090f1d',
                      borderColor: '#334155',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="probability" radius={[0, 6, 6, 0]}>
                    {probChartData.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={
                          entry.isSelected
                            ? '#a855f7'
                            : entry.isPredicted
                            ? '#22d3ee'
                            : '#334155'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Raw logits & probability table */}
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800 bg-[#060a14]">
              <table className="w-full text-left font-mono text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Token</th>
                    <th className="px-3 py-2">Logit z</th>
                    <th className="px-3 py-2">exp(z - max)</th>
                    <th className="px-3 py-2">Softmax P</th>
                  </tr>
                </thead>
                <tbody>
                  {preset.alignedDecoder.vocab.map((tok, i) => (
                    <tr
                      key={tok}
                      className={`border-b border-slate-900/80 ${
                        tok === activeTrace.predictedToken ? 'bg-cyan-950/30 text-cyan-200' : 'text-slate-300'
                      }`}
                    >
                      <td className="px-3 py-1.5 font-semibold">{tok}</td>
                      <td className="px-3 py-1.5">{formatNum(activeTrace.logits[i], 3)}</td>
                      <td className="px-3 py-1.5">{formatNum(activeTrace.softmax.exps[i], 3)}</td>
                      <td className="px-3 py-1.5 font-bold">
                        {(activeTrace.softmax.probs[i] * 100).toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Generated Sequence Summary */}
            <motion.div
              key={decoderTraces.map((d) => d.selectedToken).join('-')}
              initial={{ opacity: 0.5 }}
              animate={{ opacity: 1 }}
              className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-purple-500/30 bg-purple-950/20 px-4 py-3"
            >
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-purple-300">
                  Generated Output Sequence ({teacherForcing ? 'Teacher Forcing' : 'Autoregressive'})
                </div>
                <div className="mt-1 font-mono text-sm font-bold text-white">
                  {decoderTraces
                    .slice(0, currentStep)
                    .map((d) => d.selectedToken)
                    .join('  →  ')}
                </div>
              </div>
              <div className="text-right text-xs text-slate-400">
                Expected:{' '}
                <span className="font-mono text-emerald-300">
                  {preset.targetTokens.join(' ')}
                </span>
              </div>
            </motion.div>
          </LabCard>
        </div>
      )}
    </div>
  );
};
