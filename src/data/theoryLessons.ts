export interface TheoryLesson {
  id: string;
  title: string;
  subtitle: string;
  diagramType:
    | 'rnn-loop'
    | 'seq-order'
    | 'vanishing-grad'
    | 'encoder'
    | 'decoder'
    | 'context'
    | 'teacher-forcing'
    | 'autoregressive'
    | 'applications'
    | 'attention'
    | 'compare';
  explanation: string[];
  realWorldExample: string;
  equations: { label: string; math: string }[];
  miniChallenge: {
    question: string;
    options: string[];
    correctIndex: number;
    feedback: string;
  };
}

export const THEORY_LESSONS: TheoryLesson[] = [
  {
    id: 'what-is-rnn',
    title: '1. What is an RNN?',
    subtitle: 'Recurrent Neural Networks with feedback memory across time',
    diagramType: 'rnn-loop',
    explanation: [
      'A standard feedforward network processes each input independently with zero memory of what came before. A Recurrent Neural Network (RNN) adds a feedback loop so the hidden state h_t depends on both the current input x_t and the previous hidden state h_(t-1).',
      'When unrolled across time steps t = 1, 2, ..., T, the same shared weight matrices (W_xh, W_hh, b_h) are reused at every step, allowing the model to process variable-length sequences.',
    ],
    realWorldExample:
      'Autocompleting the next word on your smartphone keyboard: knowing you typed "artificial" increases the probability of "intelligence".',
    equations: [
      { label: 'Hidden State Update', math: 'h_t = tanh(W_xh · x_t + W_hh · h_(t-1) + b_h)' },
      { label: 'Output Projection', math: 'y_t = W_hy · h_t + b_y' },
    ],
    miniChallenge: {
      question: 'Why does an RNN share the same W_xh and W_hh weights across every time step?',
      options: [
        'So it can generalize across sequence positions and handle variable lengths',
        'Because matrices cannot hold floating-point numbers',
        'To ensure every word produces the exact same hidden state',
      ],
      correctIndex: 0,
      feedback: 'Weight sharing across time lets the RNN apply the same transition rule regardless of sequence length.',
    },
  },
  {
    id: 'why-sequential',
    title: '2. Why Sequential Data Needs Special Architectures',
    subtitle: 'Order, context, and variable length break fixed-input MLPs',
    diagramType: 'seq-order',
    explanation: [
      'In language, audio, DNA, and stock trajectories, meaning changes drastically when order is scrambled: "Dog bites man" is completely different from "Man bites dog".',
      'Fixed-size MLPs require a rigid input dimension and cannot natively track long-range dependencies or handle sentences ranging from 3 words to 50 words.',
    ],
    realWorldExample:
      'Sentiment analysis on movie reviews: "not bad at all" contains "bad", yet sequential context flips the overall meaning to positive.',
    equations: [
      { label: 'Sequential Dependency', math: 'P(x_1, ..., x_T) = ∏ P(x_t | x_1, ..., x_(t-1))' },
    ],
    miniChallenge: {
      question: 'Which property makes sequential data ill-suited for a standard fixed-width MLP?',
      options: [
        'Variable sequence lengths and order-dependent meaning',
        'Numbers cannot be added in a feedforward layer',
        'MLPs only work on RGB images',
      ],
      correctIndex: 0,
      feedback: 'Correct! Sequences vary in length and rely critically on relative token order.',
    },
  },
  {
    id: 'vanishing-gradient',
    title: '3. Vanishing Gradient Problem',
    subtitle: 'Why basic RNNs forget distant tokens during backpropagation through time',
    diagramType: 'vanishing-grad',
    explanation: [
      'During Backpropagation Through Time (BPTT), gradients flow backward through repeated multiplications by W_hh and tanh derivatives (which are ≤ 1).',
      'If the dominant eigenvalue or derivative product is < 1, gradients shrink exponentially across many steps (e.g. 0.5^20 ≈ 0.000001), preventing early tokens from updating weights effectively. Conversely, > 1 causes exploding gradients.',
    ],
    realWorldExample:
      'In "The clouds, which drifted lazily over the distant valley all afternoon, were dark", a vanilla RNN struggles to connect "clouds" to "were".',
    equations: [
      { label: 'Chain Rule Across Time', math: '∂h_T / ∂h_1 = ∏_(t=2..T) diag(1 - h_t²) · W_hh' },
    ],
    miniChallenge: {
      question: 'If each time step multiplies the backward gradient by 0.6, roughly what remains after 10 steps?',
      options: ['0.6^10 ≈ 0.006 (nearly vanished)', '6.0 (amplified)', '0.6 (unchanged)'],
      correctIndex: 0,
      feedback: 'Repeated multiplication by values below 1 causes exponential decay — the core vanishing gradient issue.',
    },
  },
  {
    id: 'encoder-arch',
    title: '4. Encoder Architecture',
    subtitle: 'Reading and compressing the source sequence step-by-step',
    diagramType: 'encoder',
    explanation: [
      'The Encoder is an RNN (or LSTM/GRU) that consumes the source tokens x_1, x_2, ..., x_T sequentially.',
      'At each step, it merges the current token embedding with the running summary h_(t-1). Often, intermediate encoder outputs are discarded in basic Seq2Seq, keeping only h_T—or all h_1...h_T are retained when Attention is used.',
    ],
    realWorldExample:
      'Reading an entire English question "What is the capital of France?" before starting to formulate the French answer.',
    equations: [
      { label: 'Encoder Recurrence', math: 'h_t = f_enc(h_(t-1), x_t)  for t = 1..T' },
    ],
    miniChallenge: {
      question: 'What is the primary output of a basic fixed-context Encoder?',
      options: [
        'Its final hidden state h_T summarizing the source sequence',
        'A random sample from the target vocabulary',
        'The softmax loss of the <SOS> token',
      ],
      correctIndex: 0,
      feedback: 'Exactly! The final hidden state h_T acts as the summary representation passed to the decoder.',
    },
  },
  {
    id: 'decoder-arch',
    title: '5. Decoder Architecture',
    subtitle: 'Generating target sequences one token at a time',
    diagramType: 'decoder',
    explanation: [
      'The Decoder is a conditional language-model RNN initialized from the encoder’s summary (s_0 = c). It begins with a special start-of-sequence token <SOS>.',
      'At each decoding step t, it updates its hidden state s_t, projects to vocabulary logits W_hy·s_t + b_y, applies Softmax to get token probabilities, and emits tokens until <EOS> (End of Sequence) is reached.',
    ],
    realWorldExample:
      'Generating "Yo", then "amo", then "IA", then "<EOS>" sequentially after reading "I love AI".',
    equations: [
      { label: 'Decoder State', math: 's_t = tanh(W_xh·y_(t-1) + W_hh·s_(t-1) + W_ch·c + b_h)' },
      { label: 'Token Probabilities', math: 'P(y_t | y_<t, c) = softmax(W_hy · s_t + b_y)' },
    ],
    miniChallenge: {
      question: 'Which special token signals the Decoder to stop generating further words?',
      options: ['<EOS> (End of Sequence)', '<SOS> (Start of Sequence)', '<PAD>'],
      correctIndex: 0,
      feedback: '<EOS> tells the autoregressive loop that the generated sequence is complete.',
    },
  },
  {
    id: 'context-vector',
    title: '6. Context Vector',
    subtitle: 'The informational bridge—and bottleneck—between Encoder and Decoder',
    diagramType: 'context',
    explanation: [
      'In basic Seq2Seq, the final encoder hidden state c = h_T is called the Context Vector. It bridges two distinct sequence lengths (e.g., 5 English words → 3 Spanish words).',
      'Because c has a fixed dimension (say 256 or 512 floats), squeezing a 60-word paragraph into the same vector size as a 3-word phrase creates an information bottleneck.',
    ],
    realWorldExample:
      'Trying to summarize either a single tweet or an entire novel onto a single sticky note of fixed size before translating it.',
    equations: [
      { label: 'Bridge Definition', math: 'c = h_T,   s_0 = c' },
    ],
    miniChallenge: {
      question: 'Why does a fixed-size context vector struggle on very long input sentences?',
      options: [
        'It must compress arbitrary amounts of information into a constant-size vector',
        'It grows infinitely in memory on every word',
        'It cannot hold negative numbers',
      ],
      correctIndex: 0,
      feedback: 'A constant-dimensional vector cannot losslessly retain arbitrarily long sequence details.',
    },
  },
  {
    id: 'teacher-forcing',
    title: '7. Teacher Forcing',
    subtitle: 'Stabilizing training by feeding ground-truth targets',
    diagramType: 'teacher-forcing',
    explanation: [
      'Early in training, a decoder’s predictions are noisy. If step 1 predicts a wrong word and step 2 receives that wrong word as input, errors cascade exponentially.',
      'Teacher Forcing solves this during training by feeding the true ground-truth token y*_(t-1) into step t instead of the model’s own noisy prediction ŷ_(t-1).',
    ],
    realWorldExample:
      'A music coach letting a student play each bar from the correct sheet music measure rather than improvising off a wrong note in bar 1.',
    equations: [
      { label: 'Training Input Rule', math: 'x_dec,t = y*_(t-1)  (ground truth token)' },
    ],
    miniChallenge: {
      question: 'What is the main risk of relying 100% on Teacher Forcing without exposure to model errors?',
      options: [
        'Exposure bias: at test time the model must use its own predictions without ground truth',
        'The encoder stops reading input tokens',
        'Softmax probabilities stop summing to 1',
      ],
      correctIndex: 0,
      feedback: 'Spot on! Exposure bias occurs when training distribution (ground truth) differs from inference distribution (model predictions).',
    },
  },
  {
    id: 'autoregressive-decoding',
    title: '8. Autoregressive Decoding',
    subtitle: 'Inference-time generation where outputs feed back as inputs',
    diagramType: 'autoregressive',
    explanation: [
      'At test/inference time, we do not have the ground-truth answer! The decoder operates autoregressively: the token predicted (or sampled) at step t becomes the input token at step t+1.',
      'Decoding strategies include Greedy Search (pick argmax every step), Beam Search (track top-K partial sequences), and Temperature Sampling.',
    ],
    realWorldExample:
      'Chatbots and translators generating one token after another in real time, each conditioned on all tokens emitted so far.',
    equations: [
      { label: 'Inference Loop', math: 'ŷ_t = argmax_v P(v | ŷ_(t-1), s_(t-1), c)' },
    ],
    miniChallenge: {
      question: 'In autoregressive decoding, what happens if step 1 predicts an inaccurate token?',
      options: [
        'It feeds into step 2 and can shift all subsequent predictions',
        'It is automatically corrected by ground truth labels',
        'It is ignored by the decoder state s_2',
      ],
      correctIndex: 0,
      feedback: 'Because ŷ_1 becomes x_dec,2, errors can compound—try this live in our Decoder Lab!',
    },
  },
  {
    id: 'seq2seq-apps',
    title: '9. Seq2Seq Applications',
    subtitle: 'Where sequence-to-sequence models power real systems',
    diagramType: 'applications',
    explanation: [
      'Whenever an input sequence maps to an output sequence of potentially different length or structure, Seq2Seq architectures apply.',
      'Major domains include Machine Translation, Abstractive Text Summarization, Speech-to-Text Recognition, Code Generation, and Conversational Question Answering.',
    ],
    realWorldExample:
      'Summarizing a 500-word news article into a 25-word headline, or converting spoken audio frames into written transcripts.',
    equations: [
      { label: 'General Mapping', math: '(x_1, ..., x_T)  ↦  (y_1, ..., y_T\')   with T ≠ T\' allowed' },
    ],
    miniChallenge: {
      question: 'Which task is a classic Seq2Seq problem where input length and output length differ?',
      options: [
        'Abstractive document summarization',
        'Predicting a single binary spam/not-spam label',
        'Sorting an array of integers of fixed length 4',
      ],
      correctIndex: 0,
      feedback: 'Summarization maps a long document sequence to a much shorter summary sequence.',
    },
  },
  {
    id: 'attention-mech',
    title: '10. Attention Mechanism',
    subtitle: 'Dynamically focusing on relevant encoder states at every step',
    diagramType: 'attention',
    explanation: [
      'Instead of relying solely on h_T, Attention stores ALL encoder hidden states (h_1, ..., h_T). At each decoder step t, the decoder compares its state s_(t-1) against every encoder state h_i to compute an alignment score e_(t,i).',
      'Softmax turns those scores into normalized attention weights α_(t,i) summing to 1. Multiplying each encoder state by its weight yields a dynamic, step-specific context vector c_t.',
    ],
    realWorldExample:
      'When translating "The cat is sleeping" → "El gato está durmiendo", while generating "gato", attention peaks sharply on the encoder state for "cat".',
    equations: [
      { label: 'Alignment Score (Dot)', math: 'e_(t,i) = s_(t-1)^T · h_i' },
      { label: 'Attention Weights', math: 'α_(t,i) = softmax(e_t)_i' },
      { label: 'Dynamic Context', math: 'c_t = ∑_i α_(t,i) · h_i' },
    ],
    miniChallenge: {
      question: 'What must the attention weights α_(t,1) ... α_(t,T) sum to at any single decoding step t?',
      options: ['1.0 (because they come from Softmax)', '0.0', 'T (the encoder length)'],
      correctIndex: 0,
      feedback: 'Softmax normalizes the alignment scores into a valid probability distribution summing to 1.',
    },
  },
  {
    id: 'basic-vs-attention',
    title: '11. Basic Seq2Seq vs Attention-Based Seq2Seq',
    subtitle: 'Architectural trade-offs, interpretability, and long-sequence fidelity',
    diagramType: 'compare',
    explanation: [
      'Basic Seq2Seq uses a static context vector c = h_T throughout decoding—simpler and lower memory, but suffers severe degradation on longer sequences.',
      'Attention-based Seq2Seq computes a fresh context vector c_t at every decoder step, creating direct gradient highways back to every source word and providing interpretable alignment heatmaps.',
    ],
    realWorldExample:
      'Modern neural translation and Transformers evolved directly from Attention’s insight: direct content-based lookup beats fixed bottleneck compression.',
    equations: [
      { label: 'Basic Seq2Seq', math: 's_t = Dec(s_(t-1), y_(t-1), h_T)   [static c]' },
      { label: 'Attention Seq2Seq', math: 's_t = Dec(s_(t-1), y_(t-1), c_t)   [dynamic c_t]' },
    ],
    miniChallenge: {
      question: 'Besides higher accuracy on long sequences, what bonus benefit does Attention provide?',
      options: [
        'Interpretability: attention weights reveal which input tokens influenced each output token',
        'It eliminates the need for any matrix multiplications',
        'It forces input and output lengths to be identical',
      ],
      correctIndex: 0,
      feedback: 'Visualizing the α_(t,i) attention matrix lets researchers inspect token-to-token alignment directly.',
    },
  },
];
