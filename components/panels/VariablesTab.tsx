'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useExecutionStore } from '@/store/executionStore';
import { Variable } from 'lucide-react';

function formatValue(value: unknown): { display: string; type: string } {
  if (value === undefined) return { display: 'undefined', type: 'undefined' };
  if (value === null) return { display: 'null', type: 'null' };
  if (Array.isArray(value)) {
    return { display: `[${(value as unknown[]).map(v => JSON.stringify(v)).join(', ')}]`, type: 'array' };
  }
  if (typeof value === 'object') {
    return { display: JSON.stringify(value), type: 'object' };
  }
  if (typeof value === 'string') {
    return { display: `"${value}"`, type: 'string' };
  }
  return { display: String(value), type: typeof value };
}

const TYPE_COLORS: Record<string, string> = {
  number: 'text-orange-400',
  string: 'text-green-400',
  boolean: 'text-cyan-400',
  array: 'text-amber-400',
  object: 'text-indigo-400',
  function: 'text-pink-400',
  undefined: 'text-slate-500',
  null: 'text-slate-500',
};

const TYPE_BADGES: Record<string, string> = {
  number: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  string: 'bg-green-500/10 text-green-400 border-green-500/20',
  boolean: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  array: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  object: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  function: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
  undefined: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
  null: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
};

export function VariablesTab() {
  const { currentStep, mode, steps } = useExecutionStore();

  const variables = currentStep?.variables ?? {};
  const changedVars = new Set(currentStep?.changedVars ?? []);
  const entries = Object.entries(variables).filter(([, v]) => typeof v !== 'function' || (v as unknown as { toString?: () => string })?.toString?.().startsWith('[Function'));

  if ((mode === 'idle' && steps.length === 0) || entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 p-6 text-center">
        <Variable className="w-8 h-8 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">Variables will appear here during execution.</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-3">
      <div className="text-xs text-muted-foreground font-medium mb-2 px-1">
        {entries.length} variable{entries.length !== 1 ? 's' : ''} in scope
      </div>
      <div className="space-y-1.5">
        <AnimatePresence>
          {entries.map(([name, value]) => {
            const { display, type } = formatValue(value);
            const isChanged = changedVars.has(name);

            return (
              <motion.div
                key={name}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                layout
                transition={{ duration: 0.2 }}
                className={`rounded-lg border p-3 transition-all ${
                  isChanged
                    ? 'border-primary/40 bg-primary/10 shadow-sm shadow-primary/10'
                    : 'border-border/40 bg-background/40'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono font-semibold text-foreground">{name}</span>
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${TYPE_BADGES[type] ?? TYPE_BADGES.undefined}`}>
                        {type}
                      </span>
                      {isChanged && (
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="text-[10px] text-primary font-medium"
                        >
                          ← updated
                        </motion.span>
                      )}
                    </div>
                    <div className={`text-sm font-mono mt-1 break-all ${TYPE_COLORS[type] ?? 'text-foreground'}`}>
                      {display}
                    </div>
                    {/* Array visual */}
                    {type === 'array' && Array.isArray(value) && (value as unknown[]).length <= 10 && (
                      <div className="flex gap-1 mt-2 flex-wrap">
                        {(value as unknown[]).map((item, i) => (
                          <motion.div
                            key={i}
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ delay: i * 0.04 }}
                            className="px-2 py-1 rounded bg-amber-500/10 border border-amber-500/20 text-xs font-mono text-amber-400"
                          >
                            {JSON.stringify(item)}
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
