'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useExecutionStore } from '@/store/executionStore';
import { Lightbulb, Play, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { ExecutionStep } from '@/types';

const STEP_TYPE_CONFIG: Record<string, { color: string; bg: string; border: string; icon: string }> = {
  variable_declare:    { color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', icon: '📦' },
  assignment:          { color: 'text-blue-400',    bg: 'bg-blue-500/10',    border: 'border-blue-500/30',    icon: '✏️' },
  loop_init:           { color: 'text-violet-400',  bg: 'bg-violet-500/10',  border: 'border-violet-500/30',  icon: '🔁' },
  loop_condition_true: { color: 'text-violet-400',  bg: 'bg-violet-500/10',  border: 'border-violet-500/30',  icon: '✅' },
  loop_condition_false:{ color: 'text-orange-400',  bg: 'bg-orange-500/10',  border: 'border-orange-500/30',  icon: '⛔' },
  loop_body:           { color: 'text-violet-400',  bg: 'bg-violet-500/10',  border: 'border-violet-500/30',  icon: '▶️' },
  loop_increment:      { color: 'text-cyan-400',    bg: 'bg-cyan-500/10',    border: 'border-cyan-500/30',    icon: '⬆️' },
  loop_end:            { color: 'text-slate-400',   bg: 'bg-slate-500/10',   border: 'border-slate-500/30',   icon: '🔚' },
  function_declare:    { color: 'text-pink-400',    bg: 'bg-pink-500/10',    border: 'border-pink-500/30',    icon: '🧩' },
  function_call:       { color: 'text-pink-400',    bg: 'bg-pink-500/10',    border: 'border-pink-500/30',    icon: '📞' },
  function_return:     { color: 'text-rose-400',    bg: 'bg-rose-500/10',    border: 'border-rose-500/30',    icon: '↩️' },
  console_log:         { color: 'text-teal-400',    bg: 'bg-teal-500/10',    border: 'border-teal-500/30',    icon: '🖨️' },
  console_warn:        { color: 'text-yellow-400',  bg: 'bg-yellow-500/10',  border: 'border-yellow-500/30',  icon: '⚠️' },
  console_error:       { color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/30',     icon: '❌' },
  array_create:        { color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   icon: '📋' },
  array_push:          { color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   icon: '➕' },
  array_pop:           { color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   icon: '➖' },
  array_shift:         { color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   icon: '⬅️' },
  array_unshift:       { color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   icon: '⬆️' },
  array_method:        { color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   icon: '🔧' },
  object_create:       { color: 'text-indigo-400',  bg: 'bg-indigo-500/10',  border: 'border-indigo-500/30',  icon: '📁' },
  if_condition_true:   { color: 'text-green-400',   bg: 'bg-green-500/10',   border: 'border-green-500/30',   icon: '✅' },
  if_condition_false:  { color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/30',     icon: '⛔' },
  program_start:       { color: 'text-slate-400',   bg: 'bg-slate-500/10',   border: 'border-slate-500/30',   icon: '🚀' },
  program_end:         { color: 'text-green-400',   bg: 'bg-green-500/10',   border: 'border-green-500/30',   icon: '🏁' },
  return_stmt:         { color: 'text-rose-400',    bg: 'bg-rose-500/10',    border: 'border-rose-500/30',    icon: '↩️' },
  expression:          { color: 'text-blue-400',    bg: 'bg-blue-500/10',    border: 'border-blue-500/30',    icon: '🧮' },
};

const DEFAULT_CONFIG = { color: 'text-slate-400', bg: 'bg-slate-500/10', border: 'border-slate-500/30', icon: '●' };

function getStepConfig(type: string) {
  return STEP_TYPE_CONFIG[type] ?? DEFAULT_CONFIG;
}

function VariableChanges({ step }: { step: ExecutionStep }) {
  if (!step.changedVars || step.changedVars.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {step.changedVars.map((varName) => {
        const value = step.variables[varName];
        return (
          <div key={varName} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20">
            <span className="text-xs font-mono text-primary">{varName}</span>
            <ArrowRight className="w-3 h-3 text-muted-foreground" />
            <span className="text-xs font-mono text-foreground">{JSON.stringify(value)}</span>
          </div>
        );
      })}
    </div>
  );
}

function FunctionInfo({ step }: { step: ExecutionStep }) {
  if (!step.functionInfo) return null;
  const { name, params, returnValue } = step.functionInfo;
  return (
    <div className="mt-3 rounded-lg border border-pink-500/20 bg-pink-500/5 p-3">
      <div className="text-xs font-medium text-pink-400 mb-2">🧩 Function: {name}</div>
      {Object.keys(params).length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2">
          {Object.entries(params).map(([k, v]) => (
            <span key={k} className="text-xs font-mono bg-background/60 rounded px-2 py-0.5">
              {k} = <span className="text-orange-400">{JSON.stringify(v)}</span>
            </span>
          ))}
        </div>
      )}
      {returnValue !== undefined && (
        <div className="text-xs font-mono text-emerald-400">
          ↩ returns: {JSON.stringify(returnValue)}
        </div>
      )}
    </div>
  );
}

function LoopInfo({ step }: { step: ExecutionStep }) {
  if (!step.loopInfo) return null;
  const { iterationIndex, conditionValue, loopVar, loopVarValue } = step.loopInfo;
  return (
    <div className="mt-3 rounded-lg border border-violet-500/20 bg-violet-500/5 p-3">
      <div className="flex items-center gap-3 text-xs">
        <span className="text-violet-400 font-medium">Iteration {iterationIndex}</span>
        {loopVar !== undefined && (
          <span className="font-mono bg-background/60 rounded px-2 py-0.5">
            {loopVar} = <span className="text-orange-400">{JSON.stringify(loopVarValue)}</span>
          </span>
        )}
        <span className={`ml-auto font-medium ${conditionValue ? 'text-green-400' : 'text-red-400'}`}>
          {conditionValue ? '✓ Condition True' : '✗ Condition False'}
        </span>
      </div>
    </div>
  );
}

export function ExplanationTab() {
  const { currentStep, mode, steps, voiceEnabled } = useExecutionStore();

  useEffect(() => {
    if (voiceEnabled && currentStep?.explanation && typeof window !== 'undefined' && window.speechSynthesis) {
      // Cancel any ongoing speech before reading the new explanation
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(currentStep.explanation);

      // Attempt to load and select an Indian English Female voice, with general English Female fallbacks
      const voices = window.speechSynthesis.getVoices();
      
      const indianFemaleKeywords = ['veena', 'heera', 'kalpana', 'sangeeta', 'isha', 'kanya'];
      const generalFemaleKeywords = ['samantha', 'zira', 'karen', 'victoria', 'moira', 'tessa', 'hazel', 'susan', 'google us english', 'female'];
      
      // 1. Prioritize Indian English Female Voice
      let selectedVoice = voices.find(v => {
        const nameLower = v.name.toLowerCase();
        const langLower = v.lang.toLowerCase();
        const isIndianEnglish = langLower === 'en-in' || langLower.startsWith('en-in') || nameLower.includes('india');
        const isFemale = indianFemaleKeywords.some(keyword => nameLower.includes(keyword)) || nameLower.includes('female');
        return isIndianEnglish && isFemale;
      });

      // 2. Fallback to General English Female Voice
      if (!selectedVoice) {
        selectedVoice = voices.find(v => {
          const nameLower = v.name.toLowerCase();
          const langLower = v.lang.toLowerCase();
          return langLower.startsWith('en') && (generalFemaleKeywords.some(keyword => nameLower.includes(keyword)) || nameLower.includes('female'));
        });
      }

      // 3. Fallback to any Indian English Voice (e.g. Rishi, Ravi)
      if (!selectedVoice) {
        selectedVoice = voices.find(v => {
          const nameLower = v.name.toLowerCase();
          const langLower = v.lang.toLowerCase();
          return langLower === 'en-in' || langLower.startsWith('en-in') || nameLower.includes('india');
        });
      }

      // 4. Fallback to any English Voice
      if (!selectedVoice) {
        selectedVoice = voices.find(v => v.lang.toLowerCase().startsWith('en'));
      }

      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }

      window.speechSynthesis.speak(utterance);
    }
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [currentStep, voiceEnabled]);

  if (mode === 'idle' || steps.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 p-8 text-center">
        <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
          <Lightbulb className="w-7 h-7 text-primary" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">Click <span className="text-primary">Explain</span> to start</p>
          <p className="text-xs text-muted-foreground mt-1">Watch your code execute step-by-step with live explanations.</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Play className="w-3 h-3" />
          <span>Animated · Visual · Educational</span>
        </div>
      </div>
    );
  }

  if (!currentStep) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-sm text-muted-foreground">Preparing explanation...</p>
      </div>
    );
  }

  const config = getStepConfig(currentStep.type);

  return (
    <div className="h-full overflow-y-auto p-4 space-y-3">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep.id}
          initial={{ opacity: 0, x: 20, scale: 0.97 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: -20, scale: 0.97 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          {/* Step header */}
          <div className={`rounded-xl border ${config.border} ${config.bg} p-4`}>
            <div className="flex items-start gap-3">
              <span className="text-2xl leading-none">{config.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-xs font-bold uppercase tracking-wider ${config.color}`}>
                    {currentStep.type.replace(/_/g, ' ')}
                  </span>
                  <span className="text-xs text-muted-foreground font-mono">Line {currentStep.line}</span>
                </div>

                {/* Code snippet */}
                {currentStep.code && (
                  <div className="mt-2 rounded-lg bg-background/60 border border-border/40 px-3 py-2">
                    <code className="text-xs font-mono text-foreground/90 break-all">{currentStep.code}</code>
                  </div>
                )}

                {/* Explanation */}
                <p className="mt-3 text-sm text-foreground/90 leading-relaxed">
                  {currentStep.explanation}
                </p>

                {/* Variable changes */}
                <VariableChanges step={currentStep} />

                {/* Function info */}
                <FunctionInfo step={currentStep} />

                {/* Loop info */}
                <LoopInfo step={currentStep} />
              </div>
            </div>
          </div>

          {/* Done message */}
          {mode === 'done' && currentStep.type === 'program_end' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 p-3 rounded-xl bg-green-500/10 border border-green-500/30 text-green-400 text-sm"
            >
              <CheckCircle2 className="w-4 h-4" />
              Program execution complete!
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
