'use client';

import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Lightbulb, RotateCcw, Trash2, ChevronDown, Loader2, SkipForward, SkipBack, Pause, Square, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useExecutionStore } from '@/store/executionStore';
import { interpretCode } from '@/lib/interpreter/jsInterpreter';
import { examples } from '@/lib/examples/examples';
import { Badge } from '@/components/ui/badge';

export function EditorToolbar() {
  const {
    code, setCode, setSteps, mode, setMode, setError, setActiveTab,
    goToStep, steps, currentStepIndex, nextStep, prevStep, speed, setSpeed, reset,
    setRunOutput, voiceEnabled, setVoiceEnabled,
  } = useExecutionStore();

  const [showExamples, setShowExamples] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const animationRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isRunningRef = useRef(false);

  const handleRun = useCallback(async () => {
    reset();

    if (!code.trim()) {
      setError({
        title: 'Empty Code Editor',
        message: 'There is nothing to run.',
        explanation: 'Please write some JavaScript code in the editor on the left and click Run to see the output.',
      });
      setMode('error');
      setActiveTab('output');
      return;
    }

    setMode('running');
    setActiveTab('output');
    setIsProcessing(true);

    // 1. Check for syntax errors first using acorn to get exact line numbers
    try {
      const acorn = await import('acorn');
      acorn.parse(code, {
        ecmaVersion: 2020,
        sourceType: 'script',
        locations: true,
      });
    } catch (e) {
      const { explainError } = await import('@/lib/interpreter/errorExplainer');
      const explained = explainError(e);
      setError({ title: explained.title, message: explained.message, explanation: explained.hint, line: explained.line });
      setMode('error');
      setActiveTab('output');
      setIsProcessing(false);
      return;
    }

    // Dynamic worker code to capture console output and catch errors
    const workerCode = `
      self.onmessage = function(e) {
        const code = e.data;
        const __logs = [];
        const __console = {
          log: function(...args) {
            __logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)).join(' '));
          },
          warn: function(...args) {
            __logs.push('[WARN] ' + args.map(String).join(' '));
          },
          error: function(...args) {
            __logs.push('[ERROR] ' + args.map(String).join(' '));
          },
          table: function(data) {
            __logs.push('[TABLE] ' + JSON.stringify(data, null, 2));
          },
          clear: function() {
            __logs.length = 0;
          }
        };
        const console = __console;
        try {
          // Use Function constructor for sandboxed execution
          const fn = new Function('console', code);
          fn(__console);
          self.postMessage({ success: true, logs: __logs });
        } catch(err) {
          self.postMessage({
            success: false,
            logs: __logs,
            error: {
              message: err.message,
              stack: err.stack,
              name: err.name
            }
          });
        }
      };
    `;

    let worker: Worker | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    try {
      const blob = new Blob([workerCode], { type: 'application/javascript' });
      const workerUrl = URL.createObjectURL(blob);
      worker = new Worker(workerUrl);

      const runPromise = new Promise<{ success: boolean; logs: string[]; error?: { message: string; stack?: string; name: string } }>((resolve, reject) => {
        if (!worker) return reject(new Error('Worker not initialized'));
        worker.onmessage = (e) => resolve(e.data);
        worker.onerror = (e) => reject(e);
      });

      timeoutId = setTimeout(() => {
        if (worker) {
          worker.terminate();
          worker = null;
        }
        setError({
          title: 'Infinite Loop Detected',
          message: 'The code execution timed out.',
          explanation: 'Your code took too long to run. This usually happens when you write an infinite loop (e.g. a "for" or "while" loop that never ends) or deep recursive function calls. Check your loop conditions and make sure they eventually become false.',
        });
        setMode('error');
        setActiveTab('output');
        setIsProcessing(false);
      }, 1500); // 1.5 second timeout

      worker.postMessage(code);

      const result = await runPromise;
      if (timeoutId) clearTimeout(timeoutId);

      if (!result.success && result.error) {
        const { explainError } = await import('@/lib/interpreter/errorExplainer');
        const explained = explainError(result.error);
        setError({ title: explained.title, message: explained.message, explanation: explained.hint, line: explained.line });
        setMode('error');
        setActiveTab('output');
        setIsProcessing(false);
        return;
      }

      const output = result.logs.join('\n');
      setRunOutput(output || '(no output)');
      setMode('idle');
      setIsProcessing(false);
    } catch (e) {
      if (timeoutId) clearTimeout(timeoutId);
      const { explainError } = await import('@/lib/interpreter/errorExplainer');
      const explained = explainError(e);
      setError({ title: explained.title, message: explained.message, explanation: explained.hint, line: explained.line });
      setMode('error');
      setActiveTab('output');
      setIsProcessing(false);
    } finally {
      if (worker) {
        worker.terminate();
      }
    }
  }, [code, reset, setMode, setActiveTab, setRunOutput, setError]);

  const handleExplain = useCallback(async () => {
    if (mode === 'explaining') return;
    reset();

    if (!code.trim()) {
      setError({
        title: 'Empty Code Editor',
        message: 'There is nothing to explain.',
        explanation: 'Please write some JavaScript code in the editor on the left and click Explain to see it run step-by-step.',
      });
      setMode('error');
      setActiveTab('output');
      return;
    }

    setIsProcessing(true);
    setActiveTab('explanation');

    const result = await interpretCode(code);

    if (result.error) {
      setError({
        title: result.error.title ?? 'Error',
        message: result.error.message,
        explanation: result.error.explanation,
        line: result.error.line,
      });
      setMode('error');
      setActiveTab('output');
      setIsProcessing(false);
      return;
    }

    setSteps(result.steps);
    setIsProcessing(false);
    setMode('explaining');
    isRunningRef.current = true;

    // Auto-play steps
    const runSteps = (index: number) => {
      if (!isRunningRef.current || index >= result.steps.length) {
        isRunningRef.current = false;
        setMode('done');
        return;
      }
      goToStep(index);
      animationRef.current = setTimeout(() => runSteps(index + 1), speed);
    };

    runSteps(0);
  }, [code, mode, reset, setSteps, setMode, setActiveTab, setError, goToStep, speed]);

  const handlePause = useCallback(() => {
    if (animationRef.current) clearTimeout(animationRef.current);
    isRunningRef.current = false;
    setMode('paused');
  }, [setMode]);

  const handleResume = useCallback(() => {
    if (mode !== 'paused') return;
    setMode('explaining');
    isRunningRef.current = true;

    const runSteps = (index: number) => {
      if (!isRunningRef.current || index >= steps.length) {
        isRunningRef.current = false;
        setMode('done');
        return;
      }
      goToStep(index);
      animationRef.current = setTimeout(() => runSteps(index + 1), speed);
    };

    runSteps(currentStepIndex + 1);
  }, [mode, steps, currentStepIndex, goToStep, speed, setMode]);

  const handleStop = useCallback(() => {
    if (animationRef.current) clearTimeout(animationRef.current);
    isRunningRef.current = false;
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    reset();
  }, [reset]);

  const handleReset = useCallback(() => {
    if (animationRef.current) clearTimeout(animationRef.current);
    isRunningRef.current = false;
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    reset();
  }, [reset]);

  const handleClear = useCallback(() => {
    handleStop();
    setCode('');
  }, [handleStop, setCode]);

  const isExplaining = mode === 'explaining';
  const isPaused = mode === 'paused';
  const isDone = mode === 'done';
  const isRunning = mode === 'running';

  return (
    <div className="flex flex-col gap-2">
      {/* Main toolbar */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Run button */}
        <Button
          onClick={handleRun}
          disabled={isExplaining || isRunning || isProcessing}
          variant="outline"
          size="sm"
          className="gap-1.5 border-green-500/30 text-green-500 hover:bg-green-500/10 hover:border-green-500/60"
        >
          {isRunning && isProcessing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-current" />
          )}
          Run
        </Button>

        {/* Explain button */}
        {!isExplaining && !isPaused ? (
          <Button
            onClick={handleExplain}
            disabled={isRunning || isProcessing}
            size="sm"
            className="gap-1.5 btn-glow bg-primary hover:bg-primary/90"
          >
            {isProcessing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Lightbulb className="w-3.5 h-3.5" />
            )}
            Explain
          </Button>
        ) : (
          <div className="flex items-center gap-1">
            <Button
              onClick={() => prevStep()}
              disabled={currentStepIndex <= 0}
              size="icon"
              variant="outline"
              className="h-8 w-8"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </Button>
            {isExplaining ? (
              <Button onClick={handlePause} size="icon" variant="outline" className="h-8 w-8 border-yellow-500/40 text-yellow-500 hover:bg-yellow-500/10">
                <Pause className="w-3.5 h-3.5 fill-current" />
              </Button>
            ) : (
              <Button onClick={handleResume} size="icon" variant="outline" className="h-8 w-8 border-primary/40 text-primary hover:bg-primary/10">
                <Play className="w-3.5 h-3.5 fill-current" />
              </Button>
            )}
            <Button
              onClick={() => nextStep()}
              disabled={currentStepIndex >= steps.length - 1}
              size="icon"
              variant="outline"
              className="h-8 w-8"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </Button>
            <Button onClick={handleStop} size="icon" variant="outline" className="h-8 w-8 border-red-500/40 text-red-500 hover:bg-red-500/10">
              <Square className="w-3.5 h-3.5 fill-current" />
            </Button>
          </div>
        )}

        <div className="flex-1" />

        {/* Speed control */}
        {(isExplaining || isPaused || isDone) && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mr-2">
            <span>Speed:</span>
            {[10000, 5000, 2000, 1000, 500, 200].map((ms) => (
              <button
                key={ms}
                onClick={() => setSpeed(ms)}
                className={`px-2 py-0.5 rounded text-xs font-mono transition-colors ${
                  speed === ms ? 'bg-primary/20 text-primary' : 'hover:bg-accent'
                }`}
              >
                {ms === 10000 ? '0.1×' : ms === 5000 ? '0.2×' : ms === 2000 ? '0.5×' : ms === 1000 ? '1×' : ms === 500 ? '2×' : '5×'}
              </button>
            ))}
          </div>
        )}

        {/* Voice control */}
        {(isExplaining || isPaused || isDone) && (
          <Button
            onClick={() => {
              const newVoice = !voiceEnabled;
              setVoiceEnabled(newVoice);
              if (!newVoice && typeof window !== 'undefined' && window.speechSynthesis) {
                window.speechSynthesis.cancel();
              }
            }}
            variant="outline"
            size="icon"
            className={`h-8 w-8 mr-2 transition-colors ${voiceEnabled ? 'border-primary/40 text-primary bg-primary/5 hover:bg-primary/10' : 'text-muted-foreground hover:text-foreground'}`}
            title={voiceEnabled ? "Mute Voice Explanation" : "Unmute Voice Explanation"}
          >
            {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </Button>
        )}

        {/* Step counter */}
        {steps.length > 0 && (
          <Badge variant="outline" className="text-xs font-mono">
            {Math.max(0, currentStepIndex + 1)}/{steps.length}
          </Badge>
        )}

        {/* Reset / Clear */}
        <Button onClick={handleReset} variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
          <RotateCcw className="w-3.5 h-3.5" />
        </Button>
        <Button onClick={handleClear} variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
          <Trash2 className="w-3.5 h-3.5" />
        </Button>

        {/* Load Example */}
        <div className="relative">
          <Button
            onClick={() => setShowExamples(!showExamples)}
            variant="outline"
            size="sm"
            className="gap-1 text-xs"
          >
            Examples
            <ChevronDown className={`w-3 h-3 transition-transform ${showExamples ? 'rotate-180' : ''}`} />
          </Button>
          <AnimatePresence>
            {showExamples && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-border/50 bg-card/95 backdrop-blur-xl shadow-2xl z-50 overflow-hidden"
              >
                {examples.map((ex) => (
                  <button
                    key={ex.id}
                    onClick={() => {
                      setCode(ex.code);
                      handleReset();
                      setShowExamples(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm hover:bg-primary/10 transition-colors flex items-start gap-3 group"
                  >
                    <span className="mt-0.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-primary/10 text-primary/80 whitespace-nowrap">
                      {ex.category}
                    </span>
                    <div>
                      <div className="font-medium text-foreground group-hover:text-primary transition-colors">{ex.title}</div>
                      <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{ex.description}</div>
                    </div>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
