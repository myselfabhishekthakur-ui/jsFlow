'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useExecutionStore } from '@/store/executionStore';
import { Terminal, AlertTriangle, Info } from 'lucide-react';

export function ConsoleTab() {
  const { currentStep, mode, steps } = useExecutionStore();

  const output = currentStep?.consoleOutput ?? [];

  if ((mode === 'idle' && steps.length === 0) || output.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 p-6 text-center">
        <Terminal className="w-8 h-8 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">Console output will appear here.</p>
        <code className="text-xs text-muted-foreground/60">console.log(&#39;Hello World&#39;)</code>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Console header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border/20">
        <span className="text-xs text-muted-foreground font-mono">Console Output ({output.length})</span>
      </div>

      <div className="flex-1 overflow-y-auto bg-[#0a0e1a] dark:bg-[#0a0e1a] font-mono text-xs">
        <AnimatePresence>
          {output.map((entry, i) => (
            <motion.div
              key={`${i}-${entry.timestamp}`}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              className={`flex items-start gap-2 px-3 py-2 border-b border-border/10 hover:bg-white/2 transition-colors ${
                entry.type === 'error' ? 'bg-red-500/5' :
                entry.type === 'warn' ? 'bg-yellow-500/5' :
                ''
              }`}
            >
              {/* Icon */}
              <span className={`mt-0.5 flex-shrink-0 ${
                entry.type === 'error' ? 'text-red-400' :
                entry.type === 'warn' ? 'text-yellow-400' :
                entry.type === 'info' ? 'text-blue-400' :
                'text-muted-foreground/40'
              }`}>
                {entry.type === 'error' ? '✖' :
                 entry.type === 'warn' ? <AlertTriangle className="w-3 h-3" /> :
                 entry.type === 'info' ? <Info className="w-3 h-3" /> :
                 '›'}
              </span>

              {/* Output */}
              <div className={`flex-1 min-w-0 break-all ${
                entry.type === 'error' ? 'text-red-400' :
                entry.type === 'warn' ? 'text-yellow-400' :
                'text-emerald-300'
              }`}>
                {entry.type === 'table' ? (
                  <TableOutput data={entry.args[0]} />
                ) : (
                  entry.args.map((arg, j) => (
                    <span key={j} className="mr-2">
                      {typeof arg === 'object' && arg !== null
                        ? JSON.stringify(arg, null, 2)
                        : String(arg)}
                    </span>
                  ))
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

function TableOutput({ data }: { data: unknown }) {
  if (!data || typeof data !== 'object') {
    return <span>{JSON.stringify(data)}</span>;
  }

  const arr = Array.isArray(data) ? data : [data];
  const keys = arr.length > 0 ? Object.keys(arr[0] as object) : [];

  return (
    <div className="overflow-x-auto">
      <table className="text-[10px] border-collapse border border-border/30 mt-1">
        <thead>
          <tr className="bg-border/20">
            <th className="border border-border/30 px-2 py-1 text-muted-foreground">(index)</th>
            {keys.map(k => (
              <th key={k} className="border border-border/30 px-2 py-1 text-muted-foreground">{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {arr.map((row, i) => (
            <tr key={i}>
              <td className="border border-border/30 px-2 py-1 text-muted-foreground">{i}</td>
              {keys.map(k => (
                <td key={k} className="border border-border/30 px-2 py-1 text-emerald-300">
                  {JSON.stringify((row as Record<string, unknown>)[k])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
