import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Columns, Sparkles } from 'lucide-react';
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
import {
  formatNum,
  formatVec,
  runAttentionDecoder,
  runEncoder,
  Vector,
} from '../engine/rnnMath';
import { getTokenEmbedding, TOY_PRESETS, tokenizeSequence } from '../engine/vocab';
import { LabCard, VectorDisplay, VectorEditor } from '../components/NeuralCard';
import { useGame } from '../context/GameContext';

export const AttentionLabPage: React.FC = () => {
  const { completeLabLevel, setActiveTab } = useGame();

  const [presetId, setPresetId] = useState(TOY_PRESETS[1].id); // "The cat is sleeping"
  const [customInput, setCustomInput] = useState('');
  const [scoreMethod, setScoreMethod] = useState<'dot' | 'additive'>('dot');
  const [activeDecStep, setActiveDecStep] = useState(1);
  const [queryShift, setQueryShift] = useState<Vector>([0, 0, 0, 0]);
  const [compareMode, setCompareMode] = useState(true);

  const preset = useMemo(
    () => TOY_PRESETS.find((p) => p.id === presetId) ?? TOY_PRESETS[1],
    [presetId]
  );

  const inputTokens = useMemo(() => {
    if (customInput.trim()) return tokenizeSequence(customInput).slice(0, 7);
    return preset.inputTokens;
  }, [customInput, preset]);

  const encoderTraces = useMemo(() => {
    return runEncoder(
      inputTokens,
      inputTokens.map((t) => getTokenEmbedding(t, 4)),
      [0, 0, 0, 0],
      {
        W_xh: [
          [0.75, 0.1, -0.05, 0.05],
          [0.05, 0.75, 0.1, -0.05],
          [-0.05, 0.05, 0.75, 0.1],
          [0.1, -0.05, 0.05, 0.75],
        ],
        W_hh: [
          [0.2, 0, 0, 0],
          [0, 0.2, 0, 0],
          [0, 0, 0.2, 0],
          [0, 0, 0, 0.2],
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
  }, [inputTokens]);

  const encoderStates = useMemo(() => encoderTraces.map((t) => t.hCurr), [encoderTraces]);

  const targetStepCount = preset.targetTokens.length;

  const attentionTraces = useMemo(() => {
    const baseS0 = encoderStates[encoderStates.length - 1] ?? [0, 0, 0, 0];
    const customS0 = baseS0.map((v, i) => v + (queryShift[i] ?? 0));
    return runAttentionDecoder(
      encoderStates,
      targetStepCount,
      preset.alignedDecoder.params,
      preset.alignedDecoder.vocab,
      (tok) => getTokenEmbedding(tok, 4),
      {
        scoreMethod,
        teacherForcing: true,
        targetTokens: preset.targetTokens,
        customS0,
      }
    );
  }, [encoderStates, targetStepCount, preset, scoreMethod, queryShift]);

  useEffect(() => {
    if (attentionTraces.length > 0) {
      completeLabLevel('attention', 'Level 5: Attention Mechanism Lab', 90);
    }
  }, [attentionTraces.length, completeLabLevel]);

  const activeTrace =
    attentionTraces[Math.min(activeDecStep - 1, Math.max(0, attentionTraces.length - 1))];

  const weightChartData = useMemo(() => {
    if (!activeTrace) return [];
    return inputTokens.map((tok, i) => ({
      token: `${tok} (h_${i + 1})`,
      score: Number(activeTrace.scores[i].toFixed(3)),
      weightPct: Number((activeTrace.weights[i] * 100).toFixed(1)),
    }));
  }, [activeTrace, inputTokens]);

  const maxWeightIdx = useMemo(() => {
    if (!activeTrace) return 0;
    let best = 0;
    activeTrace.weights.forEach((w, idx) => {
      if (w > activeTrace.weights[best]) best = idx;
    });
    return best;
  }, [activeTrace]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
            Level 5 · Dynamic Attention Mechanism
          </span>
          <h1 className="mt-1.5 text-2xl font-bold text-white md:text-3xl">
            Attention Lab — Overcoming the Fixed Context Bottleneck
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Let the decoder compute alignment scores over all encoder states, convert them with Softmax, and build a step-specific weighted context vector c_t.
          </p>
        </div>

        <button
          onClick={() => setActiveTab('arena')}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 px-4 py-2 text-xs font-semibold text-white shadow-lg"
        >
          Test Skills in Challenge Arena <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Controls */}
      <LabCard
        title="Sequence & Scoring Configuration"
        subtitle="Select a sequence, switch between Dot-Product or Additive scoring, or tweak the decoder query vector."
        accent="amber"
        rightSlot={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCompareMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                compareMode
                  ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300'
              }`}
            >
              <Columns className="h-3.5 w-3.5" />
              {compareMode ? 'Comparison View: ON' : 'Comparison View: OFF'}
            </button>
            <div className="flex rounded-xl border border-slate-700 bg-slate-950 p-1">
              {(['dot', 'additive'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setScoreMethod(m)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    scoreMethod === m
                      ? 'bg-amber-500/25 text-amber-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m === 'dot' ? 'Dot Product' : 'Additive (tanh)'}
                </button>
              ))}
            </div>
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-2.5">
          {TOY_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setPresetId(p.id);
                setCustomInput('');
                setActiveDecStep(1);
              }}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                !customInput && presetId === p.id
                  ? 'border-amber-400 bg-amber-500/20 text-white'
                  : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
              }`}
            >
              {p.inputText}
            </button>
          ))}
          <input
            type="text"
            value={customInput}
            onChange={(e) => {
              setCustomInput(e.target.value);
              setActiveDecStep(1);
            }}
            placeholder="Or type custom sequence..."
            className="min-w-[200px] flex-1 rounded-xl border border-slate-700 bg-[#060a14] px-3.5 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
          />
        </div>

        {/* Decoder Step Tabs */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">Decoder Query Step:</span>
          {attentionTraces.map((tr) => (
            <button
              key={tr.step}
              onClick={() => setActiveDecStep(tr.step)}
              className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                tr.step === activeDecStep
                  ? 'border-purple-400 bg-purple-500/25 text-white glow-purple'
                  : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
              }`}
            >
              Step {tr.step} (in: {tr.queryToken} → {tr.predictedToken})
            </button>
          ))}
        </div>
      </LabCard>

      {/* Visual Attention Spotlight */}
      {activeTrace && (
        <LabCard
          title={`Attention Focus at Decoding Step ${activeTrace.step}`}
          subtitle={`Highest attention: "${inputTokens[maxWeightIdx]}" (${(
            activeTrace.weights[maxWeightIdx] * 100
          ).toFixed(1)}%)`}
          accent="purple"
        >
          <div className="grid gap-6 lg:grid-cols-5">
            {/* Encoder States Highlighted by Weight */}
            <div className="space-y-3 lg:col-span-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Encoder Hidden States (Glow Intensity = Attention Weight α_{activeTrace.step},i)
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {encoderTraces.map((enc, idx) => {
                  const weight = activeTrace.weights[idx] ?? 0;
                  const score = activeTrace.scores[idx] ?? 0;
                  const isTop = idx === maxWeightIdx;
                  return (
                    <motion.div
                      key={enc.step}
                      animate={{
                        scale: isTop ? 1.02 : 1,
                        boxShadow: `0 0 ${Math.round(weight * 36)}px rgba(245, 158, 11, ${
                          0.15 + weight * 0.65
                        })`,
                      }}
                      className={`rounded-xl border p-3.5 transition ${
                        isTop
                          ? 'border-amber-400 bg-amber-950/30'
                          : 'border-slate-700/80 bg-[#070c18]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-white">
                          h_{enc.step}: "{enc.token}"
                        </span>
                        <span className="rounded-lg bg-amber-500/20 px-2 py-0.5 font-mono text-xs font-bold text-amber-300">
                          α = {(weight * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="mt-1.5 font-mono text-[11px] text-cyan-300">
                        {formatVec(enc.hCurr, 2)}
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-purple-500 transition-all"
                          style={{ width: `${Math.round(weight * 100)}%` }}
                        />
                      </div>
                      <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
                        <span>Raw score e: {formatNum(score, 3)}</span>
                        <span>Softmax α: {formatNum(weight, 3)}</span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Weighted Context Calculation */}
              <div className="rounded-xl border border-purple-500/35 bg-purple-950/20 p-4">
                <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-300">
                  <Sparkles className="h-4 w-4" /> Weighted Context Vector c_{activeTrace.step} = ∑ α_i · h_i
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <VectorDisplay
                    label={`Decoder Query State s_${activeTrace.step - 1}`}
                    vector={activeTrace.sPrev}
                    color="blue"
                  />
                  <VectorDisplay
                    label={`Dynamic Context c_${activeTrace.step}`}
                    vector={activeTrace.weightedContext}
                    color="purple"
                  />
                </div>
              </div>
            </div>

            {/* Right: Softmax Attention Weights Chart + Query Tweak */}
            <div className="space-y-4 lg:col-span-2">
              <div className="h-56 w-full rounded-xl border border-slate-800 bg-[#060a14] p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weightChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="token" stroke="#94a3b8" fontSize={10} />
                    <YAxis domain={[0, 100]} unit="%" stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      formatter={(v: number) => [`${v}%`, 'Attention Weight']}
                      contentStyle={{
                        backgroundColor: '#090f1d',
                        borderColor: '#334155',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="weightPct" radius={[6, 6, 0, 0]}>
                      {weightChartData.map((_, i) => (
                        <Cell key={i} fill={i === maxWeightIdx ? '#f59e0b' : '#38bdf8'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <VectorEditor
                label="Perturb Decoder Query Offset Δs₀ (Live Shift Test)"
                vector={queryShift}
                onChange={setQueryShift}
                step={0.2}
              />
            </div>
          </div>

          {/* Attention Alignment Matrix Heatmap */}
          <div className="mt-6">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Attention Alignment Matrix (Decoder Steps × Encoder Tokens)
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#060a14] p-3">
              <table className="w-full text-center font-mono text-xs">
                <thead>
                  <tr className="text-slate-400">
                    <th className="p-2 text-left">Dec Step \ Enc Token</th>
                    {inputTokens.map((tok, i) => (
                      <th key={i} className="p-2 text-cyan-300">
                        {tok}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {attentionTraces.map((tr) => (
                    <tr
                      key={tr.step}
                      onClick={() => setActiveDecStep(tr.step)}
                      className={`cursor-pointer border-t border-slate-900 ${
                        tr.step === activeDecStep ? 'bg-white/5' : ''
                      }`}
                    >
                      <td className="p-2 text-left font-semibold text-purple-300">
                        t={tr.step} ({tr.predictedToken})
                      </td>
                      {tr.weights.map((w, ci) => (
                        <td key={ci} className="p-1.5">
                          <div
                            className="rounded-md py-1.5 font-bold text-white"
                            style={{
                              backgroundColor: `rgba(245, 158, 11, ${Math.max(0.08, w * 0.85)})`,
                            }}
                          >
                            {(w * 100).toFixed(0)}%
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </LabCard>
      )}

      {/* Comparison: Basic Seq2Seq vs Attention-based Seq2Seq */}
      {compareMode && (
        <div className="grid gap-4 md:grid-cols-2">
          <LabCard
            title="Basic Fixed-Context Seq2Seq"
            badge="Static Bottleneck"
            accent="blue"
          >
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                • Passes only <code className="text-cyan-300">c = h_{inputTokens.length}</code> (the final encoder state) to the decoder.
              </li>
              <li>
                • Early tokens like <strong className="text-white">"{inputTokens[0]}"</strong> must survive every recurrent squashing step.
              </li>
              <li>
                • Same static vector <code className="text-cyan-300">c</code> is reused across every output word.
              </li>
            </ul>
          </LabCard>

          <LabCard
            title="Attention-Based Seq2Seq"
            badge="Dynamic Lookup"
            accent="emerald"
          >
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                • Retains all encoder states <code className="text-emerald-300">h₁…h_{inputTokens.length}</code> in memory.
              </li>
              <li>
                • Computes step-specific context <code className="text-amber-300">c_t = ∑ α_(t,i) h_i</code> tailored to the word being generated.
              </li>
              <li>
                • Creates direct gradient shortcuts back to every input token and produces interpretable heatmaps.
              </li>
            </ul>
          </LabCard>
        </div>
      )}
    </div>
  );
};
