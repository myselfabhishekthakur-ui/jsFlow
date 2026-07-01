'use client';

import { create } from 'zustand';
import type { ExecutionStep, ConsoleEntry } from '@/types';

export type ExecutionMode = 'idle' | 'running' | 'explaining' | 'paused' | 'error' | 'done';

interface ExecutionState {
  // Code
  code: string;
  setCode: (code: string) => void;

  // Execution steps
  steps: ExecutionStep[];
  currentStepIndex: number;
  setSteps: (steps: ExecutionStep[]) => void;
  setCurrentStepIndex: (index: number) => void;

  // Mode
  mode: ExecutionMode;
  setMode: (mode: ExecutionMode) => void;

  // Speed
  speed: number; // ms per step
  setSpeed: (speed: number) => void;

  // Console output (from real execution)
  runOutput: string;
  setRunOutput: (output: string) => void;

  // Error state
  error: { title: string; message: string; explanation: string; line?: number } | null;
  setError: (error: ExecutionState['error']) => void;

  // Active right panel tab
  activeTab: string;
  setActiveTab: (tab: string) => void;

  // Timeline visible
  timelineVisible: boolean;
  setTimelineVisible: (v: boolean) => void;

  // Voice explanation toggle
  voiceEnabled: boolean;
  setVoiceEnabled: (v: boolean) => void;

  // Current step derived data
  currentStep: ExecutionStep | null;
  consoleOutput: ConsoleEntry[];

  // Actions
  goToStep: (index: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  reset: () => void;
}

export const useExecutionStore = create<ExecutionState>((set, get) => ({
  code: `// Welcome to JSFlow! 🚀
// Write JavaScript below and click Explain to see it step-by-step.

let sum = 0;

for (let i = 1; i <= 5; i++) {
  sum += i;
}

console.log(sum);`,

  setCode: (code) => set({ code }),

  steps: [],
  currentStepIndex: -1,
  setSteps: (steps) => set({ steps, currentStepIndex: -1, currentStep: null }),
  setCurrentStepIndex: (index) => {
    const { steps } = get();
    const step = steps[index] ?? null;
    set({
      currentStepIndex: index,
      currentStep: step,
      consoleOutput: step?.consoleOutput ?? [],
    });
  },

  mode: 'idle',
  setMode: (mode) => set({ mode }),

  speed: 5000,
  setSpeed: (speed) => set({ speed }),

  voiceEnabled: false,
  setVoiceEnabled: (voiceEnabled) => set({ voiceEnabled }),

  runOutput: '',
  setRunOutput: (runOutput) => set({ runOutput }),

  error: null,
  setError: (error) => set({ error }),

  activeTab: 'explanation',
  setActiveTab: (activeTab) => set({ activeTab }),

  timelineVisible: true,
  setTimelineVisible: (timelineVisible) => set({ timelineVisible }),

  currentStep: null,
  consoleOutput: [],

  goToStep: (index) => {
    const { steps } = get();
    if (index < 0 || index >= steps.length) return;
    const step = steps[index];
    set({
      currentStepIndex: index,
      currentStep: step,
      consoleOutput: step.consoleOutput,
    });
  },

  nextStep: () => {
    const { currentStepIndex, steps } = get();
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < steps.length) {
      const step = steps[nextIndex];
      set({
        currentStepIndex: nextIndex,
        currentStep: step,
        consoleOutput: step.consoleOutput,
      });
    } else {
      set({ mode: 'done' });
    }
  },

  prevStep: () => {
    const { currentStepIndex, steps } = get();
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      const step = steps[prevIndex];
      set({
        currentStepIndex: prevIndex,
        currentStep: step,
        consoleOutput: step.consoleOutput,
      });
    }
  },

  reset: () => {
    set({
      steps: [],
      currentStepIndex: -1,
      currentStep: null,
      mode: 'idle',
      error: null,
      runOutput: '',
      consoleOutput: [],
      activeTab: 'explanation',
    });
  },
}));
