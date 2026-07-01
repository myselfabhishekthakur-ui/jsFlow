export type StepType =
  | 'variable_declare'
  | 'assignment'
  | 'loop_init'
  | 'loop_condition_true'
  | 'loop_condition_false'
  | 'loop_body'
  | 'loop_increment'
  | 'loop_end'
  | 'function_declare'
  | 'function_call'
  | 'function_return'
  | 'function_end'
  | 'console_log'
  | 'console_warn'
  | 'console_error'
  | 'array_create'
  | 'array_push'
  | 'array_pop'
  | 'array_shift'
  | 'array_unshift'
  | 'array_splice'
  | 'array_map'
  | 'array_filter'
  | 'array_reduce'
  | 'array_method'
  | 'object_create'
  | 'object_set'
  | 'expression'
  | 'return_stmt'
  | 'if_condition_true'
  | 'if_condition_false'
  | 'program_start'
  | 'program_end';

export interface StackFrame {
  name: string;
  args: Record<string, unknown>;
  returnValue?: unknown;
  line: number;
}

export interface MemoryBlock {
  name: string;
  value: unknown;
  type: string;
  isNew?: boolean;
  isUpdated?: boolean;
}

export interface ConsoleEntry {
  type: 'log' | 'warn' | 'error' | 'info' | 'table';
  args: unknown[];
  timestamp: number;
}

export interface ExecutionStep {
  id: string;
  stepIndex: number;
  type: StepType;
  line: number;
  endLine?: number;
  code: string;
  explanation: string;
  shortLabel: string;
  variables: Record<string, unknown>;
  callStack: StackFrame[];
  memoryBlocks: MemoryBlock[];
  consoleOutput: ConsoleEntry[];
  highlightStart: number;
  highlightEnd: number;
  arraySnapshots?: Record<string, unknown[]>;
  objectSnapshots?: Record<string, Record<string, unknown>>;
  loopInfo?: {
    iterationIndex: number;
    conditionValue: boolean;
    loopVar?: string;
    loopVarValue?: unknown;
  };
  functionInfo?: {
    name: string;
    params: Record<string, unknown>;
    returnValue?: unknown;
  };
  changedVars?: string[];
}

export interface Example {
  id: string;
  title: string;
  category: string;
  description: string;
  code: string;
}

export interface ExecutionResult {
  steps: ExecutionStep[];
  output: ConsoleEntry[];
  error?: {
    message: string;
    line?: number;
    explanation: string;
  };
}
