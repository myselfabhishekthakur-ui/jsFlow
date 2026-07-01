'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useExecutionStore } from '@/store/executionStore';
import { Layers } from 'lucide-react';

export function CallStackTab() {
  const { currentStep, mode, steps } = useExecutionStore();

  const callStack = currentStep?.callStack ?? [];

  if ((mode === 'idle' && steps.length === 0) || callStack.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 p-6 text-center">
        <Layers className="w-8 h-8 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">Call stack frames will appear here.</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-3">
      <div className="text-xs text-muted-foreground font-medium mb-2 px-1">
        {callStack.length} frame{callStack.length !== 1 ? 's' : ''} on stack
      </div>

      {/* Stack visualization - top of stack first */}
      <div className="space-y-1.5">
        <AnimatePresence>
          {[...callStack].reverse().map((frame, i) => {
            const isTop = i === 0;
            return (
              <motion.div
                key={`${frame.name}-${frame.line}`}
                initial={{ opacity: 0, y: -16, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -16, scale: 0.95 }}
                transition={{ duration: 0.25, delay: i * 0.05 }}
                className={`rounded-lg border p-3 transition-all ${
                  isTop
                    ? 'border-primary/50 bg-primary/10 shadow-md shadow-primary/10'
                    : 'border-border/40 bg-background/40 opacity-70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {isTop && (
                      <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    )}
                    <span className="text-sm font-mono font-semibold text-foreground">
                      {frame.name}()
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground font-mono">
                    {isTop ? '← current' : `line ${frame.line}`}
                  </span>
                </div>

                {/* Args */}
                {Object.keys(frame.args).length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {Object.entries(frame.args).map(([k, v]) => (
                      <span key={k} className="text-xs font-mono bg-background/60 border border-border/40 px-2 py-0.5 rounded">
                        {k}: <span className="text-orange-400">{JSON.stringify(v)}</span>
                      </span>
                    ))}
                  </div>
                )}

                {/* Return value */}
                {frame.returnValue !== undefined && (
                  <div className="mt-2 text-xs font-mono text-emerald-400">
                    returns: {JSON.stringify(frame.returnValue)}
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Stack diagram arrow */}
      <div className="mt-3 flex flex-col items-center gap-0.5 opacity-40">
        {callStack.length > 1 && (
          <>
            <div className="text-xs text-muted-foreground">↑ top of stack</div>
            <div className="w-px h-8 bg-border" />
            <div className="text-xs text-muted-foreground">↓ bottom</div>
          </>
        )}
      </div>
    </div>
  );
}
