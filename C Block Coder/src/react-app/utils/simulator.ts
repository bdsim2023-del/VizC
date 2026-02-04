import { Block, Expression } from '@/react-app/types/blocks';

interface FunctionDefinition {
  parameters: Block[];
  body: Block[];
  returnType: string;
}

interface SimulatorState {
  variables: Record<string, any>;
  functions: Record<string, FunctionDefinition>;
  output: string[];
  shouldReturn: boolean;
  returnValue: any;
}

function evaluateExpression(expr: Expression | undefined | null, state: SimulatorState): any {
  if (!expr) return 0;

  switch (expr.type) {
    case 'literal':
      return parseFloat(expr.data.value) || 0;
    
    case 'string_literal':
      return expr.data.value || '';
    
    case 'variable_ref':
      const varName = expr.data.name;
      return state.variables[varName] !== undefined ? state.variables[varName] : 0;
    
    case 'binary_op':
      const left = evaluateExpression(expr.left, state);
      const right = evaluateExpression(expr.right, state);
      const operator = expr.data.operator;
      
      switch (operator) {
        case '+': return left + right;
        case '-': return left - right;
        case '*': return left * right;
        case '/': return right !== 0 ? left / right : 0;
        case '%': return right !== 0 ? left % right : 0;
        case '==': return left === right ? 1 : 0;
        case '!=': return left !== right ? 1 : 0;
        case '<': return left < right ? 1 : 0;
        case '>': return left > right ? 1 : 0;
        case '<=': return left <= right ? 1 : 0;
        case '>=': return left >= right ? 1 : 0;
        case '&&': return (left && right) ? 1 : 0;
        case '||': return (left || right) ? 1 : 0;
        case '=':
          // Assignment operator - left should be a variable reference
          if (expr.left?.type === 'variable_ref') {
            const varName = expr.left.data.name;
            state.variables[varName] = right;
            return right;
          }
          return right;
        default:
          return 0;
      }
    
    case 'unary_op':
      const operand = evaluateExpression(expr.operand, state);
      const unaryOp = expr.data.operator;
      
      switch (unaryOp) {
        case '!': return operand ? 0 : 1;
        case '-': return -operand;
        case '++': return operand + 1;
        case '--': return operand - 1;
        default: return operand;
      }
    
    default:
      return 0;
  }
}

function executeBlock(block: Block, state: SimulatorState): void {
  if (state.shouldReturn) return;

  switch (block.type) {
    case 'variable_declaration':
      const initValue = block.expressions?.value 
        ? evaluateExpression(block.expressions.value, state)
        : parseFloat(block.data.value) || 0;
      state.variables[block.data.varName] = initValue;
      break;
    
    case 'variable_assignment':
      const assignValue = block.expressions?.value
        ? evaluateExpression(block.expressions.value, state)
        : parseFloat(block.data.value) || 0;
      state.variables[block.data.varName] = assignValue;
      break;
    
    case 'expression':
      evaluateExpression(block.expressions?.expression, state);
      break;
    
    case 'if_statement':
      const condition = block.expressions?.condition
        ? evaluateExpression(block.expressions.condition, state)
        : 1;
      if (condition) {
        executeBlocks(block.children || [], state);
      }
      break;
    
    case 'while_loop':
      const MAX_ITERATIONS = 10000;
      let whileCondition = block.expressions?.condition
        ? evaluateExpression(block.expressions.condition, state)
        : 1;
      let whileIterations = 0;
      
      while (whileCondition && whileIterations < MAX_ITERATIONS && !state.shouldReturn) {
        executeBlocks(block.children || [], state);
        whileCondition = block.expressions?.condition
          ? evaluateExpression(block.expressions.condition, state)
          : 1;
        whileIterations++;
      }
      
      if (whileIterations >= MAX_ITERATIONS) {
        state.output.push('[Infinite loop detected - stopped after 10000 iterations]');
      }
      break;
    
    case 'do_while_loop':
      const MAX_DO_ITERATIONS = 10000;
      let doIterations = 0;
      
      do {
        executeBlocks(block.children || [], state);
        if (state.shouldReturn) break;
        doIterations++;
      } while (
        (block.expressions?.condition
          ? evaluateExpression(block.expressions.condition, state)
          : 1) &&
        doIterations < MAX_DO_ITERATIONS
      );
      
      if (doIterations >= MAX_DO_ITERATIONS) {
        state.output.push('[Infinite loop detected - stopped after 10000 iterations]');
      }
      break;
    
    case 'for_loop':
      const MAX_FOR_ITERATIONS = 10000;
      // Initialize
      if (block.expressions?.init) {
        evaluateExpression(block.expressions.init, state);
      }
      
      let forIterations = 0;
      
      while (
        (block.expressions?.condition
          ? evaluateExpression(block.expressions.condition, state)
          : 1) &&
        forIterations < MAX_FOR_ITERATIONS &&
        !state.shouldReturn
      ) {
        executeBlocks(block.children || [], state);
        
        // Increment
        if (block.expressions?.increment) {
          evaluateExpression(block.expressions.increment, state);
        }
        
        forIterations++;
      }
      
      if (forIterations >= MAX_FOR_ITERATIONS) {
        state.output.push('[Infinite loop detected - stopped after 10000 iterations]');
      }
      break;
    
    case 'printf':
      let format = '';
      if (block.expressions?.format) {
        format = evaluateExpression(block.expressions.format, state);
      } else if (block.data.format) {
        format = block.data.format.replace(/^"|"$/g, '');
      }
      
      let args: any[] = [];
      if (block.expressions?.args) {
        const argsValue = evaluateExpression(block.expressions.args, state);
        args = [argsValue];
      }
      
      // Process format string
      let output = format;
      
      // Replace escape sequences
      output = output.replace(/\\n/g, '\n');
      output = output.replace(/\\t/g, '\t');
      output = output.replace(/\\\\/g, '\\');
      
      // Replace format specifiers with actual values
      let argIndex = 0;
      output = output.replace(/%[difs]/g, (match) => {
        if (argIndex < args.length) {
          const value = args[argIndex++];
          if (match === '%d' || match === '%i') {
            return Math.floor(value).toString();
          } else if (match === '%f') {
            return value.toString();
          } else if (match === '%s') {
            return value.toString();
          }
        }
        return match;
      });
      
      // Split by newlines and add each line separately
      const lines = output.split('\n');
      lines.forEach((line, i) => {
        if (i < lines.length - 1 || line) {
          state.output.push(line);
        }
      });
      break;
    
    case 'return':
      const returnValue = block.expressions?.value
        ? evaluateExpression(block.expressions.value, state)
        : parseFloat(block.data.value) || 0;
      state.returnValue = returnValue;
      state.shouldReturn = true;
      break;
    
    case 'function_definition':
      // Store the function definition
      state.functions[block.data.name] = {
        parameters: block.parameters || [],
        body: block.children || [],
        returnType: block.data.returnType || 'int'
      };
      break;
    
    case 'function_call':
      const funcName = block.data.name;
      const func = state.functions[funcName];
      
      if (!func) {
        state.output.push(`[Error: Function '${funcName}' not defined]`);
        break;
      }
      
      // Evaluate arguments
      const callArgs = block.arguments && block.arguments.length > 0
        ? block.arguments.map(arg => evaluateExpression(arg, state))
        : [];
      
      // Create new scope with parameters
      const savedVars = { ...state.variables };
      
      // Set parameter values
      func.parameters.forEach((param, index) => {
        const value = index < callArgs.length ? callArgs[index] : 0;
        state.variables[param.data.name] = value;
      });
      
      // Execute function body
      const savedShouldReturn = state.shouldReturn;
      const savedReturnValue = state.returnValue;
      state.shouldReturn = false;
      
      executeBlocks(func.body, state);
      
      // Restore scope
      state.variables = savedVars;
      state.shouldReturn = savedShouldReturn;
      state.returnValue = savedReturnValue;
      break;
    
    case 'parameter':
      // Parameters are handled by function_definition
      break;
  }
}

function executeBlocks(blocks: Block[], state: SimulatorState): void {
  for (const block of blocks) {
    executeBlock(block, state);
    if (state.shouldReturn) break;
  }
}

export function simulateProgram(blocks: Block[]): string[] {
  const state: SimulatorState = {
    variables: {},
    functions: {},
    output: [],
    shouldReturn: false,
    returnValue: 0
  };

  try {
    // First pass: register all function definitions
    for (const block of blocks) {
      if (block.type === 'function_definition') {
        state.functions[block.data.name] = {
          parameters: block.parameters || [],
          body: block.children || [],
          returnType: block.data.returnType || 'int'
        };
      }
    }
    
    // Second pass: execute main code (non-function blocks)
    const mainBlocks = blocks.filter(b => b.type !== 'function_definition');
    executeBlocks(mainBlocks, state);
    
    if (state.output.length === 0) {
      return ['Program executed successfully (no output)'];
    }
    
    return state.output;
  } catch (error) {
    return [`Runtime error: ${error instanceof Error ? error.message : 'Unknown error'}`];
  }
}
