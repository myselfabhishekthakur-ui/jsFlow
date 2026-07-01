'use client';

import { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useExecutionStore } from '@/store/executionStore';
import type { StepType } from '@/types';

const STEP_ICONS: Partial<Record<StepType, string>> = {
  variable_declare: '📦',
  assignment: '✏️',
  loop_init: '🔁',
  loop_condition_true: '✅',
  loop_condition_false: '⛔',
  loop_body: '▶️',
  loop_increment: '⬆️',
  loop_end: '🔚',
  function_declare: '🧩',
  function_call: '📞',
  function_return: '↩️',
  console_log: '🖨️',
  array_create: '📋',
  array_push: '➕',
  array_pop: '➖',
  array_shift: '⬅️',
  array_method: '🔧',
  object_create: '📁',
  if_condition_true: '✅',
  if_condition_false: '⛔',
  program_start: '🚀',
  program_end: '🏁',
  return_stmt: '↩️',
};

const STEP_COLORS: Partial<Record<StepType, string>> = {
  variable_declare: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400',
  assignment: 'border-blue-500/40 bg-blue-500/10 text-blue-400',
  loop_init: 'border-violet-500/40 bg-violet-500/10 text-violet-400',
  loop_condition_true: 'border-violet-500/40 bg-violet-500/10 text-violet-400',
  loop_condition_false: 'border-orange-500/40 bg-orange-500/10 text-orange-400',
  loop_increment: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-400',
  loop_end: 'border-slate-500/40 bg-slate-500/10 text-slate-400',
  function_call: 'border-pink-500/40 bg-pink-500/10 text-pink-400',
  function_declare: 'border-pink-500/40 bg-pink-500/10 text-pink-400',
  function_return: 'border-rose-500/40 bg-rose-500/10 text-rose-400',
  console_log: 'border-teal-500/40 bg-teal-500/10 text-teal-400',
  array_create: 'border-amber-500/40 bg-amber-500/10 text-amber-400',
  array_push: 'border-amber-500/40 bg-amber-500/10 text-amber-400',
  array_pop: 'border-amber-500/40 bg-amber-500/10 text-amber-400',
  array_method: 'border-amber-500/40 bg-amber-500/10 text-amber-400',
  object_create: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-400',
  program_start: 'border-slate-500/40 bg-slate-500/10 text-slate-400',
  program_end: 'border-green-500/40 bg-green-500/10 text-green-400',
};

const DEFAULT_COLOR = 'border-slate-500/40 bg-slate-500/10 text-slate-400';

export function ExecutionTimeline() {
  const { steps, currentStepIndex, goToStep, mode } = useExecutionStore();
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  // Auto-scroll to active step
  useEffect(() => {
    if (activeRef.current && scrollRef.current) {
      activeRef.current.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [currentStepIndex]);

  if (steps.length === 0) return null;

  return (
    <div className="border-t border-border/40 bg-background/60 backdrop-blur-sm">
      <div className="px-4 py-2 flex items-center justify-between">
        <div className="text-xs font-medium text-muted-foreground flex items-center gap-2">
          <span>Execution Timeline</span>
          <span className="text-primary font-mono">{steps.length} steps</span>
        </div>
        {mode === 'explaining' && (
          <div className="text-xs text-primary animate-pulse font-mono">● playing</div>
        )}
      </div>

      <div
        ref={scrollRef}
        className="flex gap-2 overflow-x-auto px-4 pb-3 scrollbar-thin"
        style={{ scrollbarWidth: 'thin' }}
      >
        {steps.map((step, i) => {
          const isActive = i === currentStepIndex;
          const isPast = i < currentStepIndex;
          const color = STEP_COLORS[step.type] ?? DEFAULT_COLOR;
          const icon = STEP_ICONS[step.type] ?? '●';

          return (
            <motion.button
              key={step.id}
              ref={isActive ? activeRef : undefined}
              onClick={() => goToStep(i)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: isPast ? 0.5 : 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.01, 0.3) }}
              whileHover={{ scale: 1.05, opacity: 1 }}
              whileTap={{ scale: 0.95 }}
              className={`relative flex-shrink-0 flex flex-col items-center gap-1 px-3 py-2 rounded-xl border text-xs font-mono transition-all cursor-pointer min-w-[80px] max-w-[110px] ${
                isActive
                  ? `${color} ring-2 ring-primary/50 shadow-lg shadow-primary/20 active-step-ring`
                  : isPast
                  ? `${color} opacity-50`
                  : 'border-border/30 bg-background/40 hover:border-border/60'
              }`}
            >
              {/* Step number */}
              <div className={`absolute -top-2 left-1/2 -translate-x-1/2 text-[9px] font-mono px-1.5 rounded-full ${
                isActive ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
              }`}>
                {i + 1}
              </div>

              {/* Icon */}
              <span className="text-base leading-none mt-1">{icon}</span>

              {/* Label */}
              <span className={`text-[9px] text-center leading-tight line-clamp-2 ${
                isActive ? '' : 'text-muted-foreground'
              }`}>
                {step.shortLabel.length > 16 ? step.shortLabel.slice(0, 16) + '…' : step.shortLabel}
              </span>

              {/* Line indicator */}
              <span className="text-[8px] text-muted-foreground/60">L{step.line}</span>

              {/* Active indicator line */}
              {isActive && (
                <motion.div
                  layoutId="timeline-indicator"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-b-xl"
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
