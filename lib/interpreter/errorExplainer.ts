export interface ExplainedError {
  title: string;
  message: string;
  hint: string;
  line?: number;
}

export function explainError(error: unknown): ExplainedError {
  const err = error as Error & { loc?: { line: number } };
  const message = err.message || 'Unknown error';
  const line = err.loc?.line;

  if (message.includes('Execution limit exceeded')) {
    return {
      title: 'Infinite Loop or Recursion Detected',
      message: message,
      hint: 'Your code generated too many execution steps. Check your loops (for, while) to make sure their conditions eventually become false, and check your recursive functions to ensure they have a base case that gets hit.',
      line,
    };
  }

  // SyntaxError patterns
  if (message.includes('Unexpected token')) {
    const tokenMatch = message.match(/Unexpected token '?([^']+)'?/);
    const token = tokenMatch ? tokenMatch[1] : 'token';
    return {
      title: 'Syntax Error: Unexpected Token',
      message: `JavaScript found an unexpected character: "${token}"`,
      hint: `Check for missing brackets, parentheses, or operators near line ${line || '?'}. Make sure every opening ( { [ has a matching closing ) } ].`,
      line,
    };
  }

  if (message.includes('Unexpected end of input')) {
    return {
      title: 'Syntax Error: Incomplete Code',
      message: 'Your code ends unexpectedly. Something is missing.',
      hint: 'Check that all your brackets { }, parentheses ( ), and quotes " " are properly closed.',
      line,
    };
  }

  if (message.includes('is not defined')) {
    const varMatch = message.match(/(\w+) is not defined/);
    const varName = varMatch ? varMatch[1] : 'variable';
    return {
      title: 'ReferenceError: Variable Not Defined',
      message: `"${varName}" has never been declared before you tried to use it.`,
      hint: `Add "let ${varName} = ...;" or "const ${varName} = ...;" before using it. JavaScript needs to know about a variable before you can use it.`,
      line,
    };
  }

  if (message.includes('is not a function')) {
    const fnMatch = message.match(/(.+) is not a function/);
    const fnName = fnMatch ? fnMatch[1] : 'value';
    return {
      title: 'TypeError: Not a Function',
      message: `"${fnName}" is not a function — you're trying to call something that isn't callable.`,
      hint: `Check the spelling of your function name and make sure you defined it with "function myFunc() {...}" or "const myFunc = () => {...}".`,
      line,
    };
  }

  if (message.includes('Cannot read') && message.includes('undefined')) {
    return {
      title: 'TypeError: Cannot Read Property of Undefined',
      message: 'You tried to access a property of something that is undefined.',
      hint: 'Make sure the variable exists and has been assigned a value before accessing its properties. Check for typos in variable names.',
      line,
    };
  }

  if (message.includes('Cannot read') && message.includes('null')) {
    return {
      title: 'TypeError: Cannot Read Property of Null',
      message: 'You tried to access a property of null.',
      hint: 'Make sure your variable is not null before accessing its properties. Add a check like: if (myVar !== null) { ... }',
      line,
    };
  }

  if (message.includes('Maximum call stack')) {
    return {
      title: 'RangeError: Maximum Call Stack Exceeded',
      message: 'Your function keeps calling itself without stopping (infinite recursion).',
      hint: 'Make sure your recursive function has a base case that stops the recursion. For example: if (n <= 0) return 0;',
      line,
    };
  }

  if (message.includes('Invalid left-hand side')) {
    return {
      title: 'SyntaxError: Invalid Assignment',
      message: 'You tried to assign a value to something that cannot be assigned.',
      hint: 'Check your assignment statements. You can only assign to variables (e.g., "x = 5"), not to expressions (e.g., "5 = x" is invalid).',
      line,
    };
  }

  if (message.includes('Identifier') && message.includes('already been declared')) {
    const idMatch = message.match(/Identifier '(\w+)'/);
    const idName = idMatch ? idMatch[1] : 'variable';
    return {
      title: 'SyntaxError: Variable Already Declared',
      message: `"${idName}" has already been declared. You cannot declare the same variable twice with let or const.`,
      hint: `Remove the duplicate declaration, or use a different variable name. If you want to reassign, just write "${idName} = newValue;" without "let" or "const".`,
      line,
    };
  }

  if (message.includes('Assignment to constant')) {
    return {
      title: 'TypeError: Assignment to Constant Variable',
      message: 'You tried to change a const variable after it was declared.',
      hint: 'const variables cannot be reassigned. Use "let" instead of "const" if you need to change the value.',
      line,
    };
  }

  return {
    title: 'Error',
    message,
    hint: 'Check your code carefully for syntax mistakes, typos, or logic errors.',
    line,
  };
}
