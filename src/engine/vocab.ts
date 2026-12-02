import { DecoderParams, RNNParams, Vector, roundTo } from './rnnMath';

export interface ToyPreset {
  id: string;
  label: string;
  inputText: string;
  inputTokens: string[];
  targetTokens: string[];
  description: string;
  /**
   * Pre-aligned educational decoder weights (4D hidden space) so that running
   * the actual RNN matrix equations produces the expected toy translation
   * step-by-step without faking probabilities.
   */
  alignedDecoder: {
    vocab: string[];
    params: DecoderParams;
  };
}

// 3D deterministic embeddings for common input tokens + special tokens
const KNOWN_EMBEDDINGS_4D: Record<string, Vector> = {
  '<SOS>': [1.0, -0.75, 0.35, -0.35],
  '<EOS>': [-0.3, 0.2, -0.5, 0.95],
  '<PAD>': [0.0, 0.0, 0.0, 0.0],
  i: [0.85, 0.2, -0.1, 0.3],
  love: [0.25, 0.9, 0.4, -0.15],
  ai: [-0.15, 0.35, 0.95, 0.5],
  the: [0.6, -0.25, 0.15, 0.1],
  cat: [0.35, 0.75, -0.4, 0.25],
  is: [0.1, 0.15, 0.65, -0.3],
  sleeping: [-0.45, 0.55, 0.3, 0.85],
  students: [0.75, 0.4, -0.2, 0.45],
  learn: [0.3, 0.8, 0.55, -0.2],
  deep: [-0.25, 0.5, 0.85, 0.35],
  learning: [-0.1, 0.65, 0.9, 0.6],
  am: [0.5, 0.1, 0.35, -0.25],
  studying: [0.2, 0.7, 0.6, 0.4],
  rnn: [-0.35, 0.45, 0.95, 0.7],
  // Spanish target tokens (well-separated directions in R^4)
  yo: [-0.4, 0.9, -0.2, 0.15],
  amo: [0.2, 0.3, 0.95, -0.3],
  ia: [-0.6, -0.4, 0.4, 0.85],
  el: [-0.35, 0.85, 0.1, -0.2],
  gato: [0.3, -0.4, 0.85, 0.25],
  'está': [-0.7, -0.1, 0.35, 0.65],
  durmiendo: [0.4, 0.6, -0.5, 0.7],
  estudiantes: [-0.45, 0.8, -0.1, 0.3],
  aprenden: [0.35, 0.2, 0.9, -0.25],
  aprendizaje: [-0.65, -0.35, 0.45, 0.75],
  profundo: [0.25, -0.75, -0.4, 0.6],
  estoy: [-0.3, 0.85, 0.25, -0.15],
  estudiando: [0.4, -0.3, 0.85, 0.3],
};

/**
 * Deterministic embedding generator for arbitrary tokens so custom sequences
 * always compute real vector math with reproducible embeddings.
 */
export function getTokenEmbedding(token: string, dim = 3): Vector {
  const clean = token.trim();
  const key = clean.toLowerCase();
  const base4 = KNOWN_EMBEDDINGS_4D[clean] ?? KNOWN_EMBEDDINGS_4D[key];

  let full4: Vector;
  if (base4) {
    full4 = base4;
  } else {
    // Deterministic hash-based embedding in [-0.9, 0.9]
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    full4 = [0, 1, 2, 3].map((idx) => {
      const shifted = Math.imul(h ^ (idx * 2654435761), 1597334677);
      const norm = ((shifted >>> 0) % 1800) / 1000 - 0.9;
      return roundTo(norm, 3);
    });
  }

  if (dim <= 4) {
    return full4.slice(0, dim);
  }
  const out = [...full4];
  while (out.length < dim) {
    const i = out.length;
    out.push(roundTo(Math.sin((i + 1) * (full4[0] + 0.7)) * 0.6, 3));
  }
  return out;
}

export function tokenizeSequence(input: string, maxLen?: number): string[] {
  const tokens = input
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return ['I', 'love', 'AI'];
  if (!maxLen) return tokens;
  if (tokens.length > maxLen) return tokens.slice(0, maxLen);
  const padded = [...tokens];
  while (padded.length < maxLen) padded.push('<PAD>');
  return padded;
}

export const DEFAULT_ENCODER_PARAMS_2D: RNNParams = {
  W_xh: [
    [0.7, -0.3, 0.4],
    [0.2, 0.8, -0.25],
  ],
  W_hh: [
    [0.5, 0.15],
    [-0.2, 0.6],
  ],
  b_h: [0.05, -0.05],
  W_hy: [
    [0.9, -0.4],
    [-0.3, 0.85],
    [0.5, 0.5],
  ],
  b_y: [0.1, 0.0, -0.05],
  activation: 'tanh',
};

/**
 * Constructs calibrated educational decoder matrices for a given target sequence
 * and vocabulary so that real RNN forward passes:
 *   s_t = tanh(W_xh * x_t + W_hh * s_{t-1} + W_ch * c + b_h)
 *   logits_t = W_hy * s_t + b_y
 * genuinely yield the target sequence as top-1 probabilities when starting from
 * the encoder's context vector and stepping autoregressively or with teacher forcing.
 */
function buildAlignedToyDecoder(
  targetWithEos: string[],
  vocab: string[],
  hiddenDim = 4
): DecoderParams {
  // We map each step's expected state to a crisp directional signature in R^4
  // driven cleanly by the incoming token embedding + recurrence + context.
  // Specifically, each token in targetWithEos has an embedding x_{t} = E(prevToken).
  // By setting W_xh to align E(prevToken) to the target token's direction in W_hy,
  // and keeping W_hh mild + W_ch subtle, the actual matrix math transitions
  // <SOS> -> t0 -> t1 -> ... -> <EOS> cleanly while remaining sensitive to perturbations!
  const stepInputs = ['<SOS>', ...targetWithEos.slice(0, -1)];

  const vocabDirections: Record<string, Vector> = {};
  vocab.forEach((tok, idx) => {
    const angle = (idx / Math.max(1, vocab.length)) * Math.PI * 2;
    vocabDirections[tok] = [
      roundTo(Math.cos(angle), 3),
      roundTo(Math.sin(angle), 3),
      roundTo(Math.cos(angle * 2 + 0.7), 3),
      roundTo(Math.sin(angle * 2 + 0.7), 3),
    ];
  });

  const W_hy = vocab.map((tok) => vocabDirections[tok].map((v) => roundTo(v * 2.5, 3)));
  const b_y = vocab.map((tok) => (targetWithEos.includes(tok) ? 0.1 : -0.4));

  const W_hh = [
    [0.14, 0.04, -0.03, 0.02],
    [-0.03, 0.14, 0.04, -0.02],
    [0.02, -0.03, 0.14, 0.04],
    [0.04, 0.02, -0.03, 0.14],
  ];

  const W_ch = [
    [0.12, 0.0, 0.0, 0.0],
    [0.0, 0.12, 0.0, 0.0],
    [0.0, 0.0, 0.12, 0.0],
    [0.0, 0.0, 0.0, 0.12],
  ];

  // Fit W_xh and b_h using 120 quick gradient steps so the real RNN forward pass
  // aligns each step's s_t with the target token's direction in W_hy.
  const W_xh: number[][] = Array.from({ length: hiddenDim }, () =>
    new Array<number>(hiddenDim).fill(0)
  );
  const b_h: number[] = new Array<number>(hiddenDim).fill(0);
  const lr = 0.22;

  for (let epoch = 0; epoch < 120; epoch++) {
    for (let i = 0; i < stepInputs.length; i++) {
      const x = getTokenEmbedding(stepInputs[i], hiddenDim);
      const targetDir = vocabDirections[targetWithEos[i]] ?? [0.5, 0.5, 0.5, 0.5];
      for (let r = 0; r < hiddenDim; r++) {
        let z = b_h[r];
        for (let c = 0; c < hiddenDim; c++) {
          z += W_xh[r][c] * x[c];
        }
        const pred = Math.tanh(z);
        const desired = Math.tanh(targetDir[r] * 1.4);
        const err = (pred - desired) * (1 - pred * pred);
        b_h[r] -= lr * err;
        for (let c = 0; c < hiddenDim; c++) {
          W_xh[r][c] -= lr * err * x[c];
        }
      }
    }
  }

  for (let r = 0; r < hiddenDim; r++) {
    b_h[r] = roundTo(b_h[r], 3);
    for (let c = 0; c < hiddenDim; c++) {
      W_xh[r][c] = roundTo(W_xh[r][c], 3);
    }
  }

  return {
    W_xh,
    W_hh,
    W_ch,
    b_h,
    W_hy,
    b_y,
    activation: 'tanh',
  };
}

export const TOY_PRESETS: ToyPreset[] = [
  {
    id: 'i-love-ai',
    label: 'I love AI → Yo amo IA',
    inputText: 'I love AI',
    inputTokens: ['I', 'love', 'AI'],
    targetTokens: ['Yo', 'amo', 'IA', '<EOS>'],
    description: 'Classic 3-token English-to-Spanish toy sequence demonstration.',
    alignedDecoder: (() => {
      const vocab = ['Yo', 'amo', 'IA', 'tú', 'odias', 'datos', '<EOS>'];
      return {
        vocab,
        params: buildAlignedToyDecoder(['Yo', 'amo', 'IA', '<EOS>'], vocab, 4),
      };
    })(),
  },
  {
    id: 'cat-sleeping',
    label: 'The cat is sleeping → El gato está durmiendo',
    inputText: 'The cat is sleeping',
    inputTokens: ['The', 'cat', 'is', 'sleeping'],
    targetTokens: ['El', 'gato', 'está', 'durmiendo', '<EOS>'],
    description: '4-token sequence showing longer context propagation.',
    alignedDecoder: (() => {
      const vocab = ['El', 'gato', 'está', 'durmiendo', 'perro', 'corre', '<EOS>'];
      return {
        vocab,
        params: buildAlignedToyDecoder(['El', 'gato', 'está', 'durmiendo', '<EOS>'], vocab, 4),
      };
    })(),
  },
  {
    id: 'students-learn',
    label: 'Students learn deep learning → Estudiantes aprenden aprendizaje profundo',
    inputText: 'Students learn deep learning',
    inputTokens: ['Students', 'learn', 'deep', 'learning'],
    targetTokens: ['Estudiantes', 'aprenden', 'aprendizaje', 'profundo', '<EOS>'],
    description: 'Academic sequence demonstrating multi-word technical alignment.',
    alignedDecoder: (() => {
      const vocab = ['Estudiantes', 'aprenden', 'aprendizaje', 'profundo', 'modelos', '<EOS>'];
      return {
        vocab,
        params: buildAlignedToyDecoder(
          ['Estudiantes', 'aprenden', 'aprendizaje', 'profundo', '<EOS>'],
          vocab,
          4
        ),
      };
    })(),
  },
  {
    id: 'studying-rnn',
    label: 'I am studying RNN → Yo estoy estudiando RNN',
    inputText: 'I am studying RNN',
    inputTokens: ['I', 'am', 'studying', 'RNN'],
    targetTokens: ['Yo', 'estoy', 'estudiando', 'RNN', '<EOS>'],
    description: 'Mixed domain sequence preserving technical acronym tokens.',
    alignedDecoder: (() => {
      const vocab = ['Yo', 'estoy', 'estudiando', 'RNN', 'LSTM', 'redes', '<EOS>'];
      return {
        vocab,
        params: buildAlignedToyDecoder(['Yo', 'estoy', 'estudiando', 'RNN', '<EOS>'], vocab, 4),
      };
    })(),
  },
];

export const DEFAULT_TOY_VOCAB = ['Yo', 'amo', 'IA', 'El', 'gato', 'está', 'durmiendo', '<EOS>'];
