import { describe, expect, it } from 'vitest';
import {
  computeSoftmax,
  runAttentionDecoder,
  runDecoder,
  runEncoder,
  roundTo,
} from './rnnMath';
import { TOY_PRESETS, getTokenEmbedding } from './vocab';

describe('RNN Math Engine', () => {
  it('computes exact scalar/1D RNN equations h_t = tanh(W_xh x_t + W_hh h_{t-1} + b_h) and y_t', () => {
    const traces = runEncoder(
      ['I', 'love'],
      [[0.5], [1.0]],
      [0.2],
      {
        W_xh: [[0.8]],
        W_hh: [[0.5]],
        b_h: [0.1],
        W_hy: [[1.2]],
        b_y: [-0.2],
        activation: 'tanh',
      }
    );

    // Step 1: pre = 0.8*0.5 + 0.5*0.2 + 0.1 = 0.4 + 0.1 + 0.1 = 0.6
    // h_1 = tanh(0.6) ≈ 0.53704957
    expect(roundTo(traces[0].preActivation[0], 4)).toBe(0.6);
    expect(roundTo(traces[0].hCurr[0], 4)).toBe(roundTo(Math.tanh(0.6), 4));
    expect(roundTo(traces[0].yRaw[0], 4)).toBe(roundTo(1.2 * Math.tanh(0.6) - 0.2, 4));

    // Step 2: pre = 0.8*1.0 + 0.5*h_1 + 0.1
    const expectedPre2 = 0.8 + 0.5 * traces[0].hCurr[0] + 0.1;
    expect(roundTo(traces[1].preActivation[0], 5)).toBe(roundTo(expectedPre2, 5));
    expect(roundTo(traces[1].hCurr[0], 5)).toBe(roundTo(Math.tanh(expectedPre2), 5));
  });

  it('computes numerically stable softmax summing to 1', () => {
    const sm = computeSoftmax([2.0, 1.0, 0.1]);
    const sum = sm.probs.reduce((a, b) => a + b, 0);
    expect(roundTo(sum, 6)).toBe(1);
    expect(sm.probs[0]).toBeGreaterThan(sm.probs[1]);
    expect(sm.probs[1]).toBeGreaterThan(sm.probs[2]);
  });

  it('aligned toy presets genuinely decode target sequences via matrix math', () => {
    for (const preset of TOY_PRESETS) {
      const encoderTraces = runEncoder(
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

      const context = encoderTraces[encoderTraces.length - 1].hCurr;
      const decTraces = runDecoder(
        preset.targetTokens.length,
        context,
        preset.alignedDecoder.params,
        preset.alignedDecoder.vocab,
        (tok) => getTokenEmbedding(tok, 4),
        {
          teacherForcing: false,
          targetTokens: preset.targetTokens,
        }
      );

      const predicted = decTraces.map((d) => d.predictedToken);
      expect(predicted).toEqual(preset.targetTokens);
    }
  });

  it('computes valid attention weights summing to 1 and weighted context', () => {
    const encStates = [
      [1.0, 0.0],
      [0.0, 1.0],
      [0.5, 0.5],
    ];
    const traces = runAttentionDecoder(
      encStates,
      2,
      {
        W_xh: [
          [0.4, 0.1],
          [0.1, 0.4],
        ],
        W_hh: [
          [0.3, 0.0],
          [0.0, 0.3],
        ],
        W_ch: [
          [0.5, 0.0],
          [0.0, 0.5],
        ],
        b_h: [0, 0],
        W_hy: [
          [1, 0],
          [0, 1],
        ],
        b_y: [0, 0],
        activation: 'tanh',
      },
      ['A', 'B'],
      (tok) => getTokenEmbedding(tok, 2),
      { scoreMethod: 'dot', customS0: [2.0, 0.0] }
    );

    const wSum = traces[0].weights.reduce((a, b) => a + b, 0);
    expect(roundTo(wSum, 5)).toBe(1);
    // Since customS0 = [2, 0], encoder state [1, 0] has highest dot product (2.0)
    expect(traces[0].weights[0]).toBeGreaterThan(traces[0].weights[1]);
    expect(traces[0].weights[0]).toBeGreaterThan(traces[0].weights[2]);
  });
});
