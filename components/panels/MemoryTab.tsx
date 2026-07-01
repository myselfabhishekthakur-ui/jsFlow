'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useExecutionStore } from '@/store/executionStore';
import { Database } from 'lucide-react';

function formatMemoryValue(value: unknown): { short: string; full: string; type: string } {
  if (value === undefined) return { short: 'undef', full: 'undefined', type: 'undefined' };
  if (value === null) return { short: 'null', full: 'null', type: 'null' };
  if (Array.isArray(value)) {
    const arr = value as unknown[];
    return {
      short: arr.length <= 3 ? `[${arr.map(v => JSON.stringify(v)).join(', ')}]` : `[${arr.length} items]`,
      full: JSON.stringify(value),
      type: 'array',
    };
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value as object);
    return { short: `{${keys.slice(0, 2).join(', ')}${keys.length > 2 ? '...' : ''}}`, full: JSON.stringify(value, null, 2), type: 'object' };
  }
  if (typeof value === 'string') {
    return { short: `"${String(value).slice(0, 12)}${String(value).length > 12 ? '…' : ''}"`, full: `"${value}"`, type: 'string' };
  }
  return { short: String(value), full: String(value), type: typeof value };
}

const BLOCK_COLORS: Record<string, { bg: string; border: string; text: string; header: string }> = {
  number:    { bg: 'bg-orange-500/8',  border: 'border-orange-500/30',  text: 'text-orange-400',  header: 'bg-orange-500/15' },
  string:    { bg: 'bg-green-500/8',   border: 'border-green-500/30',   text: 'text-green-400',   header: 'bg-green-500/15' },
  boolean:   { bg: 'bg-cyan-500/8',    border: 'border-cyan-500/30',    text: 'text-cyan-400',    header: 'bg-cyan-500/15' },
  array:     { bg: 'bg-amber-500/8',   border: 'border-amber-500/30',   text: 'text-amber-400',   header: 'bg-amber-500/15' },
  object:    { bg: 'bg-indigo-500/8',  border: 'border-indigo-500/30',  text: 'text-indigo-400',  header: 'bg-indigo-500/15' },
  undefined: { bg: 'bg-slate-500/8',   border: 'border-slate-500/30',   text: 'text-slate-400',   header: 'bg-slate-500/15' },
  null:      { bg: 'bg-slate-500/8',   border: 'border-slate-500/30',   text: 'text-slate-400',   header: 'bg-slate-500/15' },
  function:  { bg: 'bg-pink-500/8',    border: 'border-pink-500/30',    text: 'text-pink-400',    header: 'bg-pink-500/15' },
};

export function MemoryTab() {
  const { currentStep, mode, steps } = useExecutionStore();
  const blocks = currentStep?.memoryBlocks ?? [];
  const changedVars = new Set(currentStep?.changedVars ?? []);

  const filtered = blocks.filter(b => typeof b.value !== 'function' || String(b.value).startsWith('[Function'));

  if ((mode === 'idle' && steps.length === 0) || filtered.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 p-6 text-center">
        <Database className="w-8 h-8 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">Memory blocks will appear here during execution.</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-3">
      <div className="text-xs text-muted-foreground font-medium mb-2 px-1">
        Memory ({filtered.length} allocations)
      </div>
      <div className="grid grid-cols-2 gap-2">
        <AnimatePresence>
          {filtered.map((block) => {
            const { short, type } = formatMemoryValue(block.value);
            const colors = BLOCK_COLORS[type] ?? BLOCK_COLORS.undefined;
            const isUpdated = changedVars.has(block.name);

            return (
              <motion.div
                key={block.name}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                layout
                transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                className={`rounded-xl border overflow-hidden ${colors.border} ${colors.bg} ${
                  isUpdated ? 'ring-2 ring-primary/50 shadow-md shadow-primary/10' : ''
                }`}
              >
                {/* Header */}
                <div className={`px-2 py-1.5 ${colors.header} flex items-center justify-between`}>
                  <span className="text-xs font-mono font-bold text-foreground truncate">{block.name}</span>
                  <span className="text-[10px] font-mono text-muted-foreground">{type}</span>
                </div>
                {/* Value */}
                <div className="px-2 py-2">
                  <div className={`text-xs font-mono break-all ${colors.text}`}>{short}</div>

                  {/* Array mini-visualization */}
                  {type === 'array' && Array.isArray(block.value) && (block.value as unknown[]).length > 0 && (block.value as unknown[]).length <= 6 && (
                    <div className="flex gap-0.5 mt-1.5 flex-wrap">
                      {(block.value as unknown[]).map((item, i) => (
                        <div key={i} className="w-6 h-6 flex items-center justify-center rounded text-[9px] font-mono bg-background/60 border border-amber-500/30 text-amber-400">
                          {String(item).slice(0, 3)}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Object mini-visualization */}
                  {type === 'object' && block.value !== null && (
                    <div className="mt-1.5 space-y-0.5">
                      {Object.entries(block.value as Record<string, unknown>).slice(0, 3).map(([k, v]) => (
                        <div key={k} className="text-[9px] font-mono flex gap-1">
                          <span className="text-indigo-400">{k}:</span>
                          <span className="text-foreground/70 truncate">{JSON.stringify(v)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {isUpdated && (
                  <div className="px-2 pb-1.5">
                    <span className="text-[10px] text-primary font-medium animate-pulse">↑ just updated</span>
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
