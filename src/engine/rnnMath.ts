export type ActivationType = 'tanh' | 'sigmoid' | 'relu' | 'linear';

export type Vector = number[];
export type Matrix = number[][];

export interface RNNParams {
  W_xh: Matrix; // [hiddenSize][inputSize]
  W_hh: Matrix; // [hiddenSize][hiddenSize]
  b_h: Vector;  // [hiddenSize]
  W_hy: Matrix; // [outputSize][hiddenSize]
  b_y: Vector;  // [outputSize]
  activation: ActivationType;
}

export interface DecoderParams extends RNNParams {
  W_ch?: Matrix; // [hiddenSize][hiddenSize] optional explicit context projection
}

export interface RNNStepTrace {
  step: number;
  token: string;
  x: Vector;
  hPrev: Vector;
  wxhDotX: Vector;
  whhDotHPrev: Vector;
  preActivation: Vector;
  hCurr: Vector;
  yRaw: Vector;
  probs: number[];
}

export interface SoftmaxResult {
  logits: number[];
  maxLogit: number;
  shifted: number[];
  exps: number[];
  sumExp: number;
  probs: number[];
}

export interface DecoderStepTrace {
  step: number;
  inputToken: string;
  inputVector: Vector;
  sPrev: Vector;
  contextVector: Vector;
  wxhDotX: Vector;
  whhDotSPrev: Vector;
  wchDotC: Vector;
  preActivation: Vector;
  sCurr: Vector;
  logits: Vector;
  softmax: SoftmaxResult;
  predictedIndex: number;
  predictedToken: string;
  selectedToken: string;
  expectedToken?: string;
  isTeacherForced: boolean;
}

export interface AttentionStepTrace {
  step: number;
  queryToken: string;
  sPrev: Vector;
  scores: number[];
  softmaxWeights: SoftmaxResult;
  weights: number[];
  weightedContext: Vector;
  sCurr: Vector;
  logits: Vector;
  softmaxOutput: SoftmaxResult;
  predictedToken: string;
}

export function roundTo(val: number, decimals = 4): number {
  const factor = Math.pow(10, decimals);
  const rounded = Math.round((val + Number.EPSILON) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatNum(val: number, decimals = 3): string {
  const r = roundTo(val, decimals);
  return r.toFixed(decimals);
}

export function formatVec(v: Vector, decimals = 3): string {
  return `[${v.map((n) => formatNum(n, decimals)).join(', ')}]`;
}

export function dot(a: Vector, b: Vector): number {
  const len = Math.min(a.length, b.length);
  let sum = 0;
  for (let i = 0; i < len; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

export function matVecMul(W: Matrix, x: Vector): Vector {
  return W.map((row) => dot(row, x));
}

export function vecAdd(...vecs: Vector[]): Vector {
  if (vecs.length === 0) return [];
  const len = vecs[0].length;
  const out = new Array<number>(len).fill(0);
  for (const v of vecs) {
    for (let i = 0; i < len; i++) {
      out[i] += v[i] ?? 0;
    }
  }
  return out;
}

export function vecScale(v: Vector, s: number): Vector {
  return v.map((val) => val * s);
}

export function l2Norm(v: Vector): number {
  return Math.sqrt(v.reduce((acc, x) => acc + x * x, 0));
}

export function cosineSimilarity(a: Vector, b: Vector): number {
  const na = l2Norm(a);
  const nb = l2Norm(b);
  if (na === 0 || nb === 0) return 0;
  return dot(a, b) / (na * nb);
}

export function activateScalar(z: number, fn: ActivationType): number {
  switch (fn) {
    case 'tanh':
      return Math.tanh(z);
    case 'sigmoid':
      return 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z))));
    case 'relu':
      return Math.max(0, z);
    case 'linear':
      return z;
  }
}

export function applyActivation(v: Vector, fn: ActivationType): Vector {
  return v.map((z) => activateScalar(z, fn));
}

export function computeSoftmax(logits: number[], temperature = 1): SoftmaxResult {
  if (logits.length === 0) {
    return { logits: [], maxLogit: 0, shifted: [], exps: [], sumExp: 0, probs: [] };
  }
  const t = Math.max(0.05, temperature);
  const scaled = logits.map((z) => z / t);
  const maxLogit = Math.max(...scaled);
  const shifted = scaled.map((z) => z - maxLogit);
  const exps = shifted.map((s) => Math.exp(s));
  const sumExp = exps.reduce((acc, e) => acc + e, 0);
  const probs = exps.map((e) => (sumExp > 0 ? e / sumExp : 1 / logits.length));
  return { logits, maxLogit, shifted, exps, sumExp, probs };
}

export function runEncoder(
  tokens: string[],
  embeddings: Vector[],
  h0: Vector,
  params: RNNParams
): RNNStepTrace[] {
  const traces: RNNStepTrace[] = [];
  let hPrev = [...h0];

  for (let i = 0; i < tokens.length; i++) {
    const x = embeddings[i] ?? new Array(params.W_xh[0]?.length ?? h0.length).fill(0);
    const wxhDotX = matVecMul(params.W_xh, x);
    const whhDotHPrev = matVecMul(params.W_hh, hPrev);
    const preActivation = vecAdd(wxhDotX, whhDotHPrev, params.b_h);
    const hCurr = applyActivation(preActivation, params.activation);
    const yRaw = vecAdd(matVecMul(params.W_hy, hCurr), params.b_y);
    const sm = computeSoftmax(yRaw);

    traces.push({
      step: i + 1,
      token: tokens[i],
      x: [...x],
      hPrev: [...hPrev],
      wxhDotX,
      whhDotHPrev,
      preActivation,
      hCurr,
      yRaw,
      probs: sm.probs,
    });

    hPrev = hCurr;
  }

  return traces;
}

export function runDecoder(
  steps: number,
  contextVector: Vector,
  params: DecoderParams,
  vocab: string[],
  getTokenEmbedding: (token: string) => Vector,
  options: {
    teacherForcing: boolean;
    targetTokens?: string[];
    userOverrides?: Record<number, string>;
    temperature?: number;
    initFromContext?: boolean;
  }
): DecoderStepTrace[] {
  const traces: DecoderStepTrace[] = [];
  const hiddenSize = contextVector.length;
  let sPrev = options.initFromContext === false
    ? new Array(hiddenSize).fill(0)
    : [...contextVector];

  let prevOutputToken = '<SOS>';

  for (let step = 1; step <= steps; step++) {
    const inputToken = prevOutputToken;
    const inputVector = getTokenEmbedding(inputToken);

    const wxhDotX = matVecMul(params.W_xh, inputVector);
    const whhDotSPrev = matVecMul(params.W_hh, sPrev);
    const wchDotC = params.W_ch
      ? matVecMul(params.W_ch, contextVector)
      : new Array(hiddenSize).fill(0);

    const preActivation = vecAdd(wxhDotX, whhDotSPrev, wchDotC, params.b_h);
    const sCurr = applyActivation(preActivation, params.activation);
    const logits = vecAdd(matVecMul(params.W_hy, sCurr), params.b_y);
    const softmax = computeSoftmax(logits, options.temperature ?? 1);

    let predictedIndex = 0;
    let bestProb = -Infinity;
    for (let j = 0; j < softmax.probs.length; j++) {
      if (softmax.probs[j] > bestProb) {
        bestProb = softmax.probs[j];
        predictedIndex = j;
      }
    }
    const predictedToken = vocab[predictedIndex] ?? vocab[0] ?? '<UNK>';
    const expectedToken = options.targetTokens?.[step - 1];
    const overrideToken = options.userOverrides?.[step];

    let selectedToken = predictedToken;
    if (overrideToken !== undefined) {
      selectedToken = overrideToken;
    } else if (options.teacherForcing && expectedToken !== undefined) {
      selectedToken = expectedToken;
    }

    traces.push({
      step,
      inputToken,
      inputVector,
      sPrev: [...sPrev],
      contextVector: [...contextVector],
      wxhDotX,
      whhDotSPrev,
      wchDotC,
      preActivation,
      sCurr,
      logits,
      softmax,
      predictedIndex,
      predictedToken,
      selectedToken,
      expectedToken,
      isTeacherForced: options.teacherForcing && overrideToken === undefined && expectedToken !== undefined,
    });

    sPrev = sCurr;
    prevOutputToken = selectedToken;
  }

  return traces;
}

export function runAttentionDecoder(
  encoderStates: Vector[],
  steps: number,
  params: DecoderParams,
  vocab: string[],
  getTokenEmbedding: (token: string) => Vector,
  options: {
    scoreMethod: 'dot' | 'additive';
    additiveW1?: Matrix;
    additiveW2?: Matrix;
    additiveV?: Vector;
    teacherForcing?: boolean;
    targetTokens?: string[];
    customS0?: Vector;
  }
): AttentionStepTrace[] {
  const traces: AttentionStepTrace[] = [];
  if (encoderStates.length === 0) return traces;

  const hiddenSize = encoderStates[0].length;
  let sPrev = options.customS0
    ? [...options.customS0]
    : [...encoderStates[encoderStates.length - 1]];
  let queryToken = '<SOS>';

  for (let step = 1; step <= steps; step++) {
    // 1. Compute attention scores e_{t,i}
    const scores = encoderStates.map((h_i) => {
      if (options.scoreMethod === 'dot') {
        return dot(sPrev, h_i);
      }
      // Simplified additive score: v^T tanh(W1 s_{t-1} + W2 h_i)
      const w1s = options.additiveW1 ? matVecMul(options.additiveW1, sPrev) : sPrev;
      const w2h = options.additiveW2 ? matVecMul(options.additiveW2, h_i) : h_i;
      const combined = applyActivation(vecAdd(w1s, w2h), 'tanh');
      const v = options.additiveV ?? new Array(hiddenSize).fill(1 / Math.sqrt(hiddenSize));
      return dot(v, combined);
    });

    // 2. Softmax over scores -> weights alpha_{t,i}
    const softmaxWeights = computeSoftmax(scores, 1);
    const weights = softmaxWeights.probs;

    // 3. Weighted context vector c_t = sum_i alpha_{t,i} * h_i
    const weightedContext = new Array<number>(hiddenSize).fill(0);
    for (let i = 0; i < encoderStates.length; i++) {
      const w = weights[i] ?? 0;
      for (let d = 0; d < hiddenSize; d++) {
        weightedContext[d] += w * encoderStates[i][d];
      }
    }

    // 4. Decoder state update using input token + sPrev + dynamic c_t
    const x = getTokenEmbedding(queryToken);
    const wxhDotX = matVecMul(params.W_xh, x);
    const whhDotSPrev = matVecMul(params.W_hh, sPrev);
    const wchDotC = params.W_ch ? matVecMul(params.W_ch, weightedContext) : weightedContext;
    const preActivation = vecAdd(wxhDotX, whhDotSPrev, wchDotC, params.b_h);
    const sCurr = applyActivation(preActivation, params.activation);
    const logits = vecAdd(matVecMul(params.W_hy, sCurr), params.b_y);
    const softmaxOutput = computeSoftmax(logits, 1);

    let bestIdx = 0;
    let bestP = -Infinity;
    for (let j = 0; j < softmaxOutput.probs.length; j++) {
      if (softmaxOutput.probs[j] > bestP) {
        bestP = softmaxOutput.probs[j];
        bestIdx = j;
      }
    }
    const predictedToken = vocab[bestIdx] ?? vocab[0] ?? '<UNK>';

    traces.push({
      step,
      queryToken,
      sPrev: [...sPrev],
      scores,
      softmaxWeights,
      weights,
      weightedContext,
      sCurr,
      logits,
      softmaxOutput,
      predictedToken,
    });

    sPrev = sCurr;
    queryToken = options.teacherForcing && options.targetTokens?.[step - 1]
      ? options.targetTokens[step - 1]
      : predictedToken;
  }

  return traces;
}

export function resizeMatrix(
  mat: Matrix,
  rows: number,
  cols: number,
  fillValue = 0.25
): Matrix {
  const out: Matrix = [];
  for (let r = 0; r < rows; r++) {
    const row: number[] = [];
    for (let c = 0; c < cols; c++) {
      if (mat[r] && mat[r][c] !== undefined) {
        row.push(mat[r][c]);
      } else {
        row.push(r === c ? 0.5 : fillValue * ((r + c) % 2 === 0 ? 1 : -1));
      }
    }
    out.push(row);
  }
  return out;
}

export function resizeVector(vec: Vector, len: number, fillValue = 0): Vector {
  const out: number[] = [];
  for (let i = 0; i < len; i++) {
    out.push(vec[i] !== undefined ? vec[i] : fillValue);
  }
  return out;
}

export function createSeededMatrix(rows: number, cols: number, seed = 1): Matrix {
  const out: Matrix = [];
  let s = seed * 9301 + 49297;
  for (let r = 0; r < rows; r++) {
    const row: number[] = [];
    for (let c = 0; c < cols; c++) {
      s = (s * 9301 + 49297) % 233280;
      const rand = s / 233280;
      row.push(roundTo((rand - 0.5) * 1.4, 2));
    }
    out.push(row);
  }
  return out;
}
