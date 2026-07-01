'use client';

import { useExecutionStore } from '@/store/executionStore';
import { Play, Code2, AlertCircle } from 'lucide-react';

export function OutputTab() {
  const { runOutput, error, mode } = useExecutionStore();

  if (error && mode === 'error') {
    return (
      <div className="h-full overflow-y-auto p-4">
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4 space-y-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-red-400">{error.title}</h3>
              <p className="text-sm text-foreground/80 mt-1">{error.message}</p>
            </div>
          </div>

          <div className="rounded-lg bg-background/40 border border-border/30 p-3">
            <div className="text-xs font-medium text-muted-foreground mb-1">💡 How to fix:</div>
            <p className="text-sm text-foreground/80 leading-relaxed">{error.explanation}</p>
          </div>

          {error.line && (
            <div className="text-xs text-muted-foreground font-mono">
              Error on line {error.line}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!runOutput) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 p-6 text-center">
        <Code2 className="w-8 h-8 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">Click <span className="text-green-500 font-medium">Run</span> to execute and see output here.</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground/60">
          <Play className="w-3 h-3" />
          Normal JS execution
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border/20">
        <span className="text-xs text-muted-foreground font-mono">Run Output</span>
        <span className="text-xs text-green-500">✓ Success</span>
      </div>
      <div className="flex-1 overflow-y-auto bg-[#0a0e1a] dark:bg-[#0a0e1a] p-3">
        <pre className="text-sm font-mono text-emerald-300 whitespace-pre-wrap break-words">
          {runOutput}
        </pre>
      </div>
    </div>
  );
}
