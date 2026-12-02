import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  formatNum,
  formatVec,
  resizeMatrix,
  resizeVector,
  RNNParams,
  runEncoder,
  Vector,
} from '../engine/rnnMath';
import { DEFAULT_ENCODER_PARAMS_2D, getTokenEmbedding, tokenizeSequence } from '../engine/vocab';
import { LabCard, MatrixEditor, VectorDisplay, VectorEditor } from '../components/NeuralCard';
import { useGame } from '../context/GameContext';

export const EncoderLabPage: React.FC = () => {
  const { completeLabLevel, setActiveTab, progress } = useGame();

  const [inputText, setInputText] = useState('I love AI');
  const [hiddenDim, setHiddenDim] = useState<1 | 2 | 3>(2);
  const [currentStep, setCurrentStep] = useState(0); // 0 = before t=1; 1..T = active step
  const [isPlaying, setIsPlaying] = useState(false);
  const [showParams, setShowParams] = useState(true);

  const tokens = useMemo(() => tokenizeSequence(inputText, undefined).slice(0, 7), [inputText]);

  const [customEmbeddings, setCustomEmbeddings] = useState<Record<string, Vector>>({});
  const [h0, setH0] = useState<Vector>([0, 0]);
  const [params, setParams] = useState<RNNParams>(DEFAULT_ENCODER_PARAMS_2D);

  // Sync dimensions cleanly when hiddenDim changes
  const handleDimChange = (nextDim: 1 | 2 | 3) => {
    setHiddenDim(nextDim);
    setH0((prev) => resizeVector(prev, nextDim, 0));
    setParams((prev) => ({
      ...prev,
      W_xh: resizeMatrix(prev.W_xh, nextDim, nextDim === 1 ? 1 : 3, 0.4),
      W_hh: resizeMatrix(prev.W_hh, nextDim, nextDim, 0.25),
      b_h: resizeVector(prev.b_h, nextDim, 0.05),
      W_hy: resizeMatrix(prev.W_hy, 3, nextDim, 0.5),
    }));
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const tokenVectors = useMemo(() => {
    const inDim = hiddenDim === 1 ? 1 : 3;
    return tokens.map((tok, idx) => {
      const key = `${idx}:${tok}`;
      if (customEmbeddings[key]) return resizeVector(customEmbeddings[key], inDim, 0);
      return getTokenEmbedding(tok, inDim);
    });
  }, [tokens, hiddenDim, customEmbeddings]);

  const traces = useMemo(
    () => runEncoder(tokens, tokenVectors, h0, params),
    [tokens, tokenVectors, h0, params]
  );

  // Auto-play stepping
  useEffect(() => {
    if (!isPlaying) return;
    if (currentStep >= traces.length) {
      setIsPlaying(false);
      return;
    }
    const id = window.setTimeout(() => {
      setCurrentStep((s) => Math.min(traces.length, s + 1));
    }, 1300);
    return () => window.clearTimeout(id);
  }, [isPlaying, currentStep, traces.length]);

  // Mark Level 1 completed once user reaches the final token
  useEffect(() => {
    if (traces.length > 0 && currentStep === traces.length) {
      completeLabLevel('encoder', 'Level 1: Encoder Lab', 60);
    }
  }, [currentStep, traces.length, completeLabLevel]);

  const activeTrace = currentStep > 0 ? traces[currentStep - 1] : null;

  const chartData = useMemo(() => {
    const init: Record<string, number | string> = { step: 't=0 (h₀)' };
    h0.forEach((v, d) => {
      init[`h[${d}]`] = Number(v.toFixed(3));
    });
    const rows = [init];
    traces.slice(0, currentStep).forEach((tr) => {
      const row: Record<string, number | string> = { step: `t=${tr.step} (${tr.token})` };
      tr.hCurr.forEach((v, d) => {
        row[`h[${d}]`] = Number(v.toFixed(3));
      });
      rows.push(row);
    });
    return rows;
  }, [traces, currentStep, h0]);

  const handleResetAll = () => {
    setIsPlaying(false);
    setCurrentStep(0);
    setCustomEmbeddings({});
    setHiddenDim(2);
    setH0([0, 0]);
    setParams(DEFAULT_ENCODER_PARAMS_2D);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Level 1 · Encoder RNN Laboratory
          </span>
          <h1 className="mt-1.5 text-2xl font-bold text-white md:text-3xl">
            Encoder Lab — Step-by-Step Hidden State Dynamics
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Watch each token enter the RNN cell, merge with the previous hidden state, and carry sequential memory forward.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {progress.completedLevels.includes('encoder') && (
            <button
              onClick={() => setActiveTab('context')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2 text-xs font-semibold text-white shadow-lg"
            >
              Proceed to Level 2: Context Lab <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Input Sequence + Transport Controls */}
      <LabCard
        title="Sequence & Simulation Controls"
        subtitle="Enter a sentence or use presets, then step through each RNN time step."
        accent="cyan"
        rightSlot={
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1">
            {([1, 2, 3] as const).map((d) => (
              <button
                key={d}
                onClick={() => handleDimChange(d)}
                className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition ${
                  hiddenDim === d
                    ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {d}D {d === 1 ? '(Scalar)' : 'Hidden'}
              </button>
            ))}
          </div>
        }
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => {
                setInputText(e.target.value);
                setCurrentStep(0);
                setIsPlaying(false);
              }}
              placeholder="Type a short sequence e.g. I love AI"
              className="min-w-[230px] flex-1 rounded-xl border border-slate-700 bg-[#060a14] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            {['I love AI', 'The cat is sleeping', 'I am studying RNN'].map((preset) => (
              <button
                key={preset}
                onClick={() => {
                  setInputText(preset);
                  setCurrentStep(0);
                  setIsPlaying(false);
                }}
                className="rounded-xl border border-slate-700/80 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200"
              >
                "{preset}"
              </button>
            ))}
          </div>

          {/* Transport Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setCurrentStep((s) => Math.max(0, s - 1))}
              disabled={currentStep === 0}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 disabled:opacity-40 hover:border-cyan-400/40"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>

            {isPlaying ? (
              <button
                onClick={() => setIsPlaying(false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 px-4 py-2 text-xs font-semibold text-amber-200"
              >
                <Pause className="h-4 w-4" /> Pause
              </button>
            ) : (
              <button
                onClick={() => {
                  if (currentStep >= traces.length) setCurrentStep(0);
                  setIsPlaying(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-500/20"
              >
                <Play className="h-4 w-4" /> Play
              </button>
            )}

            <button
              onClick={() => {
                setIsPlaying(false);
                setCurrentStep((s) => Math.min(traces.length, s + 1));
              }}
              disabled={currentStep >= traces.length}
              className="inline-flex items-center gap-1 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 disabled:opacity-40 hover:bg-cyan-500/25"
            >
              Next Step <ChevronRight className="h-4 w-4" />
            </button>

            <button
              onClick={() => {
                setIsPlaying(false);
                setCurrentStep(0);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>

        {/* Token Strip */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {tokens.map((tok, i) => {
            const stepNum = i + 1;
            const isProcessed = stepNum < currentStep;
            const isCurrent = stepNum === currentStep;
            return (
              <button
                key={`${tok}-${i}`}
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentStep(stepNum);
                }}
                className={`relative flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition ${
                  isCurrent
                    ? 'border-cyan-400 bg-cyan-500/20 glow-cyan scale-[1.03]'
                    : isProcessed
                    ? 'border-emerald-500/40 bg-emerald-950/25'
                    : 'border-slate-800 bg-slate-900/70 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] uppercase text-slate-400">
                    Token x_{stepNum}
                  </span>
                  {isCurrent && (
                    <span className="h-2 w-2 animate-ping rounded-full bg-cyan-400" />
                  )}
                </div>
                <div className="mt-0.5 text-base font-bold text-white">"{tok}"</div>
                <div className="mt-1 font-mono text-[11px] text-cyan-300/90">
                  {formatVec(tokenVectors[i], 2)}
                </div>
              </button>
            );
          })}
        </div>
      </LabCard>

      {/* Main Simulation Stage: Animated RNN Cell + Numerical Breakdown */}
      <div className="grid gap-6 xl:grid-cols-5">
        {/* Animated RNN Cell Visualization */}
        <LabCard
          title="Live RNN Cell Architecture"
          subtitle={
            activeTrace
              ? `Processing Step t=${activeTrace.step}: Token "${activeTrace.token}"`
              : 'Press "Next Step" or "Play" to inject Token 1 into the RNN cell'
          }
          accent="blue"
          className="xl:col-span-3"
        >
          <div className="relative flex flex-col items-center justify-center rounded-2xl border border-slate-800/80 bg-[#060b16] p-6">
            {/* Formula banner */}
            <div className="mb-6 flex flex-wrap justify-center gap-3">
              <div className="rounded-lg border border-cyan-500/25 bg-cyan-950/30 px-3 py-1.5 font-mono text-xs text-cyan-200">
                h_t = tanh(W_xh·x_t + W_hh·h_(t-1) + b_h)
              </div>
              <div className="rounded-lg border border-purple-500/25 bg-purple-950/30 px-3 py-1.5 font-mono text-xs text-purple-200">
                y_t = W_hy·h_t + b_y
              </div>
            </div>

            {/* Flow Diagram */}
            <div className="grid w-full items-center gap-4 md:grid-cols-3">
              {/* Left: Previous Hidden State + Input Token */}
              <div className="space-y-3">
                <motion.div
                  key={`hprev-${currentStep}`}
                  initial={{ opacity: 0.4, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="rounded-xl border border-blue-500/35 bg-blue-950/30 p-3"
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-300">
                    Previous State h_{Math.max(0, currentStep - 1)}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-white">
                    {formatVec(activeTrace ? activeTrace.hPrev : h0, 3)}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    × W_hh →{' '}
                    <span className="font-mono text-blue-200">
                      {activeTrace ? formatVec(activeTrace.whhDotHPrev, 3) : '—'}
                    </span>
                  </div>
                </motion.div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={`xt-${currentStep}`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    className="rounded-xl border border-cyan-500/35 bg-cyan-950/30 p-3"
                  >
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                      {activeTrace ? `Token x_${activeTrace.step}: "${activeTrace.token}"` : 'Waiting for x₁'}
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-white">
                      {activeTrace ? formatVec(activeTrace.x, 3) : '—'}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      × W_xh →{' '}
                      <span className="font-mono text-cyan-200">
                        {activeTrace ? formatVec(activeTrace.wxhDotX, 3) : '—'}
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Center: RNN Cell Core */}
              <div className="flex flex-col items-center">
                <motion.div
                  key={`cell-${currentStep}`}
                  animate={
                    activeTrace
                      ? { scale: [0.95, 1.04, 1], boxShadow: ['0 0 0px #06b6d4', '0 0 28px rgba(6,182,212,0.55)', '0 0 18px rgba(6,182,212,0.3)'] }
                      : {}
                  }
                  transition={{ duration: 0.45 }}
                  className="w-full rounded-2xl border-2 border-cyan-400/50 bg-gradient-to-b from-[#0f1d38] to-[#0a1326] p-4 text-center glow-cyan"
                >
                  <div className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">
                    RNN Cell Core
                  </div>
                  <div className="mt-2 rounded-lg bg-black/40 px-2.5 py-2 font-mono text-xs text-slate-300">
                    <div className="text-[10px] text-slate-400">Pre-activation (z_t)</div>
                    <div className="mt-0.5 font-semibold text-amber-300">
                      {activeTrace ? formatVec(activeTrace.preActivation, 3) : '[0.000, ...]'}
                    </div>
                  </div>
                  <div className="my-2 font-mono text-xs font-bold text-purple-300">
                    ↓ tanh(z_t)
                  </div>
                  <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/35 px-2.5 py-2 font-mono text-xs">
                    <div className="text-[10px] text-emerald-300">New State h_{currentStep}</div>
                    <div className="mt-0.5 text-sm font-bold text-white">
                      {activeTrace ? formatVec(activeTrace.hCurr, 3) : formatVec(h0, 3)}
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Right: Carried Forward State + Output y_t */}
              <div className="space-y-3">
                <motion.div
                  key={`hout-${currentStep}`}
                  initial={{ opacity: 0.4, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-3 glow-emerald"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                    <span>Carried Forward →</span>
                    <span>t + 1</span>
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-white">
                    {activeTrace ? formatVec(activeTrace.hCurr, 3) : formatVec(h0, 3)}
                  </div>
                  <p className="mt-1 text-[11px] text-emerald-200/75">
                    {currentStep < traces.length
                      ? `Becomes h_${currentStep} input for "${tokens[currentStep]}"`
                      : traces.length > 0
                      ? 'Final state h_T ready as Context Vector!'
                      : 'Initial state h_0'}
                  </p>
                </motion.div>

                <div className="rounded-xl border border-purple-500/35 bg-purple-950/25 p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-purple-300">
                    Output Projection y_{currentStep}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-white">
                    {activeTrace ? formatVec(activeTrace.yRaw, 3) : '—'}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">y_t = W_hy·h_t + b_y</div>
                </div>
              </div>
            </div>
          </div>

          {/* Hidden State Trajectory Recharts */}
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Hidden-State Trajectory Across Time Steps
              </span>
              <span className="font-mono text-xs text-cyan-300">
                Step {currentStep} / {traces.length}
              </span>
            </div>
            <div className="h-48 w-full rounded-xl border border-slate-800 bg-[#060a14] p-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="step" stroke="#94a3b8" fontSize={11} />
                  <YAxis domain={[-1, 1]} stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090f1d',
                      borderColor: '#334155',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  {Array.from({ length: hiddenDim }).map((_, d) => (
                    <Line
                      key={d}
                      type="monotone"
                      dataKey={`h[${d}]`}
                      stroke={['#22d3ee', '#a855f7', '#34d399'][d]}
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </LabCard>

        {/* Numerical Calculation Inspector */}
        <LabCard
          title="Exact Numerical Calculation"
          subtitle="Live element-by-element math for the current step"
          accent="purple"
          className="xl:col-span-2"
        >
          {!activeTrace ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 py-14 text-center">
              <Sparkles className="mb-2 h-7 w-7 text-cyan-400" />
              <p className="text-sm font-medium text-slate-200">Ready at Step t = 0</p>
              <p className="mt-1 max-w-xs text-xs text-slate-400">
                Click <strong className="text-cyan-300">Next Step</strong> to inspect the exact matrix-vector multiplications and tanh activations for "{tokens[0]}".
              </p>
            </div>
          ) : (
            <div className="space-y-3 font-mono text-xs">
              <div className="rounded-xl border border-slate-800 bg-[#060a14] p-3">
                <div className="mb-1 text-[11px] font-semibold text-cyan-300">
                  1. Input Contribution (W_xh · x_{activeTrace.step})
                </div>
                {params.W_xh.map((row, r) => (
                  <div key={r} className="text-slate-300">
                    dim {r}:{' '}
                    {row.map((w, c) => `(${w}×${formatNum(activeTrace.x[c], 2)})`).join(' + ')} ={' '}
                    <span className="font-bold text-cyan-200">
                      {formatNum(activeTrace.wxhDotX[r], 4)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#060a14] p-3">
                <div className="mb-1 text-[11px] font-semibold text-blue-300">
                  2. Recurrent Memory (W_hh · h_{activeTrace.step - 1})
                </div>
                {params.W_hh.map((row, r) => (
                  <div key={r} className="text-slate-300">
                    dim {r}:{' '}
                    {row.map((w, c) => `(${w}×${formatNum(activeTrace.hPrev[c], 3)})`).join(' + ')} ={' '}
                    <span className="font-bold text-blue-200">
                      {formatNum(activeTrace.whhDotHPrev[r], 4)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#060a14] p-3">
                <div className="mb-1 text-[11px] font-semibold text-amber-300">
                  3. Sum + Bias b_h &amp; tanh Activation
                </div>
                {activeTrace.preActivation.map((z, r) => (
                  <div key={r} className="text-slate-300">
                    dim {r}: {formatNum(activeTrace.wxhDotX[r], 3)} +{' '}
                    {formatNum(activeTrace.whhDotHPrev[r], 3)} + ({params.b_h[r]}) ={' '}
                    <span className="text-amber-300">{formatNum(z, 4)}</span> → tanh ={' '}
                    <span className="font-bold text-emerald-300">
                      {formatNum(activeTrace.hCurr[r], 4)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#060a14] p-3">
                <div className="mb-1 text-[11px] font-semibold text-purple-300">
                  4. Output Projection (y_{activeTrace.step} = W_hy · h_{activeTrace.step} + b_y)
                </div>
                <VectorDisplay label="y_t logits" vector={activeTrace.yRaw} color="purple" decimals={4} />
              </div>
            </div>
          )}
        </LabCard>
      </div>

      {/* Editable Parameters Drawer */}
      <LabCard
        title="Interactive Weights, Biases & Input Values"
        subtitle="Modify any parameter below and watch every hidden state and chart recompute instantly."
        accent="emerald"
        rightSlot={
          <div className="flex gap-2">
            <button
              onClick={() => setShowParams((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200"
            >
              <Sliders className="h-3.5 w-3.5" />
              {showParams ? 'Hide Controls' : 'Show Controls'}
            </button>
            <button
              onClick={handleResetAll}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
            >
              Restore Defaults
            </button>
          </div>
        }
      >
        {showParams && (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              <VectorEditor label="Initial Hidden State h₀" vector={h0} onChange={setH0} />
              <VectorEditor
                label="Hidden Bias b_h"
                vector={params.b_h}
                onChange={(b_h) => setParams((p) => ({ ...p, b_h }))}
              />
              <VectorEditor
                label="Output Bias b_y"
                vector={params.b_y}
                onChange={(b_y) => setParams((p) => ({ ...p, b_y }))}
              />
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <MatrixEditor
                label="Input Weights W_xh"
                matrix={params.W_xh}
                onChange={(W_xh) => setParams((p) => ({ ...p, W_xh }))}
              />
              <MatrixEditor
                label="Recurrent Weights W_hh"
                matrix={params.W_hh}
                onChange={(W_hh) => setParams((p) => ({ ...p, W_hh }))}
              />
              <MatrixEditor
                label="Output Weights W_hy"
                matrix={params.W_hy}
                onChange={(W_hy) => setParams((p) => ({ ...p, W_hy }))}
              />
            </div>

            {/* Editable per-token input values */}
            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Edit Token Input Vectors (x_t)
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {tokens.map((tok, idx) => (
                  <VectorEditor
                    key={`${tok}-${idx}`}
                    label={`x_${idx + 1} ("${tok}")`}
                    vector={tokenVectors[idx]}
                    onChange={(nextVec) =>
                      setCustomEmbeddings((prev) => ({
                        ...prev,
                        [`${idx}:${tok}`]: nextVec,
                      }))
                    }
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </LabCard>
    </div>
  );
};
