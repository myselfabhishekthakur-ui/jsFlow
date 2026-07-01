'use client';

import { motion } from 'framer-motion';
import { Navbar } from '@/components/layout/Navbar';
import { CodeEditor } from '@/components/editor/CodeEditor';
import { EditorToolbar } from '@/components/editor/EditorToolbar';
import { RightPanel } from '@/components/panels/RightPanel';
import { ExecutionTimeline } from '@/components/timeline/ExecutionTimeline';
import { useExecutionStore } from '@/store/executionStore';

export default function Home() {
  const { steps } = useExecutionStore();

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-background">
      {/* Navbar */}
      <Navbar />

      {/* Hero tagline - minimal */}
      <div className="flex items-center justify-center gap-3 py-2 px-4 bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 border-b border-border/30">
        <div className="hidden sm:flex items-center gap-6 text-xs text-muted-foreground">
          <Dot color="emerald" label="Variables" />
          <Dot color="violet" label="Loops" />
          <Dot color="pink" label="Functions" />
          <Dot color="amber" label="Arrays" />
          <Dot color="indigo" label="Objects" />
          <Dot color="teal" label="Console" />
        </div>
        <div className="sm:ml-auto text-xs text-muted-foreground">
          <span className="text-primary font-medium">Explain</span> = Step-by-step visual execution
        </div>
      </div>

      {/* Main content area */}
      <div className="flex-1 overflow-hidden">
        <div className="flex h-full">
          {/* Left: Editor (65%) */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="flex flex-col h-full p-3 gap-3"
            style={{ width: '65%' }}
          >
            {/* Editor toolbar */}
            <EditorToolbar />

            {/* Monaco Editor */}
            <div className="flex-1 overflow-hidden">
              <CodeEditor />
            </div>
          </motion.div>

          {/* Divider */}
          <div className="w-px bg-border/40 self-stretch my-3" />

          {/* Right: Panel (35%) */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="flex flex-col h-full p-3"
            style={{ width: '35%' }}
          >
            <RightPanel />
          </motion.div>
        </div>
      </div>

      {/* Bottom timeline */}
      {steps.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <ExecutionTimeline />
        </motion.div>
      )}
    </div>
  );
}

function Dot({ color, label }: { color: string; label: string }) {
  const colors: Record<string, string> = {
    emerald: 'bg-emerald-500',
    violet: 'bg-violet-500',
    pink: 'bg-pink-500',
    amber: 'bg-amber-500',
    indigo: 'bg-indigo-500',
    teal: 'bg-teal-500',
  };
  return (
    <div className="flex items-center gap-1.5">
      <div className={`w-1.5 h-1.5 rounded-full ${colors[color]}`} />
      <span>{label}</span>
    </div>
  );
}
