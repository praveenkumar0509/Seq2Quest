import React from 'react';
import { formatNum, Vector } from '../engine/rnnMath';

export const LabCard: React.FC<{
  title?: string;
  subtitle?: string;
  badge?: string;
  accent?: 'cyan' | 'blue' | 'purple' | 'emerald' | 'amber';
  rightSlot?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, badge, accent = 'cyan', rightSlot, className = '', children }) => {
  const borderMap = {
    cyan: 'border-cyan-500/25 hover:border-cyan-400/40',
    blue: 'border-blue-500/25 hover:border-blue-400/40',
    purple: 'border-purple-500/25 hover:border-purple-400/40',
    emerald: 'border-emerald-500/25 hover:border-emerald-400/40',
    amber: 'border-amber-500/25 hover:border-amber-400/40',
  };

  const badgeMap = {
    cyan: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    blue: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    purple: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    amber: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  };

  return (
    <div
      className={`rounded-2xl border bg-[#0b1222]/90 backdrop-blur-md p-5 shadow-xl shadow-black/30 transition-colors ${borderMap[accent]} ${className}`}
    >
      {(title || badge || rightSlot) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {badge && (
              <span
                className={`mb-1.5 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${badgeMap[accent]}`}
              >
                {badge}
              </span>
            )}
            {title && <h3 className="text-lg font-semibold text-white">{title}</h3>}
            {subtitle && <p className="mt-0.5 text-sm text-slate-400">{subtitle}</p>}
          </div>
          {rightSlot}
        </div>
      )}
      {children}
    </div>
  );
};

export const VectorDisplay: React.FC<{
  label: string;
  vector: Vector;
  color?: 'cyan' | 'blue' | 'purple' | 'emerald' | 'slate';
  decimals?: number;
}> = ({ label, vector, color = 'cyan', decimals = 3 }) => {
  const colorStyles = {
    cyan: 'border-cyan-500/30 bg-cyan-950/30 text-cyan-200',
    blue: 'border-blue-500/30 bg-blue-950/30 text-blue-200',
    purple: 'border-purple-500/30 bg-purple-950/30 text-purple-200',
    emerald: 'border-emerald-500/30 bg-emerald-950/30 text-emerald-200',
    slate: 'border-slate-700 bg-slate-900/70 text-slate-200',
  };

  return (
    <div className={`rounded-xl border px-3 py-2 ${colorStyles[color]}`}>
      <div className="mb-1 text-[11px] font-medium uppercase tracking-wider opacity-80">{label}</div>
      <div className="flex flex-wrap gap-1.5 font-mono text-xs tabular-nums">
        {vector.map((v, i) => (
          <span key={i} className="rounded bg-black/35 px-1.5 py-0.5">
            {formatNum(v, decimals)}
          </span>
        ))}
      </div>
    </div>
  );
};

export const MatrixEditor: React.FC<{
  label: string;
  matrix: number[][];
  onChange: (next: number[][]) => void;
  step?: number;
}> = ({ label, matrix, onChange, step = 0.1 }) => {
  const updateCell = (r: number, c: number, raw: string) => {
    const val = parseFloat(raw);
    const next = matrix.map((row, ri) =>
      row.map((cell, ci) => (ri === r && ci === c ? (Number.isNaN(val) ? 0 : val) : cell))
    );
    onChange(next);
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-[#070c18] p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-mono text-xs font-semibold text-cyan-300">{label}</span>
        <span className="text-[10px] text-slate-500">
          {matrix.length}×{matrix[0]?.length ?? 0}
        </span>
      </div>
      <div className="space-y-1.5 overflow-x-auto">
        {matrix.map((row, r) => (
          <div key={r} className="flex gap-1.5">
            {row.map((val, c) => (
              <input
                key={c}
                type="number"
                step={step}
                value={Number.isFinite(val) ? val : 0}
                onChange={(e) => updateCell(r, c, e.target.value)}
                className="w-16 rounded-lg border border-slate-700/80 bg-slate-900/90 px-2 py-1 text-center font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export const VectorEditor: React.FC<{
  label: string;
  vector: number[];
  onChange: (next: number[]) => void;
  step?: number;
}> = ({ label, vector, onChange, step = 0.1 }) => {
  const updateIdx = (idx: number, raw: string) => {
    const val = parseFloat(raw);
    onChange(vector.map((v, i) => (i === idx ? (Number.isNaN(val) ? 0 : val) : v)));
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-[#070c18] p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-mono text-xs font-semibold text-purple-300">{label}</span>
        <span className="text-[10px] text-slate-500">dim {vector.length}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {vector.map((val, idx) => (
          <input
            key={idx}
            type="number"
            step={step}
            value={Number.isFinite(val) ? val : 0}
            onChange={(e) => updateIdx(idx, e.target.value)}
            className="w-16 rounded-lg border border-slate-700/80 bg-slate-900/90 px-2 py-1 text-center font-mono text-xs text-slate-100 focus:border-purple-400 focus:outline-none"
          />
        ))}
      </div>
    </div>
  );
};
