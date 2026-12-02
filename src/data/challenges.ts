export type ChallengeTier = 'beginner' | 'intermediate' | 'advanced';

export interface ChallengeItem {
  id: string;
  tier: ChallengeTier;
  type: 'mcq' | 'numeric' | 'order';
  title: string;
  prompt: string;
  contextCode?: string;
  options?: string[];
  orderItems?: string[];
  correctIndex?: number;
  correctNumeric?: number;
  tolerance?: number;
  correctOrder?: string[];
  baseXp: number;
  explanation: string;
}

export const CHALLENGES: ChallengeItem[] = [
  // BEGINNER
  {
    id: 'beg-enc-dec',
    tier: 'beginner',
    type: 'mcq',
    title: 'Identify Encoder vs Decoder',
    prompt:
      'In a Seq2Seq translation model converting "I love AI" into "Yo amo IA", which component is responsible for compressing the English input tokens into a fixed representation?',
    options: [
      'The Encoder RNN',
      'The Decoder Softmax Layer',
      'The Teacher Forcing Loss Function',
      'The <EOS> Token Generator',
    ],
    correctIndex: 0,
    baseXp: 35,
    explanation:
      'The Encoder RNN reads the source sequence token by token (x_1, x_2, ..., x_T) and updates its hidden state at each time step to produce a summary representation for the Decoder.',
  },
  {
    id: 'beg-hidden-state',
    tier: 'beginner',
    type: 'mcq',
    title: 'Role of the Hidden State',
    prompt:
      'Why does an RNN pass h_(t-1) into step t alongside the new token x_t?',
    options: [
      'To carry memory of previous tokens in the sequence forward',
      'To randomly reset the weights after each word',
      'To delete the embedding of the first word',
      'To bypass the activation function',
    ],
    correctIndex: 0,
    baseXp: 35,
    explanation:
      'The recurrent connection W_hh * h_(t-1) acts as the network’s short-term memory, allowing information from earlier time steps to influence the representation at time step t.',
  },
  {
    id: 'beg-order-steps',
    tier: 'beginner',
    type: 'order',
    title: 'Order the Seq2Seq Pipeline',
    prompt:
      'Arrange the core stages of a basic fixed-context Seq2Seq forward pass in exact execution order:',
    orderItems: [
      'Decoder generates output tokens sequentially until <EOS>',
      'Encoder reads input tokens x_1...x_T step by step',
      'Final encoder hidden state h_T is passed as Context Vector c',
      'Input words are converted into numerical token vectors',
    ],
    correctOrder: [
      'Input words are converted into numerical token vectors',
      'Encoder reads input tokens x_1...x_T step by step',
      'Final encoder hidden state h_T is passed as Context Vector c',
      'Decoder generates output tokens sequentially until <EOS>',
    ],
    baseXp: 45,
    explanation:
      'First, tokens are embedded into vectors; next, the Encoder processes them sequentially; then, the final hidden state h_T becomes the context vector c; finally, the Decoder unrolls step by step.',
  },
  {
    id: 'beg-next-token',
    tier: 'beginner',
    type: 'mcq',
    title: 'Predict the Next Token',
    prompt:
      'At decoding step 2, the decoder softmax outputs: {"Yo": 0.08, "amo": 0.79, "IA": 0.09, "<EOS>": 0.04}. Which token is selected under greedy decoding?',
    options: ['Yo', 'amo', 'IA', '<EOS>'],
    correctIndex: 1,
    baseXp: 35,
    explanation:
      'Greedy decoding picks the token with the maximum softmax probability (argmax). Here "amo" has probability 0.79 (79%), which is the highest.',
  },

  // INTERMEDIATE
  {
    id: 'int-rnn-calc',
    tier: 'intermediate',
    type: 'numeric',
    title: 'Calculate RNN Hidden State',
    prompt:
      'Given 1D parameters: W_xh = 0.8, x_1 = 0.5, W_hh = 0.4, h_0 = 0.5, b_h = 0.1. Compute h_1 = tanh(W_xh * x_1 + W_hh * h_0 + b_h) rounded to 3 decimals.',
    contextCode: 'pre = (0.8 * 0.5) + (0.4 * 0.5) + 0.1',
    correctNumeric: Number(Math.tanh(0.7).toFixed(3)),
    tolerance: 0.015,
    baseXp: 65,
    explanation:
      'First compute the pre-activation: 0.8×0.5 + 0.4×0.5 + 0.1 = 0.4 + 0.2 + 0.1 = 0.7. Applying tanh(0.7) gives ≈ 0.604.',
  },
  {
    id: 'int-context-vec',
    tier: 'intermediate',
    type: 'mcq',
    title: 'Identify the Context Vector',
    prompt:
      'An encoder processes a 4-token sentence and yields hidden states h_1=[0.2, 0.1], h_2=[0.5, -0.3], h_3=[0.7, 0.4], h_4=[-0.4, 0.8]. In a basic fixed-context Seq2Seq model, what initializes the decoder?',
    options: [
      'h_4 = [-0.4, 0.8]',
      'h_1 = [0.2, 0.1]',
      'The sum h_1 + h_2 + h_3 + h_4',
      'Always the zero vector [0, 0]',
    ],
    correctIndex: 0,
    baseXp: 55,
    explanation:
      'In the classic Sutskever et al. Seq2Seq architecture without attention, the final encoder hidden state h_T (here h_4 = [-0.4, 0.8]) acts as the fixed-length context vector summarizing the entire input.',
  },
  {
    id: 'int-decoder-logits',
    tier: 'intermediate',
    type: 'numeric',
    title: 'Decoder Logit Output',
    prompt:
      'A decoder cell produces s_1 = [0.6, -0.2]. For token "IA", the output projection row is W_hy["IA"] = [1.5, -0.5] and bias b_y["IA"] = 0.2. What is the raw logit z["IA"]?',
    contextCode: 'z = W_hy · s_1 + b_y',
    correctNumeric: 1.2,
    tolerance: 0.01,
    baseXp: 65,
    explanation:
      'Dot product W_hy["IA"] · s_1 = (1.5 × 0.6) + (-0.5 × -0.2) = 0.9 + 0.1 = 1.0. Adding bias 0.2 gives logit z = 1.2.',
  },
  {
    id: 'int-teacher-forcing',
    tier: 'intermediate',
    type: 'mcq',
    title: 'Teacher Forcing Mechanics',
    prompt:
      'During training, the decoder mistakenly predicts "perro" instead of the target "gato" at step 2. Under Teacher Forcing, what token is fed as input into step 3?',
    options: [
      'The ground-truth target token "gato"',
      'The predicted token "perro"',
      'The <SOS> token again',
      'Training immediately stops',
    ],
    correctIndex: 0,
    baseXp: 55,
    explanation:
      'Teacher forcing feeds the true target token ("gato") into step 3 during training, preventing early prediction errors from derailing downstream steps and stabilizing gradient updates.',
  },

  // ADVANCED
  {
    id: 'adv-two-step',
    tier: 'advanced',
    type: 'numeric',
    title: 'Two-Step Seq2Seq Numerical Solve',
    prompt:
      'Suppose h_0 = 0, W_xh = 1.0, W_hh = 0.5, b_h = 0, activation = tanh. Input tokens are x_1 = 0.5, x_2 = 0.4. Compute the final context vector c = h_2 (to 3 decimals).',
    contextCode: 'h_1 = tanh(0.5);  h_2 = tanh(1.0*0.4 + 0.5*h_1)',
    correctNumeric: Number(Math.tanh(0.4 + 0.5 * Math.tanh(0.5)).toFixed(3)),
    tolerance: 0.015,
    baseXp: 95,
    explanation:
      'Step 1: h_1 = tanh(1.0×0.5 + 0) = tanh(0.5) ≈ 0.4621. Step 2: pre_2 = 1.0×0.4 + 0.5×0.4621 = 0.6311. h_2 = tanh(0.6311) ≈ 0.5588 (0.559).',
  },
  {
    id: 'adv-attention-weight',
    tier: 'advanced',
    type: 'numeric',
    title: 'Attention Softmax Weight',
    prompt:
      'Decoder state s_0 = [1.0, 0.0]. Encoder states are h_1 = [1.0, 1.0] and h_2 = [0.0, 1.0]. Using dot-product scores e_i = s_0 · h_i, compute the attention weight α_1 = softmax(e)_1 (to 3 decimals).',
    contextCode: 'e_1 = s_0 · h_1 = 1.0,  e_2 = s_0 · h_2 = 0.0',
    correctNumeric: Number((Math.exp(1) / (Math.exp(1) + 1)).toFixed(3)),
    tolerance: 0.015,
    baseXp: 100,
    explanation:
      'Dot products: e_1 = 1×1 + 0×1 = 1.0, e_2 = 1×0 + 0×1 = 0.0. Softmax: α_1 = e^1 / (e^1 + e^0) = 2.7183 / 3.7183 ≈ 0.731.',
  },
  {
    id: 'adv-arch-compare',
    tier: 'advanced',
    type: 'mcq',
    title: 'Compare Seq2Seq vs Attention',
    prompt:
      'Why does BLEU/translation quality degrade sharply on 40-word sentences in a basic Seq2Seq model compared to an Attention-based Seq2Seq model?',
    options: [
      'A single fixed-size context vector c = h_T forms an information bottleneck where early token signals decay',
      'Attention removes all hidden states from the encoder completely',
      'Basic Seq2Seq cannot use tanh activations on long sentences',
      'Attention increases the vocabulary size exponentially',
    ],
    correctIndex: 0,
    baseXp: 85,
    explanation:
      'Without attention, the encoder must compress every word into one fixed-dimension vector h_T. Recurrent squashing causes earlier words to attenuate. Attention lets the decoder query all encoder states h_1...h_T dynamically at each output step.',
  },
  {
    id: 'adv-debug-calc',
    tier: 'advanced',
    type: 'mcq',
    title: 'Debug Incorrect RNN Calculation',
    prompt:
      'A student computed h_1 for W_xh=0.5, x_1=2.0, W_hh=0.5, h_0=0.4, b_h=-0.2 as follows:\nStep A: W_xh*x_1 = 1.0\nStep B: W_hh*h_0 = 0.2\nStep C: pre = 1.0 + 0.2 - 0.2 = 1.0\nStep D: h_1 = 1.0 (since tanh is linear)\nWhich step contains the bug?',
    options: [
      'Step D: tanh(1.0) ≈ 0.762, not 1.0 — tanh is nonlinear and squashes values to (-1, 1)',
      'Step A: 0.5 * 2.0 should be 2.5',
      'Step B: h_0 is never multiplied by W_hh',
      'Step C: bias b_h must be multiplied by x_1',
    ],
    correctIndex: 0,
    baseXp: 90,
    explanation:
      'Steps A, B, and C are arithmetically accurate (1.0 + 0.2 - 0.2 = 1.0). The bug is in Step D: tanh is nonlinear, and tanh(1.0) = (e^1 - e^-1)/(e^1 + e^-1) ≈ 0.7616.',
  },
];
