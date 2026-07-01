'use client';

import { useCallback, useRef, useEffect } from 'react';
import Editor, { type Monaco, type OnMount } from '@monaco-editor/react';
import { useTheme } from 'next-themes';
import { useExecutionStore } from '@/store/executionStore';
import { Loader2 } from 'lucide-react';
import type { editor } from 'monaco-editor';

export function CodeEditor() {
  const { theme } = useTheme();
  const { code, setCode, currentStep, mode } = useExecutionStore();
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const decorationsRef = useRef<editor.IEditorDecorationsCollection | null>(null);

  const handleEditorDidMount: OnMount = useCallback((editorInstance, monacoInstance) => {
    editorRef.current = editorInstance;
    monacoRef.current = monacoInstance;

    // Define custom JSFlow dark theme
    monacoInstance.editor.defineTheme('jsflow-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'keyword', foreground: '818cf8', fontStyle: 'bold' },
        { token: 'string', foreground: '86efac' },
        { token: 'number', foreground: 'fb923c' },
        { token: 'comment', foreground: '6b7280', fontStyle: 'italic' },
        { token: 'identifier', foreground: 'e2e8f0' },
        { token: 'delimiter', foreground: '94a3b8' },
        { token: 'type', foreground: '67e8f9' },
      ],
      colors: {
        'editor.background': '#0d1117',
        'editor.foreground': '#e2e8f0',
        'editor.lineHighlightBackground': '#1e293b',
        'editor.selectionBackground': '#3b4f6b',
        'editorCursor.foreground': '#818cf8',
        'editor.lineHighlightBorder': '#1e293b',
        'editorLineNumber.foreground': '#4b5563',
        'editorLineNumber.activeForeground': '#818cf8',
        'editorGutter.background': '#0d1117',
        'editorIndentGuide.background1': '#1e293b',
        'editorIndentGuide.activeBackground1': '#334155',
        'scrollbarSlider.background': '#334155aa',
        'scrollbarSlider.hoverBackground': '#475569bb',
        'scrollbar.shadow': '#00000000',
      },
    });

    // Define custom JSFlow light theme
    monacoInstance.editor.defineTheme('jsflow-light', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: 'keyword', foreground: '4f46e5', fontStyle: 'bold' },
        { token: 'string', foreground: '16a34a' },
        { token: 'number', foreground: 'ea580c' },
        { token: 'comment', foreground: '9ca3af', fontStyle: 'italic' },
        { token: 'identifier', foreground: '1e293b' },
      ],
      colors: {
        'editor.background': '#ffffff',
        'editor.foreground': '#1e293b',
        'editor.lineHighlightBackground': '#eff6ff',
        'editorCursor.foreground': '#4f46e5',
        'editorLineNumber.foreground': '#94a3b8',
        'editorLineNumber.activeForeground': '#4f46e5',
        'editorGutter.background': '#ffffff',
      },
    });

    monacoInstance.editor.setTheme(theme === 'dark' ? 'jsflow-dark' : 'jsflow-light');

    // Listener to jump to execution step when user clicks/moves cursor to a line
    editorInstance.onDidChangeCursorPosition((e) => {
      const line = e.position.lineNumber;
      const state = useExecutionStore.getState();
      if (state.steps.length > 0 && (state.mode === 'explaining' || state.mode === 'paused' || state.mode === 'done')) {
        const stepIndex = state.steps.findIndex(s => s.line === line);
        if (stepIndex !== -1 && stepIndex !== state.currentStepIndex) {
          // Pause if auto-playing so it doesn't jump away instantly
          if (state.mode === 'explaining') {
            state.setMode('paused');
          }
          state.goToStep(stepIndex);
        }
      }
    });
  }, [theme]);

  // Update theme when it changes
  useEffect(() => {
    if (monacoRef.current) {
      monacoRef.current.editor.setTheme(theme === 'dark' ? 'jsflow-dark' : 'jsflow-light');
    }
  }, [theme]);

  // Highlight current executing line
  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    if (decorationsRef.current) {
      decorationsRef.current.clear();
    }

    if (currentStep && (mode === 'explaining' || mode === 'paused' || mode === 'done')) {
      const line = currentStep.line;
      decorationsRef.current = editor.createDecorationsCollection([
        {
          range: new monaco.Range(line, 1, line, 1),
          options: {
            isWholeLine: true,
            className: 'line-highlight',
            glyphMarginClassName: 'line-glyph',
            linesDecorationsClassName: 'line-decoration-glow',
          },
        },
      ]);

      // Scroll to line
      editor.revealLineInCenter(line, 0);
    }
  }, [currentStep, mode]);

  const isReadOnly = mode !== 'idle' && mode !== 'running' && mode !== 'error';

  return (
    <div className="w-full h-full flex flex-col overflow-hidden rounded-lg border border-border bg-white dark:bg-[#0d1117] relative group">
      {isReadOnly && (
        <div className="absolute top-3 right-3 z-10 px-2 py-0.5 rounded bg-background/80 border border-border/40 backdrop-blur-sm text-[10px] text-primary/70 font-mono animate-pulse pointer-events-none">
          ● {mode === 'explaining' ? 'Explaining...' : mode === 'paused' ? 'Paused' : 'Done'}
        </div>
      )}

      <div className="flex-1 min-h-0 relative">
        <Editor
          height="100%"
          defaultLanguage="javascript"
          value={code}
          onChange={(value) => !isReadOnly && setCode(value ?? '')}
          onMount={handleEditorDidMount}
          loading={
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          }
          options={{
            fontSize: 14,
            fontFamily: 'JetBrains Mono, Fira Code, monospace',
            fontLigatures: true,
            lineNumbers: 'on',
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            automaticLayout: true,
            tabSize: 2,
            insertSpaces: true,
            readOnly: isReadOnly,
            cursorStyle: 'line',
            cursorBlinking: 'smooth',
            smoothScrolling: true,
            padding: { top: 16, bottom: 16 },
            lineDecorationsWidth: 8,
            renderLineHighlight: 'line',
            overviewRulerBorder: false,
            hideCursorInOverviewRuler: true,
            glyphMargin: true,
            folding: true,
            bracketPairColorization: { enabled: true },
            guides: { bracketPairs: true, indentation: true },
          }}
        />
      </div>
    </div>
  );
}
