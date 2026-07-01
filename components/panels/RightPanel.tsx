'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useExecutionStore } from '@/store/executionStore';
import { Terminal, Lightbulb, Variable, Layers, Database, Code2, AlertCircle } from 'lucide-react';
import { ExplanationTab } from './ExplanationTab';
import { VariablesTab } from './VariablesTab';
import { CallStackTab } from './CallStackTab';
import { MemoryTab } from './MemoryTab';
import { ConsoleTab } from './ConsoleTab';
import { OutputTab } from './OutputTab';

const TABS = [
  { id: 'explanation', label: 'Explain', icon: Lightbulb },
  { id: 'output', label: 'Output', icon: Code2 },
  { id: 'variables', label: 'Variables', icon: Variable },
  { id: 'callstack', label: 'Call Stack', icon: Layers },
  { id: 'memory', label: 'Memory', icon: Database },
  { id: 'console', label: 'Console', icon: Terminal },
];

export function RightPanel() {
  const { activeTab, setActiveTab, mode, steps, currentStepIndex, error } = useExecutionStore();

  const currentStep = steps[currentStepIndex] ?? null;

  return (
    <div className="flex flex-col h-full min-h-0 rounded-xl border border-border/50 bg-card/30 backdrop-blur-sm overflow-hidden">
      {/* Tab bar */}
      <div className="flex items-center gap-0.5 px-2 pt-2 pb-0 border-b border-border/30 bg-background/40 overflow-x-auto">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const hasError = tab.id === 'output' && error;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-t-md transition-colors whitespace-nowrap ${
                isActive
                  ? 'text-foreground bg-background border-b-2 border-primary'
                  : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${hasError ? 'text-red-500' : ''}`} />
              {tab.label}
              {hasError && (
                <AlertCircle className="w-3 h-3 text-red-500" />
              )}
              {tab.id === 'console' && currentStep && currentStep.consoleOutput.length > 0 && (
                <span className="ml-0.5 text-[9px] bg-primary/20 text-primary px-1 rounded-full">
                  {currentStep.consoleOutput.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="h-full"
          >
            {activeTab === 'explanation' && <ExplanationTab />}
            {activeTab === 'output' && <OutputTab />}
            {activeTab === 'variables' && <VariablesTab />}
            {activeTab === 'callstack' && <CallStackTab />}
            {activeTab === 'memory' && <MemoryTab />}
            {activeTab === 'console' && <ConsoleTab />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Mode indicator */}
      {mode !== 'idle' && (
        <div className={`px-3 py-1.5 text-xs font-mono border-t border-border/30 flex items-center gap-2 ${
          mode === 'error' ? 'text-red-500 bg-red-500/5' :
          mode === 'done' ? 'text-green-500 bg-green-500/5' :
          mode === 'explaining' ? 'text-primary bg-primary/5' :
          mode === 'paused' ? 'text-yellow-500 bg-yellow-500/5' :
          'text-muted-foreground'
        }`}>
          <div className={`w-1.5 h-1.5 rounded-full ${
            mode === 'explaining' ? 'bg-primary animate-pulse' :
            mode === 'error' ? 'bg-red-500' :
            mode === 'done' ? 'bg-green-500' :
            mode === 'paused' ? 'bg-yellow-500' :
            'bg-muted-foreground'
          }`} />
          {mode === 'explaining' && `Explaining step ${currentStepIndex + 1} of ${steps.length}`}
          {mode === 'paused' && `Paused at step ${currentStepIndex + 1} of ${steps.length}`}
          {mode === 'done' && `✓ All ${steps.length} steps explained`}
          {mode === 'error' && 'Execution error — see Output tab'}
          {mode === 'running' && 'Executing...'}
        </div>
      )}
    </div>
  );
}
