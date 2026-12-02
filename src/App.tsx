import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  BookOpen,
  Calculator,
  Cpu,
  Flame,
  Layers,
  LayoutDashboard,
  Menu,
  Network,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { GameProvider, NavTab, useGame } from './context/GameContext';
import { getLevelInfo } from './data/achievements';
import { DashboardPage } from './pages/DashboardPage';
import { EncoderLabPage } from './pages/EncoderLabPage';
import { ContextVectorLabPage } from './pages/ContextVectorLabPage';
import { DecoderLabPage } from './pages/DecoderLabPage';
import { Seq2SeqSimulatorPage } from './pages/Seq2SeqSimulatorPage';
import { AttentionLabPage } from './pages/AttentionLabPage';
import { ChallengeArenaPage } from './pages/ChallengeArenaPage';
import { NumericalLabPage } from './pages/NumericalLabPage';
import { TheoryPage } from './pages/TheoryPage';
import { AchievementsPage } from './pages/AchievementsPage';

interface NavItem {
  id: NavTab;
  label: string;
  tag?: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'encoder', label: 'Encoder Lab', tag: 'L1', icon: Cpu },
  { id: 'context', label: 'Context Vector Lab', tag: 'L2', icon: Layers },
  { id: 'decoder', label: 'Decoder Lab', tag: 'L3', icon: Zap },
  { id: 'simulator', label: 'Seq2Seq Simulator', tag: 'L4', icon: Network },
  { id: 'attention', label: 'Attention Lab', tag: 'L5', icon: Sparkles },
  { id: 'arena', label: 'Challenge Arena', icon: Swords },
  { id: 'numerical', label: 'Numerical Practice', icon: Calculator },
  { id: 'theory', label: 'Neural Network Theory', icon: BookOpen },
  { id: 'achievements', label: 'Achievements', icon: Award },
];

const AppShell: React.FC = () => {
  const { activeTab, setActiveTab, progress, toasts, dismissToast } = useGame();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const lvl = getLevelInfo(progress.xp);

  const renderPage = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardPage />;
      case 'encoder':
        return <EncoderLabPage />;
      case 'context':
        return <ContextVectorLabPage />;
      case 'decoder':
        return <DecoderLabPage />;
      case 'simulator':
        return <Seq2SeqSimulatorPage />;
      case 'attention':
        return <AttentionLabPage />;
      case 'arena':
        return <ChallengeArenaPage />;
      case 'numerical':
        return <NumericalLabPage />;
      case 'theory':
        return <TheoryPage />;
      case 'achievements':
        return <AchievementsPage />;
    }
  };

  return (
    <div className="min-h-screen bg-[#050811] bg-lab-grid text-slate-100">
      {/* Top HUD Bar (Mobile & Desktop) */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#060a15]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-300 lg:hidden"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <button
              onClick={() => setActiveTab('dashboard')}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 via-blue-600 to-purple-600 shadow-lg shadow-cyan-500/25">
                <Network className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="font-display text-lg font-bold tracking-tight text-white">
                  SEQ2<span className="text-cyan-400">QUEST</span>
                </div>
                <div className="hidden text-[10px] font-medium uppercase tracking-widest text-slate-400 sm:block">
                  Learn the Sequence. Control the Network.
                </div>
              </div>
            </button>
          </div>

          {/* Live Telemetry Pills */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-slate-800 bg-[#0b1222] px-3 py-1.5 text-xs sm:flex">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span className="text-slate-400">Streak</span>
              <span className="font-mono font-bold text-amber-300">{progress.currentStreak}</span>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-950/30 px-3 py-1.5 text-xs">
              <Zap className="h-3.5 w-3.5 text-cyan-400" />
              <span className="font-mono font-bold text-cyan-200">{progress.xp} XP</span>
              <span className="hidden text-slate-400 md:inline">· Lv.{lvl.level}</span>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-800/80 bg-[#060a14]/80 p-4 lg:block">
          <nav className="sticky top-20 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                    isActive
                      ? 'border border-cyan-400/40 bg-gradient-to-r from-cyan-500/20 via-blue-500/15 to-purple-500/15 text-white shadow-md shadow-cyan-500/10'
                      : 'border border-transparent text-slate-400 hover:bg-slate-900/70 hover:text-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 ${isActive ? 'text-cyan-300' : 'text-slate-500'}`} />
                    <span>{item.label}</span>
                  </span>
                  {item.tag && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        isActive
                          ? 'bg-cyan-400/20 text-cyan-200'
                          : 'bg-slate-800/90 text-slate-400'
                      }`}
                    >
                      {item.tag}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Slide-down Navigation */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="fixed inset-x-0 top-[61px] z-40 border-b border-slate-800 bg-[#070b16]/95 p-4 backdrop-blur-xl lg:hidden"
            >
              <div className="grid grid-cols-2 gap-2">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold ${
                        isActive
                          ? 'border-cyan-400/50 bg-cyan-500/20 text-white'
                          : 'border-slate-800 bg-slate-900/70 text-slate-300'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0 text-cyan-400" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content Viewport */}
        <main className="min-w-0 flex-1 p-4 md:p-6 lg:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Floating XP / Achievement Toasts */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40 }}
              onClick={() => dismissToast(t.id)}
              className={`cursor-pointer rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur-md ${
                t.kind === 'achievement'
                  ? 'border-purple-400/50 bg-[#140d28]/95 glow-purple'
                  : 'border-cyan-400/40 bg-[#091529]/95 glow-cyan'
              }`}
            >
              <div className="text-xs font-bold text-white">{t.title}</div>
              <div className="text-[11px] text-slate-300">{t.subtitle}</div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

export function App() {
  return (
    <GameProvider>
      <AppShell />
    </GameProvider>
  );
}

export default App;
