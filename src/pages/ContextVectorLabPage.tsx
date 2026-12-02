import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Layers,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  cosineSimilarity,
  formatNum,
  formatVec,
  l2Norm,
  RNNParams,
  runEncoder,
} from '../engine/rnnMath';
import { getTokenEmbedding, tokenizeSequence } from '../engine/vocab';
import { LabCard, VectorDisplay } from '../components/NeuralCard';
import { useGame } from '../context/GameContext';

const CONTEXT_PARAMS: RNNParams = {
  W_xh: [
    [0.55, 0.15, -0.1],
    [0.1, 0.6, 0.2],
    [-0.15, 0.15, 0.65],
  ],
  W_hh: [
    [0.45, 0.08, -0.05],
    [-0.05, 0.48, 0.06],
    [0.04, -0.06, 0.46],
  ],
  b_h: [0.02, -0.02, 0.01],
  W_hy: [
    [1, 0, 0],
    [0, 1, 0],
  ],
  b_y: [0, 0],
  activation: 'tanh',
};

export const ContextVectorLabPage: React.FC = () => {
  const { completeLabLevel, setActiveTab, progress } = useGame();

  const [inputText, setInputText] = useState('I love AI');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [transferred, setTransferred] = useState(false);

  const tokens = useMemo(() => tokenizeSequence(inputText).slice(0, 9), [inputText]);
  const embeddings = useMemo(() => tokens.map((t) => getTokenEmbedding(t, 3)), [tokens]);
  const traces = useMemo(
    () => runEncoder(tokens, embeddings, [0, 0, 0], CONTEXT_PARAMS),
    [tokens, embeddings]
  );

  const finalTrace = traces[traces.length - 1];
  const contextVector = finalTrace?.hCurr ?? [0, 0, 0];

  const activeIdx = selectedIdx !== null && selectedIdx < traces.length ? selectedIdx : traces.length - 1;
  const inspectedTrace = traces[activeIdx];

  // Similarity of each token's original embedding with the final context vector c = h_T
  // Demonstrates how earlier tokens fade vs recent tokens in fixed-size recurrence!
  const retentionData = useMemo(() => {
    return traces.map((tr, i) => ({
      name: `t=${tr.step} (${tr.token})`,
      norm: Number(l2Norm(tr.hCurr).toFixed(3)),
      alignmentWithContext: Number(
        Math.max(0, cosineSimilarity(embeddings[i], contextVector)).toFixed(3)
      ),
    }));
  }, [traces, embeddings, contextVector]);

  const handleTransferToDecoder = () => {
    setTransferred(true);
    completeLabLevel('context', 'Level 2: Context Vector Lab', 60);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-blue-300">
            Level 2 · Context Vector Bridge
          </span>
          <h1 className="mt-1.5 text-2xl font-bold text-white md:text-3xl">
            Context Vector Lab — Compressing the Sequence
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Inspect every encoder hidden state h₁…h_T and see how the final hidden state becomes the fixed Context Vector transferred into the Decoder.
          </p>
        </div>

        {progress.completedLevels.includes('context') && (
          <button
            onClick={() => setActiveTab('decoder')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-4 py-2 text-xs font-semibold text-white shadow-lg"
          >
            Proceed to Level 3: Decoder Lab <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Sequence Selector */}
      <LabCard
        title="Input Sequence & Bottleneck Test"
        subtitle="Try a short phrase vs a longer sentence to observe how early token information decays inside a single fixed vector."
        accent="blue"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              setSelectedIdx(null);
              setTransferred(false);
            }}
            className="min-w-[250px] flex-1 rounded-xl border border-slate-700 bg-[#060a14] px-4 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none"
          />
          {[
            'I love AI',
            'The cat is sleeping',
            'Students learn deep learning',
            'Early words fade in very long sequences',
          ].map((preset) => (
            <button
              key={preset}
              onClick={() => {
                setInputText(preset);
                setSelectedIdx(null);
                setTransferred(false);
              }}
              className="rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs text-slate-300 hover:border-blue-400/50 hover:text-white"
            >
              "{preset}"
            </button>
          ))}
        </div>
      </LabCard>

      {/* Architecture Pipeline Banner */}
      <LabCard
        title="Seq2Seq Information Flow"
        subtitle="Input Sequence → Encoder → Context Vector (c = h_T) → Decoder"
        accent="purple"
        rightSlot={
          <button
            onClick={handleTransferToDecoder}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-purple-500/25 transition hover:brightness-110"
          >
            <Send className="h-3.5 w-3.5" />
            {transferred ? 'Context Transferred to Decoder!' : 'Transfer h_T → Decoder (s₀)'}
          </button>
        }
      >
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-[700px] items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#060a15] p-5">
            {/* Step 1: Input Sequence */}
            <div className="rounded-xl border border-slate-700 bg-slate-900/80 p-3 text-center">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Input Sequence
              </div>
              <div className="mt-2 flex flex-wrap justify-center gap-1">
                {tokens.map((t, i) => (
                  <span
                    key={i}
                    className="rounded-md border border-cyan-500/25 bg-cyan-950/40 px-2 py-0.5 text-xs font-medium text-cyan-200"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <ArrowRight className="h-5 w-5 shrink-0 text-cyan-400" />

            {/* Step 2: Encoder Hidden States */}
            <div className="flex flex-1 flex-wrap items-center justify-center gap-2">
              {traces.map((tr, idx) => {
                const isFinal = idx === traces.length - 1;
                const isSelected = idx === activeIdx;
                return (
                  <React.Fragment key={tr.step}>
                    <button
                      onClick={() => setSelectedIdx(idx)}
                      className={`rounded-xl border px-3 py-2 text-left transition ${
                        isFinal
                          ? 'border-purple-400 bg-purple-500/20 glow-purple'
                          : isSelected
                          ? 'border-cyan-400 bg-cyan-500/15'
                          : 'border-slate-700 bg-slate-900/80 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] font-bold text-slate-300">
                          h_{tr.step}
                        </span>
                        {isFinal && (
                          <span className="rounded bg-purple-500/30 px-1 text-[9px] font-bold text-purple-200">
                            FINAL
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-semibold text-white">"{tr.token}"</div>
                      <div className="mt-0.5 font-mono text-[10px] text-cyan-300">
                        {formatVec(tr.hCurr, 2)}
                      </div>
                    </button>
                    {idx < traces.length - 1 && (
                      <span className="text-slate-600">→</span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Animated Transfer Pulse */}
            <div className="relative flex items-center px-2">
              <div className="h-1 w-14 rounded-full bg-slate-800 overflow-hidden">
                <motion.div
                  animate={{ x: transferred ? [0, 56] : [0, 56] }}
                  transition={{
                    repeat: Infinity,
                    duration: transferred ? 0.9 : 2.2,
                    ease: 'linear',
                  }}
                  className="h-full w-6 rounded-full bg-gradient-to-r from-cyan-400 to-purple-500"
                />
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-purple-400" />
            </div>

            {/* Step 3: Context Vector */}
            <motion.div
              animate={
                transferred
                  ? { scale: [1, 1.07, 1], borderColor: ['#a855f7', '#22d3ee', '#a855f7'] }
                  : {}
              }
              transition={{ duration: 0.8 }}
              className="rounded-2xl border-2 border-purple-400/60 bg-gradient-to-b from-purple-950/60 to-indigo-950/40 p-3.5 text-center glow-purple"
            >
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-widest text-purple-200">
                <Sparkles className="h-3 w-3" /> Context Vector c
              </div>
              <div className="mt-1 font-mono text-xs font-bold text-white">
                c = h_{traces.length}
              </div>
              <div className="mt-1 font-mono text-[11px] text-cyan-200">
                {formatVec(contextVector, 3)}
              </div>
            </motion.div>

            <ArrowRight className="h-5 w-5 shrink-0 text-emerald-400" />

            {/* Step 4: Decoder Initial State */}
            <motion.div
              animate={transferred ? { scale: [0.95, 1.04, 1] } : {}}
              className={`rounded-xl border p-3.5 text-center transition ${
                transferred
                  ? 'border-emerald-400 bg-emerald-950/35 glow-emerald'
                  : 'border-slate-700 bg-slate-900/70'
              }`}
            >
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <Cpu className="h-3 w-3" /> Decoder s₀
              </div>
              <div className="mt-1 font-mono text-xs text-white">
                {transferred ? formatVec(contextVector, 3) : 'Awaiting transfer…'}
              </div>
              {transferred && (
                <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" /> Initialized!
                </div>
              )}
            </motion.div>
          </div>
        </div>

        {/* Conceptual explanation box */}
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-blue-500/25 bg-blue-950/20 p-4 text-sm text-slate-300">
            <div className="mb-1 flex items-center gap-2 font-semibold text-blue-300">
              <Layers className="h-4 w-4" /> Why h_{traces.length} acts as Context Vector
            </div>
            In a basic fixed-context Seq2Seq architecture, the encoder updates its hidden vector after every token. Only the final state <code className="text-cyan-300">h_T</code> has observed the entire input sequence, so <code className="text-purple-300">c = h_T</code> becomes the sole summary passed to initialize the decoder (<code className="text-emerald-300">s₀ = c</code>).
          </div>
          <div className="rounded-xl border border-amber-500/25 bg-amber-950/20 p-4 text-sm text-slate-300">
            <div className="mb-1 flex items-center gap-2 font-semibold text-amber-300">
              <AlertTriangle className="h-4 w-4" /> The Fixed-Vector Bottleneck
            </div>
            Because <code className="text-purple-300">c</code> always has fixed dimension (here 3D), repeated multiplication by <code className="text-cyan-300">W_hh</code> causes earlier tokens (like "{tokens[0]}") to fade as the sequence grows longer—motivating Attention in Level 5.
          </div>
        </div>
      </LabCard>

      {/* State Inspector + Retention Chart */}
      <div className="grid gap-6 lg:grid-cols-2">
        <LabCard
          title={`Hidden State Inspector: h_${inspectedTrace?.step ?? 1} ("${inspectedTrace?.token ?? ''}")`}
          subtitle="Click any hidden state node above to inspect its numerical vector and norm."
          accent="cyan"
        >
          {inspectedTrace && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <VectorDisplay label={`Input Token x_${inspectedTrace.step}`} vector={inspectedTrace.x} color="cyan" />
                <VectorDisplay label={`Previous State h_${inspectedTrace.step - 1}`} vector={inspectedTrace.hPrev} color="blue" />
              </div>
              <VectorDisplay
                label={`Hidden State h_${inspectedTrace.step}`}
                vector={inspectedTrace.hCurr}
                color={inspectedTrace.step === traces.length ? 'purple' : 'emerald'}
              />
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-[#060a14] p-3 text-xs">
                <div>
                  <span className="text-slate-400">L2 Magnitude ||h||₂</span>
                  <div className="mt-0.5 font-mono text-base font-bold text-cyan-300">
                    {formatNum(l2Norm(inspectedTrace.hCurr), 4)}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">Cosine Similarity to Final c</span>
                  <div className="mt-0.5 font-mono text-base font-bold text-purple-300">
                    {formatNum(cosineSimilarity(inspectedTrace.hCurr, contextVector), 4)}
                  </div>
                </div>
              </div>
            </div>
          )}
        </LabCard>

        <LabCard
          title="Token Signal Retention in Context Vector c"
          subtitle="Cosine alignment of each word's embedding with the final context vector c"
          accent="emerald"
        >
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={retentionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090f1d',
                    borderColor: '#334155',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="norm" name="State Norm ||h_t||" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                <Bar
                  dataKey="alignmentWithContext"
                  name="Alignment w/ Final Context c"
                  fill="#a855f7"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </LabCard>
      </div>
    </div>
  );
};
