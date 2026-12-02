import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronRight,
  Info,
  Network,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
} from 'lucide-react';
import {
  ActivationType,
  createSeededMatrix,
  DecoderParams,
  formatNum,
  formatVec,
  resizeMatrix,
  resizeVector,
  RNNParams,
  runDecoder,
  runEncoder,
  Vector,
} from '../engine/rnnMath';
import { getTokenEmbedding, TOY_PRESETS, tokenizeSequence } from '../engine/vocab';
import { LabCard, MatrixEditor, VectorDisplay, VectorEditor } from '../components/NeuralCard';
import { useGame } from '../context/GameContext';

export const Seq2SeqSimulatorPage: React.FC = () => {
  const { completeLabLevel, setActiveTab, progress } = useGame();

  const [inputText, setInputText] = useState('I love AI');
  const [encLength, setEncLength] = useState(3);
  const [decLength, setDecLength] = useState(4);
  const [hiddenSize, setHiddenSize] = useState<2 | 3 | 4>(4);
  const [activation, setActivation] = useState<ActivationType>('tanh');
  const [mode, setMode] = useState<'toy-demo' | 'custom-math'>('toy-demo');

  const [vocabText, setVocabText] = useState('Yo, amo, IA, tú, odias, datos, <EOS>');
  const [h0, setH0] = useState<Vector>([0, 0, 0, 0]);
  const [encParams, setEncParams] = useState<RNNParams>({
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
  });

  const [customDecParams, setCustomDecParams] = useState<DecoderParams>(
    TOY_PRESETS[0].alignedDecoder.params
  );

  // Active animation cursor: 0 = idle, 1..encLength = encoder cell, encLength+1 = context transfer, encLength+2..total = decoder cell
  const [cursor, setCursor] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [inspectedCell, setInspectedCell] = useState<{ kind: 'enc' | 'dec'; index: number } | null>(
    null
  );
  const [showConfig, setShowConfig] = useState(true);

  const matchedPreset = useMemo(
    () =>
      TOY_PRESETS.find(
        (p) => p.inputText.toLowerCase() === inputText.trim().toLowerCase()
      ) ?? null,
    [inputText]
  );

  const encTokens = useMemo(
    () => tokenizeSequence(inputText, encLength),
    [inputText, encLength]
  );

  const outputVocab = useMemo(() => {
    if (mode === 'toy-demo' && matchedPreset) {
      return matchedPreset.alignedDecoder.vocab;
    }
    const parsed = vocabText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return parsed.length > 0 ? parsed : ['tokA', 'tokB', '<EOS>'];
  }, [mode, matchedPreset, vocabText]);

  const effectiveEncParams: RNNParams = useMemo(
    () => ({
      ...encParams,
      activation,
    }),
    [encParams, activation]
  );

  const effectiveDecParams: DecoderParams = useMemo(() => {
    if (mode === 'toy-demo' && matchedPreset && hiddenSize === 4) {
      return {
        ...matchedPreset.alignedDecoder.params,
        activation,
      };
    }
    return {
      ...customDecParams,
      W_hy: resizeMatrix(customDecParams.W_hy, outputVocab.length, hiddenSize, 0.45),
      b_y: resizeVector(customDecParams.b_y, outputVocab.length, 0),
      activation,
    };
  }, [mode, matchedPreset, hiddenSize, customDecParams, outputVocab.length, activation]);

  const encEmbeddings = useMemo(
    () => encTokens.map((t) => getTokenEmbedding(t, hiddenSize)),
    [encTokens, hiddenSize]
  );

  const encoderTraces = useMemo(
    () =>
      runEncoder(
        encTokens,
        encEmbeddings,
        resizeVector(h0, hiddenSize, 0),
        effectiveEncParams
      ),
    [encTokens, encEmbeddings, h0, hiddenSize, effectiveEncParams]
  );

  const contextVector =
    encoderTraces[encoderTraces.length - 1]?.hCurr ?? resizeVector(h0, hiddenSize, 0);

  const decoderTraces = useMemo(
    () =>
      runDecoder(
        decLength,
        contextVector,
        effectiveDecParams,
        outputVocab,
        (tok) => getTokenEmbedding(tok, hiddenSize),
        { teacherForcing: false }
      ),
    [decLength, contextVector, effectiveDecParams, outputVocab, hiddenSize]
  );

  const totalSteps = encTokens.length + 1 + decLength; // encoders + context bridge + decoders

  useEffect(() => {
    if (!isPlaying) return;
    if (cursor >= totalSteps) {
      setIsPlaying(false);
      return;
    }
    const id = window.setTimeout(() => {
      setCursor((c) => Math.min(totalSteps, c + 1));
    }, 750);
    return () => window.clearTimeout(id);
  }, [isPlaying, cursor, totalSteps]);

  useEffect(() => {
    if (cursor >= totalSteps && totalSteps > 0) {
      completeLabLevel('simulator', 'Level 4: Complete Seq2Seq Simulator', 90);
    }
  }, [cursor, totalSteps, completeLabLevel]);

  const handleHiddenSizeChange = (nextSize: 2 | 3 | 4) => {
    setHiddenSize(nextSize);
    setH0((prev) => resizeVector(prev, nextSize, 0));
    setEncParams((prev) => ({
      ...prev,
      W_xh: resizeMatrix(prev.W_xh, nextSize, nextSize, 0.35),
      W_hh: resizeMatrix(prev.W_hh, nextSize, nextSize, 0.25),
      b_h: resizeVector(prev.b_h, nextSize, 0),
      W_hy: resizeMatrix(prev.W_hy, 2, nextSize, 0.5),
    }));
    setCustomDecParams((prev) => ({
      ...prev,
      W_xh: resizeMatrix(prev.W_xh, nextSize, nextSize, 0.4),
      W_hh: resizeMatrix(prev.W_hh, nextSize, nextSize, 0.25),
      W_ch: prev.W_ch ? resizeMatrix(prev.W_ch, nextSize, nextSize, 0.2) : undefined,
      b_h: resizeVector(prev.b_h, nextSize, 0),
      W_hy: resizeMatrix(prev.W_hy, outputVocab.length, nextSize, 0.5),
    }));
    if (nextSize !== 4 && mode === 'toy-demo') {
      setMode('custom-math');
    }
    setCursor(0);
  };

  const applyPreset = (text: string) => {
    const found = TOY_PRESETS.find((p) => p.inputText === text);
    setInputText(text);
    if (found) {
      setEncLength(found.inputTokens.length);
      setDecLength(found.targetTokens.length);
      setVocabText(found.alignedDecoder.vocab.join(', '));
      setCustomDecParams(found.alignedDecoder.params);
      setHiddenSize(4);
      setH0([0, 0, 0, 0]);
      setMode('toy-demo');
    }
    setCursor(0);
    setIsPlaying(false);
  };

  const randomizeWeights = () => {
    setMode('custom-math');
    const seed = Math.floor(Math.random() * 500) + 1;
    setEncParams((p) => ({
      ...p,
      W_xh: createSeededMatrix(hiddenSize, hiddenSize, seed),
      W_hh: createSeededMatrix(hiddenSize, hiddenSize, seed + 7),
    }));
    setCustomDecParams((p) => ({
      ...p,
      W_xh: createSeededMatrix(hiddenSize, hiddenSize, seed + 13),
      W_hh: createSeededMatrix(hiddenSize, hiddenSize, seed + 19),
      W_hy: createSeededMatrix(outputVocab.length, hiddenSize, seed + 29),
    }));
    setCursor(0);
  };

  const contextStageIdx = encTokens.length + 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Level 4 · End-to-End Seq2Seq Architecture
          </span>
          <h1 className="mt-1.5 text-2xl font-bold text-white md:text-3xl">
            Complete Seq2Seq Simulator
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Configure sequence lengths, hidden state size, weights, activations, and output vocabulary—then watch real vectors propagate end to end.
          </p>
        </div>

        {progress.completedLevels.includes('simulator') && (
          <button
            onClick={() => setActiveTab('attention')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 px-4 py-2 text-xs font-semibold text-white shadow-lg"
          >
            Proceed to Level 5: Attention Lab <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Transparency Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-500/25 bg-blue-950/20 px-4 py-3 text-xs text-slate-200">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
          <div>
            {mode === 'toy-demo' && matchedPreset && hiddenSize === 4 ? (
              <span>
                <strong className="text-cyan-300">Toy Vocabulary Demo Mode:</strong> Using pre-aligned educational decoder weights for <em>"{matchedPreset.inputText}"</em>. Switch to <strong>Custom Weights Mode</strong> to edit decoder matrices freely and observe unaligned output distributions.
              </span>
            ) : (
              <span>
                <strong className="text-purple-300">Custom Mathematical Lab Mode:</strong> Computing exact matrix activations and Softmax outputs over your configured vocabulary using your custom weights (untrained/manual weights produce mathematical projections, not general natural-language translation).
              </span>
            )}
          </div>
        </div>
        <div className="flex rounded-lg border border-slate-700 bg-slate-950 p-0.5">
          <button
            onClick={() => {
              if (matchedPreset) {
                setHiddenSize(4);
                setMode('toy-demo');
              }
            }}
            disabled={!matchedPreset}
            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold disabled:opacity-40 ${
              mode === 'toy-demo' && matchedPreset && hiddenSize === 4
                ? 'bg-cyan-500/25 text-cyan-200'
                : 'text-slate-400'
            }`}
          >
            Toy Vocab Preset
          </button>
          <button
            onClick={() => setMode('custom-math')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
              mode === 'custom-math' || !matchedPreset || hiddenSize !== 4
                ? 'bg-purple-500/25 text-purple-200'
                : 'text-slate-400'
            }`}
          >
            Custom Weights
          </button>
        </div>
      </div>

      {/* Sequence & Controls Bar */}
      <LabCard
        title="Sequence Input & Playback"
        subtitle="Enter any short sequence or select one of the benchmark examples."
        accent="cyan"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => {
                const val = e.target.value;
                setInputText(val);
                const tokCount = tokenizeSequence(val).length;
                setEncLength(Math.min(8, Math.max(1, tokCount)));
                setCursor(0);
              }}
              className="min-w-[240px] flex-1 rounded-xl border border-slate-700 bg-[#060a14] px-4 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              placeholder="Enter any short input sequence..."
            />
            {TOY_PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => applyPreset(p.inputText)}
                className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                  inputText.trim().toLowerCase() === p.inputText.toLowerCase()
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                }`}
              >
                {p.inputText}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isPlaying ? (
              <button
                onClick={() => setIsPlaying(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/20 px-4 py-2 text-xs font-semibold text-amber-200"
              >
                <Pause className="h-4 w-4" /> Pause
              </button>
            ) : (
              <button
                onClick={() => {
                  if (cursor >= totalSteps) setCursor(0);
                  setIsPlaying(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-4 py-2 text-xs font-semibold text-white shadow-lg"
              >
                <Play className="h-4 w-4" /> Run Full Simulation
              </button>
            )}

            <button
              onClick={() => {
                setIsPlaying(false);
                setCursor((c) => Math.min(totalSteps, c + 1));
              }}
              disabled={cursor >= totalSteps}
              className="inline-flex items-center gap-1 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 disabled:opacity-40"
            >
              Step <ChevronRight className="h-4 w-4" />
            </button>

            <button
              onClick={() => {
                setIsPlaying(false);
                setCursor(0);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>
      </LabCard>

      {/* Complete Architecture Pipeline Visualization */}
      <LabCard
        title="Complete Seq2Seq Architecture Flow"
        subtitle="Input Tokens → Encoder RNN Cells → Context Vector → Decoder RNN Cells → Output Tokens (click any cell to inspect)"
        accent="emerald"
      >
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-[820px] items-center gap-3 rounded-2xl border border-slate-800 bg-[#050914] p-5">
            {/* ENCODER CELLS */}
            <div className="flex items-center gap-2 rounded-2xl border border-cyan-500/25 bg-cyan-950/10 p-3">
              {encoderTraces.map((tr, idx) => {
                const stepOrder = idx + 1;
                const active = cursor === stepOrder;
                const done = cursor >= stepOrder;
                return (
                  <React.Fragment key={`enc-${tr.step}`}>
                    <motion.button
                      animate={active ? { scale: [1, 1.07, 1] } : {}}
                      transition={{ duration: 0.4 }}
                      onClick={() => setInspectedCell({ kind: 'enc', index: idx })}
                      className={`flex flex-col items-center rounded-xl border px-3 py-2.5 text-center transition ${
                        active
                          ? 'border-cyan-400 bg-cyan-500/25 glow-cyan'
                          : done
                          ? 'border-cyan-500/45 bg-cyan-950/35'
                          : 'border-slate-800 bg-slate-900/70 opacity-65'
                      }`}
                    >
                      <span className="rounded bg-black/40 px-2 py-0.5 text-xs font-bold text-cyan-200">
                        {tr.token}
                      </span>
                      <div className="my-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Enc {tr.step}
                      </div>
                      <div className="font-mono text-[10px] text-emerald-300">
                        {done ? formatVec(tr.hCurr, 1) : '[…]'}
                      </div>
                    </motion.button>
                    {idx < encoderTraces.length - 1 && (
                      <ArrowRight
                        className={`h-4 w-4 shrink-0 ${
                          cursor > stepOrder ? 'text-cyan-400' : 'text-slate-700'
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* CONTEXT BRIDGE */}
            <ArrowRight
              className={`h-5 w-5 shrink-0 ${
                cursor >= contextStageIdx ? 'text-purple-400' : 'text-slate-700'
              }`}
            />
            <motion.div
              animate={cursor === contextStageIdx ? { scale: [1, 1.09, 1] } : {}}
              className={`shrink-0 rounded-2xl border-2 px-4 py-3 text-center transition ${
                cursor >= contextStageIdx
                  ? 'border-purple-400 bg-purple-500/20 glow-purple'
                  : 'border-slate-800 bg-slate-900/60 opacity-60'
              }`}
            >
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-widest text-purple-300">
                <Sparkles className="h-3 w-3" /> Context c
              </div>
              <div className="mt-1 font-mono text-[11px] font-bold text-white">
                {cursor >= contextStageIdx ? formatVec(contextVector, 2) : 'Awaiting h_T'}
              </div>
            </motion.div>
            <ArrowRight
              className={`h-5 w-5 shrink-0 ${
                cursor > contextStageIdx ? 'text-emerald-400' : 'text-slate-700'
              }`}
            />

            {/* DECODER CELLS */}
            <div className="flex items-center gap-2 rounded-2xl border border-purple-500/25 bg-purple-950/10 p-3">
              {decoderTraces.map((tr, idx) => {
                const stepOrder = contextStageIdx + idx + 1;
                const active = cursor === stepOrder;
                const done = cursor >= stepOrder;
                return (
                  <React.Fragment key={`dec-${tr.step}`}>
                    <motion.button
                      animate={active ? { scale: [1, 1.07, 1] } : {}}
                      transition={{ duration: 0.4 }}
                      onClick={() => setInspectedCell({ kind: 'dec', index: idx })}
                      className={`flex flex-col items-center rounded-xl border px-3 py-2.5 text-center transition ${
                        active
                          ? 'border-emerald-400 bg-emerald-500/25 glow-emerald'
                          : done
                          ? 'border-purple-500/45 bg-purple-950/35'
                          : 'border-slate-800 bg-slate-900/70 opacity-65'
                      }`}
                    >
                      <span className="font-mono text-[9px] text-slate-400">
                        in: {tr.inputToken}
                      </span>
                      <div className="my-1 text-[10px] font-bold uppercase tracking-wider text-purple-300">
                        Dec {tr.step}
                      </div>
                      <span className="rounded bg-emerald-500/25 px-2 py-0.5 text-xs font-bold text-emerald-200">
                        {done ? tr.predictedToken : '…'}
                      </span>
                    </motion.button>
                    {idx < decoderTraces.length - 1 && (
                      <ArrowRight
                        className={`h-4 w-4 shrink-0 ${
                          cursor > stepOrder ? 'text-emerald-400' : 'text-slate-700'
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>

        {/* Output Summary Banner + Cell Inspector */}
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-[#060a14] p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Complete Simulated Output Sequence
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {decoderTraces.map((tr, i) => (
                <span
                  key={i}
                  className="rounded-lg border border-emerald-500/35 bg-emerald-950/30 px-3 py-1.5 font-mono text-sm font-bold text-emerald-200"
                >
                  {tr.predictedToken}{' '}
                  <span className="text-[11px] font-normal text-emerald-400">
                    ({(tr.softmax.probs[tr.predictedIndex] * 100).toFixed(0)}%)
                  </span>
                </span>
              ))}
            </div>
            <div className="mt-2 text-xs text-slate-400">
              Activation: <code className="text-cyan-300">{activation}</code> · Hidden Dim:{' '}
              <code className="text-purple-300">{hiddenSize}</code> · Enc Len:{' '}
              <code className="text-cyan-300">{encLength}</code> · Dec Len:{' '}
              <code className="text-emerald-300">{decLength}</code>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#060a14] p-4">
            {inspectedCell ? (
              inspectedCell.kind === 'enc' && encoderTraces[inspectedCell.index] ? (
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                    Inspector: Encoder Step {encoderTraces[inspectedCell.index].step} ("
                    {encoderTraces[inspectedCell.index].token}")
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <VectorDisplay
                      label="Input x_t"
                      vector={encoderTraces[inspectedCell.index].x}
                      color="cyan"
                    />
                    <VectorDisplay
                      label="Hidden h_t"
                      vector={encoderTraces[inspectedCell.index].hCurr}
                      color="emerald"
                    />
                  </div>
                </div>
              ) : inspectedCell.kind === 'dec' && decoderTraces[inspectedCell.index] ? (
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-purple-300">
                    Inspector: Decoder Step {decoderTraces[inspectedCell.index].step} (Out: "
                    {decoderTraces[inspectedCell.index].predictedToken}")
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <VectorDisplay
                      label="State s_t"
                      vector={decoderTraces[inspectedCell.index].sCurr}
                      color="purple"
                    />
                    <VectorDisplay
                      label="Top Probabilities"
                      vector={decoderTraces[inspectedCell.index].softmax.probs.slice(0, 4)}
                      color="emerald"
                    />
                  </div>
                </div>
              ) : null
            ) : (
              <div className="flex h-full items-center justify-center text-center text-xs text-slate-400">
                <Network className="mr-2 h-4 w-4 text-cyan-400" />
                Click any Encoder or Decoder cell above to inspect its live state vectors.
              </div>
            )}
          </div>
        </div>
      </LabCard>

      {/* Hyperparameter & Weight Configurator */}
      <LabCard
        title="Network Configuration & Weights"
        subtitle="Tune sequence lengths, hidden state size, activation function, output vocabulary, and weight matrices."
        accent="purple"
        rightSlot={
          <div className="flex gap-2">
            <button
              onClick={randomizeWeights}
              className="rounded-xl border border-purple-500/40 bg-purple-500/15 px-3 py-1.5 text-xs font-semibold text-purple-200 hover:bg-purple-500/25"
            >
              Randomize Weights
            </button>
            <button
              onClick={() => setShowConfig((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200"
            >
              <Sliders className="h-3.5 w-3.5" />
              {showConfig ? 'Collapse' : 'Expand'}
            </button>
          </div>
        }
      >
        {showConfig && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* Encoder length */}
              <div className="rounded-xl border border-slate-800 bg-[#070c18] p-3">
                <div className="flex justify-between text-xs font-semibold text-slate-300">
                  <span>Encoder Seq Length</span>
                  <span className="font-mono text-cyan-300">{encLength}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={8}
                  value={encLength}
                  onChange={(e) => {
                    setEncLength(Number(e.target.value));
                    setCursor(0);
                  }}
                  className="mt-2 w-full accent-cyan-400"
                />
              </div>

              {/* Decoder length */}
              <div className="rounded-xl border border-slate-800 bg-[#070c18] p-3">
                <div className="flex justify-between text-xs font-semibold text-slate-300">
                  <span>Decoder Seq Length</span>
                  <span className="font-mono text-purple-300">{decLength}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={8}
                  value={decLength}
                  onChange={(e) => {
                    setDecLength(Number(e.target.value));
                    setCursor(0);
                  }}
                  className="mt-2 w-full accent-purple-400"
                />
              </div>

              {/* Hidden state size */}
              <div className="rounded-xl border border-slate-800 bg-[#070c18] p-3">
                <div className="mb-2 text-xs font-semibold text-slate-300">Hidden-State Size</div>
                <div className="flex gap-1.5">
                  {([2, 3, 4] as const).map((sz) => (
                    <button
                      key={sz}
                      onClick={() => handleHiddenSizeChange(sz)}
                      className={`flex-1 rounded-lg border py-1 font-mono text-xs font-semibold ${
                        hiddenSize === sz
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {sz}D
                    </button>
                  ))}
                </div>
              </div>

              {/* Activation function */}
              <div className="rounded-xl border border-slate-800 bg-[#070c18] p-3">
                <div className="mb-2 text-xs font-semibold text-slate-300">Activation Function</div>
                <div className="flex gap-1.5">
                  {(['tanh', 'sigmoid', 'relu'] as const).map((fn) => (
                    <button
                      key={fn}
                      onClick={() => setActivation(fn)}
                      className={`flex-1 rounded-lg border py-1 font-mono text-xs font-semibold ${
                        activation === fn
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {fn}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Output Vocabulary Editor */}
            <div className="rounded-xl border border-slate-800 bg-[#070c18] p-3">
              <label className="block text-xs font-semibold text-slate-300">
                Output Vocabulary (comma-separated tokens, active in Custom Weights mode)
              </label>
              <input
                type="text"
                value={vocabText}
                onChange={(e) => {
                  setVocabText(e.target.value);
                  setMode('custom-math');
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white focus:border-purple-400 focus:outline-none"
              />
            </div>

            {/* Initial State & Matrices */}
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              <VectorEditor
                label="Initial Hidden State h₀"
                vector={resizeVector(h0, hiddenSize, 0)}
                onChange={setH0}
              />
              <VectorEditor
                label="Encoder Bias b_h"
                vector={resizeVector(encParams.b_h, hiddenSize, 0)}
                onChange={(b_h) => setEncParams((p) => ({ ...p, b_h }))}
              />
              <VectorEditor
                label="Decoder Bias b_h"
                vector={resizeVector(customDecParams.b_h, hiddenSize, 0)}
                onChange={(b_h) => {
                  setMode('custom-math');
                  setCustomDecParams((p) => ({ ...p, b_h }));
                }}
              />
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <MatrixEditor
                label="Encoder W_xh"
                matrix={resizeMatrix(encParams.W_xh, hiddenSize, hiddenSize, 0.3)}
                onChange={(W_xh) => setEncParams((p) => ({ ...p, W_xh }))}
              />
              <MatrixEditor
                label="Encoder W_hh"
                matrix={resizeMatrix(encParams.W_hh, hiddenSize, hiddenSize, 0.25)}
                onChange={(W_hh) => setEncParams((p) => ({ ...p, W_hh }))}
              />
              <MatrixEditor
                label="Decoder W_xh (Custom Mode)"
                matrix={resizeMatrix(customDecParams.W_xh, hiddenSize, hiddenSize, 0.35)}
                onChange={(W_xh) => {
                  setMode('custom-math');
                  setCustomDecParams((p) => ({ ...p, W_xh }));
                }}
              />
              <MatrixEditor
                label="Decoder W_hh (Custom Mode)"
                matrix={resizeMatrix(customDecParams.W_hh, hiddenSize, hiddenSize, 0.2)}
                onChange={(W_hh) => {
                  setMode('custom-math');
                  setCustomDecParams((p) => ({ ...p, W_hh }));
                }}
              />
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#070c18] p-3 text-xs text-slate-400">
              Context Vector Magnitude <code className="text-cyan-300">||c||₂</code>:{' '}
              <span className="font-mono font-bold text-white">
                {formatNum(Math.sqrt(contextVector.reduce((s, x) => s + x * x, 0)), 4)}
              </span>
            </div>
          </div>
        )}
      </LabCard>
    </div>
  );
};
