import { computeSoftmax, roundTo } from '../engine/rnnMath';

export interface NumericalProblem {
  id: string;
  level: number; // 1 to 7 progressive difficulty
  topic: string;
  title: string;
  scenario: string;
  givens: { label: string; symbol: string; value: string }[];
  formulaOptions: string[];
  correctFormulaIndex: number;
  questionText: string;
  correctAnswer: number;
  tolerance: number;
  unitHint: string;
  xpReward: number;
  steps: string[];
}

function pick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length];
}

export function generateNumericalProblem(level: number, variantSeed = 0): NumericalProblem {
  const s = variantSeed;

  switch (level) {
    case 1: {
      // Single-step RNN hidden-state calculation
      const wxh = pick([0.6, 0.8, 0.5, 0.9], s);
      const x1 = pick([0.5, 1.0, 0.4, 0.8], s + 1);
      const whh = pick([0.4, 0.3, 0.5, -0.2], s + 2);
      const h0 = pick([0.2, 0.5, 0.0, 0.4], s + 3);
      const bh = pick([0.1, -0.1, 0.05, 0.2], s + 4);
      const term1 = roundTo(wxh * x1, 4);
      const term2 = roundTo(whh * h0, 4);
      const pre = roundTo(term1 + term2 + bh, 4);
      const h1 = roundTo(Math.tanh(pre), 4);

      return {
        id: `num-1-${s}`,
        level: 1,
        topic: 'RNN Hidden-State Calculation',
        title: 'Compute Single-Step Hidden State h₁',
        scenario: 'An Encoder RNN cell receives the first token embedding x₁ and initial state h₀.',
        givens: [
          { label: 'Input Weight', symbol: 'W_xh', value: `${wxh}` },
          { label: 'Token Input Signal', symbol: 'x₁', value: `${x1}` },
          { label: 'Recurrent Weight', symbol: 'W_hh', value: `${whh}` },
          { label: 'Previous Hidden State', symbol: 'h₀', value: `${h0}` },
          { label: 'Hidden Bias', symbol: 'b_h', value: `${bh}` },
        ],
        formulaOptions: [
          'h₁ = tanh(W_xh · x₁ + W_hh · h₀ + b_h)',
          'h₁ = softmax(W_xh · x₁ + b_h)',
          'h₁ = W_hy · h₀ + b_y',
          'h₁ = W_xh · h₀ + W_hh · x₁',
        ],
        correctFormulaIndex: 0,
        questionText: 'Calculate the updated hidden state h₁ (round to 3 decimal places):',
        correctAnswer: roundTo(h1, 3),
        tolerance: 0.015,
        unitHint: 'Value in (-1, 1)',
        xpReward: 45,
        steps: [
          `1. Multiply input weight by input: W_xh · x₁ = ${wxh} × ${x1} = ${term1}`,
          `2. Multiply recurrent weight by previous state: W_hh · h₀ = ${whh} × ${h0} = ${term2}`,
          `3. Add bias b_h: pre = ${term1} + ${term2} + (${bh}) = ${pre}`,
          `4. Apply tanh nonlinearity: h₁ = tanh(${pre}) = ${roundTo(h1, 3)}`,
        ],
      };
    }

    case 2: {
      // Multi-timestep RNN calculation
      const wxh = pick([0.7, 0.5, 0.8], s);
      const whh = pick([0.5, 0.4, 0.6], s + 1);
      const x1 = pick([0.6, 0.4, 0.8], s + 2);
      const x2 = pick([0.4, 0.9, 0.5], s + 3);
      const h0 = 0;
      const pre1 = roundTo(wxh * x1 + whh * h0, 4);
      const h1 = roundTo(Math.tanh(pre1), 4);
      const termX2 = roundTo(wxh * x2, 4);
      const termH1 = roundTo(whh * h1, 4);
      const pre2 = roundTo(termX2 + termH1, 4);
      const h2 = roundTo(Math.tanh(pre2), 4);

      return {
        id: `num-2-${s}`,
        level: 2,
        topic: 'Multiple Time-Step Calculations',
        title: 'Propagate Through Two Sequence Steps (h₁ → h₂)',
        scenario: 'Process a 2-token sequence (x₁, x₂) through the same shared RNN cell with b_h = 0.',
        givens: [
          { label: 'Input Weight', symbol: 'W_xh', value: `${wxh}` },
          { label: 'Recurrent Weight', symbol: 'W_hh', value: `${whh}` },
          { label: 'Initial Hidden State', symbol: 'h₀', value: '0' },
          { label: 'First Token Value', symbol: 'x₁', value: `${x1}` },
          { label: 'Second Token Value', symbol: 'x₂', value: `${x2}` },
        ],
        formulaOptions: [
          'h₁ = tanh(W_xh·x₁ + W_hh·h₀);  h₂ = tanh(W_xh·x₂ + W_hh·h₁)',
          'h₂ = tanh(W_xh·(x₁ + x₂))',
          'h₂ = W_hh · x₂ + h₀',
          'h₂ = softmax(x₁ + x₂)',
        ],
        correctFormulaIndex: 0,
        questionText: 'Compute the final hidden state h₂ after both tokens (round to 3 decimals):',
        correctAnswer: roundTo(h2, 3),
        tolerance: 0.015,
        unitHint: 'Value in (-1, 1)',
        xpReward: 60,
        steps: [
          `1. Step t=1: pre₁ = ${wxh}×${x1} + ${whh}×0 = ${pre1}`,
          `2. h₁ = tanh(${pre1}) = ${h1}`,
          `3. Step t=2: pre₂ = (${wxh}×${x2}) + (${whh}×${h1}) = ${termX2} + ${termH1} = ${pre2}`,
          `4. h₂ = tanh(${pre2}) = ${roundTo(h2, 3)}`,
        ],
      };
    }

    case 3: {
      // Encoder output projection y_t
      const h1 = pick([0.6, 0.5, 0.7], s);
      const h2 = pick([-0.3, 0.4, -0.2], s + 1);
      const w1 = pick([1.2, 1.5, 0.8], s + 2);
      const w2 = pick([0.5, -0.4, 1.0], s + 3);
      const by = pick([0.1, -0.2, 0.15], s + 4);
      const dotVal = roundTo(w1 * h1 + w2 * h2, 4);
      const y = roundTo(dotVal + by, 4);

      return {
        id: `num-3-${s}`,
        level: 3,
        topic: 'Encoder Output Calculation',
        title: 'Project 2D Hidden State to Output Score y_t',
        scenario: 'Given a 2D encoder hidden state h_t = [h₁, h₂], compute the linear output projection y_t.',
        givens: [
          { label: 'Hidden State Vector', symbol: 'h_t', value: `[${h1}, ${h2}]` },
          { label: 'Output Weight Row', symbol: 'W_hy', value: `[${w1}, ${w2}]` },
          { label: 'Output Bias', symbol: 'b_y', value: `${by}` },
        ],
        formulaOptions: [
          'y_t = W_hy · h_t + b_y = (W_hy[0]·h_t[0] + W_hy[1]·h_t[1]) + b_y',
          'y_t = tanh(W_hy + h_t)',
          'y_t = (W_hy[0] + W_hy[1]) · b_y',
          'y_t = h_t[0] · h_t[1] + b_y',
        ],
        correctFormulaIndex: 0,
        questionText: 'What is the output value y_t?',
        correctAnswer: roundTo(y, 3),
        tolerance: 0.015,
        unitHint: 'Scalar real number',
        xpReward: 65,
        steps: [
          `1. Compute dot product W_hy · h_t = (${w1} × ${h1}) + (${w2} × ${h2}) = ${roundTo(w1 * h1, 4)} + (${roundTo(w2 * h2, 4)}) = ${dotVal}`,
          `2. Add output bias b_y: y_t = ${dotVal} + (${by}) = ${roundTo(y, 3)}`,
        ],
      };
    }

    case 4: {
      // Context vector magnitude (L2 norm)
      const c1 = pick([0.6, 0.8, 0.3], s);
      const c2 = pick([0.8, -0.6, 0.4], s + 1);
      const c3 = pick([0.0, 0.5, 0.5], s + 2);
      const sqSum = roundTo(c1 * c1 + c2 * c2 + c3 * c3, 4);
      const norm = roundTo(Math.sqrt(sqSum), 4);

      return {
        id: `num-4-${s}`,
        level: 4,
        topic: 'Context-Vector Analysis',
        title: 'Measure Context Vector Signal Strength (L2 Norm)',
        scenario:
          'After reading all input tokens, the encoder emits final hidden state c = h_T into the decoder. Measure its Euclidean magnitude ||c||₂.',
        givens: [
          { label: 'Final Context Vector', symbol: 'c = h_T', value: `[${c1}, ${c2}, ${c3}]` },
        ],
        formulaOptions: [
          '||c||₂ = sqrt(c₁² + c₂² + c₃²)',
          '||c||₂ = c₁ + c₂ + c₃',
          '||c||₂ = tanh(c₁ · c₂ · c₃)',
          '||c||₂ = max(c₁, c₂, c₃)',
        ],
        correctFormulaIndex: 0,
        questionText: 'Calculate the L2 norm ||c||₂ (round to 3 decimals):',
        correctAnswer: roundTo(norm, 3),
        tolerance: 0.015,
        unitHint: 'Non-negative scalar',
        xpReward: 70,
        steps: [
          `1. Square each component: ${c1}² = ${roundTo(c1 * c1, 4)}, ${c2}² = ${roundTo(c2 * c2, 4)}, ${c3}² = ${roundTo(c3 * c3, 4)}`,
          `2. Sum squares: ${sqSum}`,
          `3. Take square root: sqrt(${sqSum}) = ${roundTo(norm, 3)}`,
        ],
      };
    }

    case 5: {
      // Decoder step calculation with context injection
      const x = pick([1.0, 0.5, 0.8], s);
      const sPrev = pick([0.4, 0.6, -0.2], s + 1);
      const c = pick([0.5, 0.7, 0.3], s + 2);
      const wxh = 0.5;
      const whh = 0.4;
      const wch = 0.3;
      const bh = 0.05;
      const pre = roundTo(wxh * x + whh * sPrev + wch * c + bh, 4);
      const sCurr = roundTo(Math.tanh(pre), 4);

      return {
        id: `num-5-${s}`,
        level: 5,
        topic: 'Decoder State Calculation',
        title: 'Compute Decoder Hidden State s_t with Context c',
        scenario:
          'A decoder cell combines previous output token x_t, previous decoder state s_(t-1), and the encoder context vector c.',
        givens: [
          { label: 'Prev Token Signal', symbol: 'x_t', value: `${x}` },
          { label: 'Prev Decoder State', symbol: 's_(t-1)', value: `${sPrev}` },
          { label: 'Encoder Context Vector', symbol: 'c', value: `${c}` },
          { label: 'Weights', symbol: 'W_xh, W_hh, W_ch', value: `${wxh}, ${whh}, ${wch}` },
          { label: 'Bias', symbol: 'b_h', value: `${bh}` },
        ],
        formulaOptions: [
          's_t = tanh(W_xh·x_t + W_hh·s_(t-1) + W_ch·c + b_h)',
          's_t = tanh(W_xh·x_t) - c',
          's_t = softmax(s_(t-1) + c)',
          's_t = W_xh · W_hh · W_ch',
        ],
        correctFormulaIndex: 0,
        questionText: 'Compute the updated decoder state s_t (round to 3 decimals):',
        correctAnswer: roundTo(sCurr, 3),
        tolerance: 0.015,
        unitHint: 'Value in (-1, 1)',
        xpReward: 80,
        steps: [
          `1. Input contribution: ${wxh} × ${x} = ${roundTo(wxh * x, 4)}`,
          `2. Recurrent contribution: ${whh} × ${sPrev} = ${roundTo(whh * sPrev, 4)}`,
          `3. Context contribution: ${wch} × ${c} = ${roundTo(wch * c, 4)}`,
          `4. Sum + bias: ${pre}`,
          `5. Apply tanh(${pre}) = ${roundTo(sCurr, 3)}`,
        ],
      };
    }

    case 6: {
      // Softmax probability calculation
      const z0 = pick([2.0, 1.5, 2.4], s);
      const z1 = pick([1.0, 0.5, 1.2], s + 1);
      const z2 = pick([0.0, -0.5, 0.4], s + 2);
      const sm = computeSoftmax([z0, z1, z2]);
      const p0 = roundTo(sm.probs[0], 3);

      return {
        id: `num-6-${s}`,
        level: 6,
        topic: 'Softmax Output Probabilities',
        title: 'Convert Decoder Logits into Token Probabilities',
        scenario:
          'The decoder output projection produces logits z = [z_Yo, z_amo, z_IA] across a 3-word vocabulary.',
        givens: [
          { label: 'Logit for "Yo"', symbol: 'z₁', value: `${z0}` },
          { label: 'Logit for "amo"', symbol: 'z₂', value: `${z1}` },
          { label: 'Logit for "IA"', symbol: 'z₃', value: `${z2}` },
        ],
        formulaOptions: [
          'P(token_1) = exp(z₁) / (exp(z₁) + exp(z₂) + exp(z₃))',
          'P(token_1) = z₁ / (z₁ + z₂ + z₃)',
          'P(token_1) = tanh(z₁)',
          'P(token_1) = z₁ / max(z)',
        ],
        correctFormulaIndex: 0,
        questionText: 'Compute the probability P("Yo") using Softmax (round to 3 decimals):',
        correctAnswer: p0,
        tolerance: 0.015,
        unitHint: 'Probability in (0, 1)',
        xpReward: 90,
        steps: [
          `1. Exponentiate logits: e^${z0}=${roundTo(Math.exp(z0), 4)}, e^${z1}=${roundTo(Math.exp(z1), 4)}, e^${z2}=${roundTo(Math.exp(z2), 4)}`,
          `2. Sum exponentials: Z = ${roundTo(Math.exp(z0) + Math.exp(z1) + Math.exp(z2), 4)}`,
          `3. Divide e^${z0} by Z: P("Yo") = ${p0}`,
        ],
      };
    }

    default: {
      // Level 7: Attention weighted context component
      const s0 = [1.0, 0.0];
      const h1 = pick([[1.0, 0.5], [1.2, 0.0], [0.8, 0.2]], s);
      const h2 = pick([[0.0, 1.0], [0.2, 0.9], [-0.2, 1.0]], s + 1);
      const e1 = roundTo(s0[0] * h1[0] + s0[1] * h1[1], 4);
      const e2 = roundTo(s0[0] * h2[0] + s0[1] * h2[1], 4);
      const sm = computeSoftmax([e1, e2]);
      const a1 = sm.probs[0];
      const a2 = sm.probs[1];
      const cDim0 = roundTo(a1 * h1[0] + a2 * h2[0], 3);

      return {
        id: `num-7-${s}`,
        level: 7,
        topic: 'Attention Mechanism Calculations',
        title: 'Compute Attention-Weighted Context Component c_t[0]',
        scenario:
          'Compute dot-product attention weights α₁, α₂ from decoder query s₀ and encoder states h₁, h₂, then compute the first coordinate of c_t.',
        givens: [
          { label: 'Decoder State', symbol: 's₀', value: `[${s0[0]}, ${s0[1]}]` },
          { label: 'Encoder State 1', symbol: 'h₁', value: `[${h1[0]}, ${h1[1]}]` },
          { label: 'Encoder State 2', symbol: 'h₂', value: `[${h2[0]}, ${h2[1]}]` },
        ],
        formulaOptions: [
          'e_i = s₀·h_i;  α = softmax(e);  c_t[0] = α₁·h₁[0] + α₂·h₂[0]',
          'c_t[0] = h₁[0] + h₂[0]',
          'c_t[0] = tanh(s₀[0] · h₂[1])',
          'c_t[0] = max(e₁, e₂)',
        ],
        correctFormulaIndex: 0,
        questionText: 'Compute c_t[0] (first element of the weighted context vector, to 3 decimals):',
        correctAnswer: cDim0,
        tolerance: 0.02,
        unitHint: 'Weighted sum component',
        xpReward: 110,
        steps: [
          `1. Attention scores: e₁ = s₀·h₁ = ${e1},  e₂ = s₀·h₂ = ${e2}`,
          `2. Softmax weights: α₁ = ${roundTo(a1, 4)},  α₂ = ${roundTo(a2, 4)}`,
          `3. Weighted context coord 0: c_t[0] = (${roundTo(a1, 4)}×${h1[0]}) + (${roundTo(a2, 4)}×${h2[0]}) = ${cDim0}`,
        ],
      };
    }
  }
}
