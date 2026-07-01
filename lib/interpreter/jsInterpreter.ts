import type { ExecutionStep, StackFrame, MemoryBlock, ConsoleEntry, StepType } from '@/types';
import { explainError } from './errorExplainer';

type AnyNode = {
  type: string;
  start: number;
  end: number;
  loc?: { start: { line: number; column: number }; end: { line: number; column: number } };
  [key: string]: unknown;
};

interface InterpreterEnv {
  vars: Record<string, unknown>;
  parent?: InterpreterEnv;
}

function createEnv(parent?: InterpreterEnv): InterpreterEnv {
  return { vars: {}, parent };
}

function envGet(env: InterpreterEnv, name: string): unknown {
  if (name in env.vars) return env.vars[name];
  if (env.parent) return envGet(env.parent, name);
  throw new ReferenceError(`${name} is not defined`);
}

function envSet(env: InterpreterEnv, name: string, value: unknown): void {
  if (name in env.vars) { env.vars[name] = value; return; }
  if (env.parent) { envSet(env.parent, name, value); return; }
  throw new ReferenceError(`${name} is not defined`);
}

function envDeclare(env: InterpreterEnv, name: string, value: unknown): void {
  env.vars[name] = value;
}

function allVars(env: InterpreterEnv): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const collect = (e: InterpreterEnv) => {
    if (e.parent) collect(e.parent);
    Object.assign(result, e.vars);
  };
  collect(env);
  return result;
}

let stepCounter = 0;

function makeStep(
  type: StepType,
  line: number,
  code: string,
  explanation: string,
  shortLabel: string,
  env: InterpreterEnv,
  callStack: StackFrame[],
  consoleOutput: ConsoleEntry[],
  options: Partial<ExecutionStep> = {}
): ExecutionStep {
  if (stepCounter > 500) {
    throw new Error('Execution limit exceeded: Your code generated more than 500 execution steps. This usually points to an infinite loop or infinite recursion.');
  }
  const vars = allVars(env);
  const memoryBlocks: MemoryBlock[] = Object.entries(vars).map(([name, value]) => ({
    name,
    value,
    type: Array.isArray(value) ? 'array' : typeof value === 'object' && value !== null ? 'object' : typeof value,
  }));

  return {
    id: `step-${++stepCounter}`,
    stepIndex: stepCounter,
    type,
    line,
    code,
    explanation,
    shortLabel,
    variables: { ...vars },
    callStack: [...callStack],
    memoryBlocks,
    consoleOutput: [...consoleOutput],
    highlightStart: line,
    highlightEnd: line,
    ...options,
  };
}

function getLine(node: AnyNode): number {
  return node.loc?.start.line ?? 1;
}

function getCode(source: string, node: AnyNode): string {
  return source.slice(node.start, node.end);
}

export interface InterpreterResult {
  steps: ExecutionStep[];
  error?: { message: string; line?: number; explanation: string; title: string };
}

export async function interpretCode(source: string): Promise<InterpreterResult> {
  stepCounter = 0;
  const steps: ExecutionStep[] = [];
  const consoleOutput: ConsoleEntry[] = [];
  const callStack: StackFrame[] = [{ name: 'Global', args: {}, line: 1 }];
  const globalEnv = createEnv();

  // Store function definitions
  const functions: Record<string, AnyNode> = {};

  let acorn: typeof import('acorn');
  try {
    acorn = await import('acorn');
  } catch {
    return { steps: [], error: { message: 'Parser not available', line: 1, explanation: 'Could not load code parser.', title: 'Error' } };
  }

  let ast: AnyNode;
  try {
    ast = acorn.parse(source, {
      ecmaVersion: 2020,
      sourceType: 'script',
      locations: true,
    }) as unknown as AnyNode;
  } catch (e) {
    const explained = explainError(e);
    return {
      steps: [],
      error: {
        message: explained.message,
        line: explained.line,
        explanation: explained.hint,
        title: explained.title,
      },
    };
  }

  // Push program start step
  steps.push(makeStep(
    'program_start', 1, source.split('\n')[0] || '', 'JavaScript program starts executing.', 'Program Start',
    globalEnv, callStack, consoleOutput
  ));

  function evalNode(node: AnyNode, env: InterpreterEnv): unknown {
    if (!node) return undefined;

    switch (node.type) {
      case 'Literal': return node.value;

      case 'Identifier': {
        try { return envGet(env, node.name as string); } catch { return undefined; }
      }

      case 'ArrayExpression': {
        const elements = (node.elements as AnyNode[]).map(e => e ? evalNode(e, env) : undefined);
        return elements;
      }

      case 'ObjectExpression': {
        const obj: Record<string, unknown> = {};
        for (const prop of (node.properties as AnyNode[])) {
          const key = (prop.key as AnyNode).name ?? (prop.key as AnyNode).value;
          obj[key as string] = evalNode(prop.value as AnyNode, env);
        }
        return obj;
      }

      case 'BinaryExpression': {
        const left = evalNode(node.left as AnyNode, env);
        const right = evalNode(node.right as AnyNode, env);
        const op = node.operator as string;
        switch (op) {
          case '+': return (left as number) + (right as number);
          case '-': return (left as number) - (right as number);
          case '*': return (left as number) * (right as number);
          case '/': return (left as number) / (right as number);
          case '%': return (left as number) % (right as number);
          case '**': return Math.pow(left as number, right as number);
          case '===': return left === right;
          case '!==': return left !== right;
          case '==': return left == right; // eslint-disable-line eqeqeq
          case '!=': return left != right; // eslint-disable-line eqeqeq
          case '<': return (left as number) < (right as number);
          case '>': return (left as number) > (right as number);
          case '<=': return (left as number) <= (right as number);
          case '>=': return (left as number) >= (right as number);
          case '&&': return left && right;
          case '||': return left || right;
          default: return undefined;
        }
      }

      case 'LogicalExpression': {
        const left = evalNode(node.left as AnyNode, env);
        if (node.operator === '&&') return left ? evalNode(node.right as AnyNode, env) : left;
        if (node.operator === '||') return left ? left : evalNode(node.right as AnyNode, env);
        return undefined;
      }

      case 'UnaryExpression': {
        const arg = evalNode(node.argument as AnyNode, env);
        switch (node.operator) {
          case '!': return !arg;
          case '-': return -(arg as number);
          case '+': return +(arg as number);
          case 'typeof': return typeof arg;
          default: return undefined;
        }
      }

      case 'UpdateExpression': {
        const name = (node.argument as AnyNode).name as string;
        const curr = envGet(env, name) as number;
        const updated = node.operator === '++' ? curr + 1 : curr - 1;
        envSet(env, name, updated);
        return node.prefix ? updated : curr;
      }

      case 'AssignmentExpression': {
        let value: unknown;
        const target = node.left as AnyNode;
        const currVal = target.type === 'Identifier' ? (() => { try { return envGet(env, target.name as string); } catch { return 0; } })() : 0;

        switch (node.operator) {
          case '=': value = evalNode(node.right as AnyNode, env); break;
          case '+=': value = (currVal as number) + (evalNode(node.right as AnyNode, env) as number); break;
          case '-=': value = (currVal as number) - (evalNode(node.right as AnyNode, env) as number); break;
          case '*=': value = (currVal as number) * (evalNode(node.right as AnyNode, env) as number); break;
          case '/=': value = (currVal as number) / (evalNode(node.right as AnyNode, env) as number); break;
          default: value = evalNode(node.right as AnyNode, env);
        }

        if (target.type === 'Identifier') {
          envSet(env, target.name as string, value);
        } else if (target.type === 'MemberExpression') {
          const obj = evalNode(target.object as AnyNode, env) as Record<string, unknown>;
          const prop = (target.property as AnyNode).name ?? evalNode(target.property as AnyNode, env);
          if (obj && typeof obj === 'object') obj[prop as string] = value;
        }
        return value;
      }

      case 'MemberExpression': {
        const obj = evalNode(node.object as AnyNode, env);
        if (obj === null || obj === undefined) return undefined;
        const prop = node.computed
          ? evalNode(node.property as AnyNode, env)
          : (node.property as AnyNode).name;
        return (obj as Record<string, unknown>)[prop as string];
      }

      case 'CallExpression': {
        const calleeNode = node.callee as AnyNode;

        // console.xxx
        if (calleeNode.type === 'MemberExpression') {
          const obj = (calleeNode.object as AnyNode).name;
          const method = (calleeNode.property as AnyNode).name as string;

          if (obj === 'console') {
            const args = (node.arguments as AnyNode[]).map(a => evalNode(a, env));
            const type = (['log', 'warn', 'error', 'info', 'table'].includes(method) ? method : 'log') as ConsoleEntry['type'];
            const entry: ConsoleEntry = { type, args, timestamp: Date.now() };
            consoleOutput.push(entry);
            const argsStr = args.map(a => JSON.stringify(a)).join(', ');
            steps.push(makeStep(
              'console_log', getLine(node),
              getCode(source, node),
              `console.${method}() prints: ${argsStr}`,
              `console.${method}(${argsStr})`,
              env, callStack, consoleOutput
            ));
            return undefined;
          }

          // Array method calls
          const arrObj = evalNode(calleeNode.object as AnyNode, env);
          if (Array.isArray(arrObj)) {
            const args = (node.arguments as AnyNode[]).map(a => evalNode(a, env));
            const arrName = (calleeNode.object as AnyNode).type === 'Identifier' ? (calleeNode.object as AnyNode).name as string : 'array';
            const before = [...arrObj];
            let result: unknown;

            switch (method) {
              case 'push':
                result = arrObj.push(...args as unknown[]);
                steps.push(makeStep('array_push', getLine(node), getCode(source, node),
                  `push(${args.map(a => JSON.stringify(a)).join(', ')}) adds to end of ${arrName}. Array is now [${arrObj.join(', ')}]`,
                  `${arrName}.push(${args.map(a => JSON.stringify(a)).join(', ')})`,
                  env, callStack, consoleOutput,
                  { arraySnapshots: { [arrName]: [...arrObj] }, functionInfo: { name: 'push', params: { before: JSON.stringify(before), after: JSON.stringify(arrObj) } } }
                ));
                break;
              case 'pop': {
                result = arrObj.pop();
                steps.push(makeStep('array_pop', getLine(node), getCode(source, node),
                  `pop() removes and returns the last element "${JSON.stringify(result)}" from ${arrName}. Array is now [${arrObj.join(', ')}]`,
                  `${arrName}.pop() → ${JSON.stringify(result)}`,
                  env, callStack, consoleOutput,
                  { arraySnapshots: { [arrName]: [...arrObj] } }
                ));
                break;
              }
              case 'shift': {
                result = arrObj.shift();
                steps.push(makeStep('array_shift', getLine(node), getCode(source, node),
                  `shift() removes and returns the first element "${JSON.stringify(result)}" from ${arrName}.`,
                  `${arrName}.shift() → ${JSON.stringify(result)}`,
                  env, callStack, consoleOutput,
                  { arraySnapshots: { [arrName]: [...arrObj] } }
                ));
                break;
              }
              case 'unshift':
                result = arrObj.unshift(...args as unknown[]);
                steps.push(makeStep('array_unshift', getLine(node), getCode(source, node),
                  `unshift(${args.map(a => JSON.stringify(a)).join(', ')}) adds to front of ${arrName}.`,
                  `${arrName}.unshift(...)`,
                  env, callStack, consoleOutput,
                  { arraySnapshots: { [arrName]: [...arrObj] } }
                ));
                break;
              case 'map':
              case 'filter':
              case 'reduce':
              case 'find':
              case 'findIndex':
              case 'forEach':
              case 'some':
              case 'every':
              case 'includes':
              case 'indexOf':
              case 'flat':
              case 'flatMap':
              case 'join':
              case 'slice':
              case 'sort':
              case 'reverse':
              case 'concat':
              case 'fill':
              case 'keys':
              case 'values':
              case 'entries':
              case 'at': {
                // For complex array methods, execute via native JS
                const fn = args[0];
                let nativeResult: unknown;
                try {
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  nativeResult = (arrObj as any)[method](...args as any[]);
                } catch { nativeResult = undefined; }
                result = nativeResult;
                const resultStr = Array.isArray(nativeResult) ? `[${(nativeResult as unknown[]).join(', ')}]` : JSON.stringify(nativeResult);
                steps.push(makeStep('array_method', getLine(node), getCode(source, node),
                  `${method}() is called on ${arrName} [${before.join(', ')}]. Result: ${resultStr}. ${fn !== undefined ? 'A callback function is applied to each element.' : ''}`,
                  `${arrName}.${method}() → ${resultStr}`,
                  env, callStack, consoleOutput,
                  { arraySnapshots: { [arrName]: Array.isArray(nativeResult) ? nativeResult as unknown[] : [...arrObj] } }
                ));
                break;
              }
              default:
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                result = (arrObj as any)[method]?.(...args as any[]);
            }
            return result;
          }

          // Object method call fallback
          const objVal = evalNode(calleeNode.object as AnyNode, env);
          if (objVal && typeof objVal === 'object') {
            const args = (node.arguments as AnyNode[]).map(a => evalNode(a, env));
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            return (objVal as any)[method]?.(...args as any[]);
          }
        }

        // Named function call
        if (calleeNode.type === 'Identifier') {
          const fnName = calleeNode.name as string;
          const fnDef = functions[fnName];
          if (fnDef) {
            const args = (node.arguments as AnyNode[]).map(a => evalNode(a, env));
            const params = (fnDef.params as AnyNode[]).map(p => (p as AnyNode).name as string);
            const paramMap: Record<string, unknown> = {};
            params.forEach((p, i) => { paramMap[p] = args[i]; });

            steps.push(makeStep('function_call', getLine(node), getCode(source, node),
              `Function "${fnName}" is called with arguments: ${params.map((p, i) => `${p} = ${JSON.stringify(args[i])}`).join(', ')}.`,
              `call ${fnName}(${args.map(a => JSON.stringify(a)).join(', ')})`,
              env, callStack, consoleOutput,
              { functionInfo: { name: fnName, params: paramMap } }
            ));

            callStack.push({ name: fnName, args: paramMap, line: getLine(node) });
            const fnEnv = createEnv(globalEnv);
            params.forEach((p, i) => envDeclare(fnEnv, p, args[i]));

            let returnValue: unknown = undefined;
            try {
              execBody((fnDef.body as AnyNode).body as AnyNode[], fnEnv);
            } catch (e) {
              if (e instanceof ReturnSignal) { returnValue = e.value; }
              else throw e;
            }

            callStack.pop();
            steps.push(makeStep('function_return', getLine(node), getCode(source, node),
              `Function "${fnName}" returns ${JSON.stringify(returnValue)}.`,
              `${fnName} returns ${JSON.stringify(returnValue)}`,
              env, callStack, consoleOutput,
              { functionInfo: { name: fnName, params: paramMap, returnValue } }
            ));
            return returnValue;
          }

          // Built-in Math functions
          const mathBuiltins: Record<string, (...a: number[]) => number> = {
            'Math.abs': Math.abs, 'Math.sqrt': Math.sqrt, 'Math.pow': Math.pow,
            'Math.floor': Math.floor, 'Math.ceil': Math.ceil, 'Math.round': Math.round,
            'Math.max': Math.max, 'Math.min': Math.min,
          };
          if (fnName in mathBuiltins) {
            const args = (node.arguments as AnyNode[]).map(a => evalNode(a, env));
            return mathBuiltins[fnName](...args as number[]);
          }
        }

        return undefined;
      }

      case 'TemplateLiteral': {
        let str = '';
        const quasis = node.quasis as AnyNode[];
        const exprs = node.expressions as AnyNode[];
        for (let i = 0; i < quasis.length; i++) {
          str += (quasis[i].value as { raw: string }).raw;
          if (i < exprs.length) str += String(evalNode(exprs[i], env));
        }
        return str;
      }

      case 'ConditionalExpression': {
        const test = evalNode(node.test as AnyNode, env);
        return test ? evalNode(node.consequent as AnyNode, env) : evalNode(node.alternate as AnyNode, env);
      }

      default:
        return undefined;
    }
  }

  class ReturnSignal {
    constructor(public value: unknown) {}
  }

  function execBody(body: AnyNode[], env: InterpreterEnv): void {
    for (const stmt of body) {
      execStatement(stmt, env);
    }
  }

  function execStatement(node: AnyNode, env: InterpreterEnv): void {
    if (!node) return;

    switch (node.type) {
      case 'VariableDeclaration': {
        const kind = node.kind as string;
        for (const decl of (node.declarations as AnyNode[])) {
          const name = (decl.id as AnyNode).name as string;
          const value = decl.init ? evalNode(decl.init as AnyNode, env) : undefined;
          envDeclare(env, name, value);

          const isArray = Array.isArray(value);
          const isObject = !isArray && typeof value === 'object' && value !== null;
          const type = isArray ? 'array_create' : isObject ? 'object_create' : 'variable_declare';

          let explanation = '';
          if (isArray) {
            explanation = `A new array named "${name}" is created with ${(value as unknown[]).length} elements: [${(value as unknown[]).join(', ')}].`;
          } else if (isObject) {
            const keys = Object.keys(value as object);
            explanation = `A new object "${name}" is created with ${keys.length} properties: ${keys.map(k => `${k}: ${JSON.stringify((value as Record<string, unknown>)[k])}`).join(', ')}.`;
          } else {
            explanation = `A ${kind} variable named "${name}" is created${value !== undefined ? ` and assigned the value ${JSON.stringify(value)}` : ' (undefined)'}.`;
          }

          steps.push(makeStep(
            type as StepType, getLine(node),
            getCode(source, node),
            explanation,
            `${kind} ${name} = ${JSON.stringify(value)}`,
            env, callStack, consoleOutput,
            {
              changedVars: [name],
              arraySnapshots: isArray ? { [name]: value as unknown[] } : undefined,
              objectSnapshots: isObject ? { [name]: value as Record<string, unknown> } : undefined,
            }
          ));
        }
        break;
      }

      case 'ExpressionStatement': {
        const expr = node.expression as AnyNode;
        // Handle update expressions (i++, i--)
        if (expr.type === 'UpdateExpression') {
          const name = (expr.argument as AnyNode).name as string;
          const oldVal = (() => { try { return envGet(env, name) as number; } catch { return 0; } })();
          const newVal = expr.operator === '++' ? oldVal + 1 : oldVal - 1;
          envSet(env, name, newVal);
          steps.push(makeStep('loop_increment', getLine(node), getCode(source, node),
            `${name} is ${expr.operator === '++' ? 'incremented' : 'decremented'}: ${name} = ${oldVal} ${expr.operator === '++' ? '+' : '-'} 1 = ${newVal}.`,
            `${name}${expr.operator}`,
            env, callStack, consoleOutput, { changedVars: [name] }
          ));
        } else if (expr.type === 'AssignmentExpression') {
          const target = expr.left as AnyNode;
          const oldVal = target.type === 'Identifier' ? (() => { try { return envGet(env, target.name as string); } catch { return 0; } })() : 0;
          const newVal = evalNode(expr, env);
          const varName = target.type === 'Identifier' ? target.name as string : 'variable';
          steps.push(makeStep('assignment', getLine(node), getCode(source, node),
            `${varName} is updated: ${JSON.stringify(oldVal)} ${expr.operator} ${JSON.stringify(evalNode(expr.right as AnyNode, env))} → ${varName} = ${JSON.stringify(newVal)}.`,
            `${varName} = ${JSON.stringify(newVal)}`,
            env, callStack, consoleOutput, { changedVars: [varName] }
          ));
        } else {
          evalNode(expr, env);
        }
        break;
      }

      case 'ForStatement': {
        const initEnv = createEnv(env);

        // Init
        if (node.init) {
          if ((node.init as AnyNode).type === 'VariableDeclaration') {
            const decl = node.init as AnyNode;
            for (const d of (decl.declarations as AnyNode[])) {
              const name = (d.id as AnyNode).name as string;
              const value = d.init ? evalNode(d.init as AnyNode, initEnv) : undefined;
              envDeclare(initEnv, name, value);
              steps.push(makeStep('loop_init', getLine(node), getCode(source, node),
                `For loop starts. Loop variable "${name}" is initialized to ${JSON.stringify(value)}.`,
                `for loop: ${name} = ${JSON.stringify(value)}`,
                initEnv, callStack, consoleOutput, { changedVars: [name] }
              ));
            }
          }
        }

        let iteration = 0;
        const MAX_ITER = 100;

        while (iteration < MAX_ITER) {
          // Condition
          const condResult = node.test ? evalNode(node.test as AnyNode, initEnv) : true;
          const condCode = node.test ? getCode(source, node.test as AnyNode) : 'true';

          const vars = allVars(initEnv);
          const loopVars = Object.entries(vars).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(', ');

          if (condResult) {
            steps.push(makeStep('loop_condition_true', getLine(node), condCode,
              `Loop condition "${condCode}" is checked. With ${loopVars}, the condition is TRUE → enter loop body (iteration ${iteration + 1}).`,
              `Iteration ${iteration + 1}: condition ${condCode} → true`,
              initEnv, callStack, consoleOutput,
              { loopInfo: { iterationIndex: iteration + 1, conditionValue: true } }
            ));

            // Body
            const bodyStmts = (node.body as AnyNode).type === 'BlockStatement'
              ? (node.body as AnyNode).body as AnyNode[]
              : [node.body as AnyNode];
            execBody(bodyStmts, initEnv);

            // Update (increment)
            if (node.update) {
              evalNode(node.update as AnyNode, initEnv);
              const updatedVars = allVars(initEnv);
              const updCode = getCode(source, node.update as AnyNode);
              const updateVarName = (node.update as AnyNode).type === 'UpdateExpression'
                ? ((node.update as AnyNode).argument as AnyNode).name as string
                : '';
              steps.push(makeStep('loop_increment', getLine(node.update as AnyNode), updCode,
                `Loop update: ${updCode}. ${updateVarName ? `${updateVarName} is now ${JSON.stringify(updatedVars[updateVarName])}.` : ''}`,
                updCode,
                initEnv, callStack, consoleOutput,
                { changedVars: updateVarName ? [updateVarName] : [] }
              ));
            }
          } else {
            steps.push(makeStep('loop_condition_false', getLine(node), condCode,
              `Loop condition "${condCode}" is checked. With ${loopVars}, the condition is FALSE → loop ends after ${iteration} iteration${iteration !== 1 ? 's' : ''}.`,
              `Loop ends: ${condCode} → false`,
              initEnv, callStack, consoleOutput,
              { loopInfo: { iterationIndex: iteration, conditionValue: false } }
            ));
            break;
          }
          iteration++;
        }

        steps.push(makeStep('loop_end', getLine(node), getCode(source, node),
          `For loop has completed.`,
          'For loop ended',
          initEnv, callStack, consoleOutput
        ));
        break;
      }

      case 'WhileStatement': {
        let iteration = 0;
        const MAX_ITER = 100;

        while (iteration < MAX_ITER) {
          const condResult = evalNode(node.test as AnyNode, env);
          const condCode = getCode(source, node.test as AnyNode);

          if (condResult) {
            steps.push(makeStep('loop_condition_true', getLine(node), condCode,
              `While condition "${condCode}" is TRUE → execute loop body (iteration ${iteration + 1}).`,
              `While iteration ${iteration + 1}: true`,
              env, callStack, consoleOutput,
              { loopInfo: { iterationIndex: iteration + 1, conditionValue: true } }
            ));
            const bodyStmts = (node.body as AnyNode).type === 'BlockStatement'
              ? (node.body as AnyNode).body as AnyNode[]
              : [node.body as AnyNode];
            execBody(bodyStmts, env);
          } else {
            steps.push(makeStep('loop_condition_false', getLine(node), condCode,
              `While condition "${condCode}" is FALSE → loop ends.`,
              `While ends: false`,
              env, callStack, consoleOutput,
              { loopInfo: { iterationIndex: iteration, conditionValue: false } }
            ));
            break;
          }
          iteration++;
        }
        break;
      }

      case 'DoWhileStatement': {
        let iteration = 0;
        const MAX_ITER = 100;
        do {
          steps.push(makeStep('loop_body', getLine(node), getCode(source, node.body as AnyNode),
            `do-while: executing body (iteration ${iteration + 1}).`,
            `do-while iteration ${iteration + 1}`,
            env, callStack, consoleOutput,
            { loopInfo: { iterationIndex: iteration + 1, conditionValue: true } }
          ));
          const bodyStmts = (node.body as AnyNode).type === 'BlockStatement'
            ? (node.body as AnyNode).body as AnyNode[]
            : [node.body as AnyNode];
          execBody(bodyStmts, env);
          iteration++;
          const condResult = evalNode(node.test as AnyNode, env);
          const condCode = getCode(source, node.test as AnyNode);
          if (!condResult) {
            steps.push(makeStep('loop_condition_false', getLine(node), condCode,
              `do-while condition "${condCode}" is FALSE → loop ends.`,
              `do-while ends`,
              env, callStack, consoleOutput,
              { loopInfo: { iterationIndex: iteration, conditionValue: false } }
            ));
            break;
          }
        } while (iteration < MAX_ITER);
        break;
      }

      case 'ForOfStatement': {
        const iterable = evalNode(node.right as AnyNode, env) as unknown[];
        const varName = ((node.left as AnyNode).declarations as AnyNode[])?.[0]
          ? (((node.left as AnyNode).declarations as AnyNode[])[0].id as AnyNode).name as string
          : 'item';
        const iterEnv = createEnv(env);

        for (let i = 0; i < Math.min(iterable?.length ?? 0, 100); i++) {
          envDeclare(iterEnv, varName, iterable[i]);
          steps.push(makeStep('loop_init', getLine(node), getCode(source, node),
            `for...of loop: iteration ${i + 1}. "${varName}" = ${JSON.stringify(iterable[i])}.`,
            `for...of: ${varName} = ${JSON.stringify(iterable[i])}`,
            iterEnv, callStack, consoleOutput,
            { loopInfo: { iterationIndex: i + 1, conditionValue: true, loopVar: varName, loopVarValue: iterable[i] } }
          ));
          const bodyStmts = (node.body as AnyNode).type === 'BlockStatement'
            ? (node.body as AnyNode).body as AnyNode[]
            : [node.body as AnyNode];
          execBody(bodyStmts, iterEnv);
        }
        break;
      }

      case 'ForInStatement': {
        const obj = evalNode(node.right as AnyNode, env) as Record<string, unknown>;
        const varName = ((node.left as AnyNode).declarations as AnyNode[])?.[0]
          ? (((node.left as AnyNode).declarations as AnyNode[])[0].id as AnyNode).name as string
          : 'key';
        const iterEnv = createEnv(env);
        let i = 0;

        for (const key of Object.keys(obj ?? {})) {
          envDeclare(iterEnv, varName, key);
          steps.push(makeStep('loop_init', getLine(node), getCode(source, node),
            `for...in loop: iteration ${i + 1}. "${varName}" = "${key}".`,
            `for...in: ${varName} = "${key}"`,
            iterEnv, callStack, consoleOutput,
            { loopInfo: { iterationIndex: i + 1, conditionValue: true, loopVar: varName, loopVarValue: key } }
          ));
          const bodyStmts = (node.body as AnyNode).type === 'BlockStatement'
            ? (node.body as AnyNode).body as AnyNode[]
            : [node.body as AnyNode];
          execBody(bodyStmts, iterEnv);
          i++;
        }
        break;
      }

      case 'FunctionDeclaration': {
        const fnName = (node.id as AnyNode).name as string;
        functions[fnName] = node;
        envDeclare(env, fnName, `[Function: ${fnName}]`);
        const params = (node.params as AnyNode[]).map(p => p.name as string);
        steps.push(makeStep('function_declare', getLine(node), getCode(source, node),
          `Function "${fnName}" is declared with parameters: ${params.length > 0 ? params.join(', ') : 'none'}. It is stored in memory and ready to be called.`,
          `function ${fnName}(${params.join(', ')})`,
          env, callStack, consoleOutput
        ));
        break;
      }

      case 'ReturnStatement': {
        const returnVal = node.argument ? evalNode(node.argument as AnyNode, env) : undefined;
        steps.push(makeStep('return_stmt', getLine(node), getCode(source, node),
          `return statement: the function returns ${JSON.stringify(returnVal)}.`,
          `return ${JSON.stringify(returnVal)}`,
          env, callStack, consoleOutput
        ));
        throw new ReturnSignal(returnVal);
      }

      case 'IfStatement': {
        const condResult = evalNode(node.test as AnyNode, env);
        const condCode = getCode(source, node.test as AnyNode);
        if (condResult) {
          steps.push(makeStep('if_condition_true', getLine(node), condCode,
            `if condition "${condCode}" is TRUE → execute the if block.`,
            `if (${condCode}) → true`,
            env, callStack, consoleOutput
          ));
          const body = node.consequent as AnyNode;
          const stmts = body.type === 'BlockStatement' ? body.body as AnyNode[] : [body];
          execBody(stmts, env);
        } else {
          steps.push(makeStep('if_condition_false', getLine(node), condCode,
            `if condition "${condCode}" is FALSE → ${node.alternate ? 'execute the else block.' : 'skip the if block.'}`,
            `if (${condCode}) → false`,
            env, callStack, consoleOutput
          ));
          if (node.alternate) {
            const alt = node.alternate as AnyNode;
            const stmts = alt.type === 'BlockStatement' ? alt.body as AnyNode[] : [alt];
            execBody(stmts, env);
          }
        }
        break;
      }

      default:
        // Try to evaluate as expression for any unknown statements
        try { evalNode(node, env); } catch { /* ignore */ }
        break;
    }
  }

  try {
    const bodyNodes = (ast.body as AnyNode[]);

    // First pass: hoist function declarations
    for (const node of bodyNodes) {
      if (node.type === 'FunctionDeclaration') {
        const fnName = (node.id as AnyNode).name as string;
        functions[fnName] = node;
      }
    }

    // Execute all statements
    execBody(bodyNodes, globalEnv);

    steps.push(makeStep(
      'program_end', source.split('\n').length, '', 'Program execution complete.',
      'Program End', globalEnv, callStack, consoleOutput
    ));
  } catch (e) {
    const explained = explainError(e);
    return {
      steps,
      error: {
        message: explained.message,
        line: explained.line,
        explanation: explained.hint,
        title: explained.title,
      },
    };
  }

  return { steps };
}
